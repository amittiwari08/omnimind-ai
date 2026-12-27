import {
  BadGatewayException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import type { TaskPlanDraft } from '../planner/planner.service.js';
import { PlannerService } from '../planner/planner.service.js';
import { PlanEvaluatorService } from '../planner/plan-evaluator.service.js';
import type { ListTasksQuery } from './list-tasks.query.js';
import { parseCreateTask } from './create-task.input.js';
import { PLAN_WITH_STEPS } from './plan-query.js';
import { resultDocument } from './result-document.js';
import type {
  TaskPlanRecord,
  TaskPlanSummary,
  TaskRecord,
} from './task.types.js';

@Injectable()
export class TasksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly planner: PlannerService,
    private readonly planEvaluator: PlanEvaluatorService,
  ) {}

  // Create and save a new user task.
  async createTask(payload: unknown): Promise<TaskRecord> {
    return this.prisma.task.create({ data: parseCreateTask(payload) });
  }

  // Newest first, with optional filters.
  async listTasks(query: ListTasksQuery): Promise<TaskRecord[]> {
    const { status, taskType, search, limit, offset } = query;

    return this.prisma.task.findMany({
      where: {
        status,
        taskType,
        input: search ? { contains: search, mode: 'insensitive' } : undefined,
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: limit,
      skip: offset,
    });
  }

  // Retrieve a particular task.
  async getTask(id: string): Promise<TaskRecord> {
    const task = await this.prisma.task.findUnique({
      where: { id },
    });

    if (!task) {
      throw new NotFoundException(`Task ${id} was not found.`);
    }

    return task;
  }

  // Plans and steps are removed with the task.
  async deleteTask(id: string): Promise<void> {
    await this.getTask(id);

    const { count } = await this.prisma.task.deleteMany({
      where: { id, status: { not: 'running' } },
    });

    if (count === 0) {
      throw new ConflictException('Stop the task before deleting it.');
    }
  }

  // Save a rule-based plan with its individual steps.
  async createPlan(taskId: string): Promise<TaskPlanRecord> {
    const task = await this.getTask(taskId);

    return this.savePlan(
      taskId,
      this.planner.createDraft(task.input, task.taskType),
      'rules',
    );
  }

  // Generate, evaluate and save an AI-powered plan.
  async createAiPlan(taskId: string): Promise<TaskPlanRecord> {
    const task = await this.getTask(taskId);
    const draft = await this.planner.createAiDraft(task.input, task.taskType);
    const evaluation = this.planEvaluator.evaluate(draft);

    // Reject invalid plans instead of saving them.
    if (evaluation.status === 'failed') {
      throw new BadGatewayException({
        message: 'AI-generated plan failed evaluation.',
        findings: evaluation.findings,
      });
    }

    return this.savePlan(taskId, draft, 'ai');
  }

  private async savePlan(
    taskId: string,
    draft: TaskPlanDraft,
    source: 'ai' | 'rules',
  ): Promise<TaskPlanRecord> {
    return this.prisma.$transaction(async (tx) => {
      // Updating the task first locks its row, so two plans requested at the
      // same time get consecutive versions instead of colliding.
      const { count } = await tx.task.updateMany({
        where: { id: taskId, status: { not: 'running' } },
        data: { status: 'planned' },
      });

      if (count === 0) {
        throw new ConflictException(
          'The task is running or was deleted, so its plan cannot change.',
        );
      }

      const latestPlan = await tx.taskPlan.findFirst({
        where: { taskId },
        orderBy: { version: 'desc' },
        select: { version: true },
      });

      return tx.taskPlan.create({
        data: {
          taskId,
          version: (latestPlan?.version ?? 0) + 1,
          summary: draft.summary,
          status: 'draft',
          source,
          steps: { create: draft.steps },
        },
        include: PLAN_WITH_STEPS,
      });
    });
  }

  // Retrieve the latest saved plan and all its steps.
  async getLatestPlan(taskId: string): Promise<TaskPlanRecord> {
    await this.getTask(taskId);

    const plan = await this.prisma.taskPlan.findFirst({
      where: { taskId },
      orderBy: {
        version: 'desc',
      },
      include: PLAN_WITH_STEPS,
    });

    if (!plan) {
      throw new NotFoundException(`No plan found for task ${taskId}`);
    }

    return plan;
  }

  // Every saved version, newest first, without the steps.
  async listPlans(taskId: string): Promise<TaskPlanSummary[]> {
    await this.getTask(taskId);

    return this.prisma.taskPlan.findMany({
      where: { taskId },
      orderBy: { version: 'desc' },
    });
  }

  async getPlanVersion(
    taskId: string,
    version: number,
  ): Promise<TaskPlanRecord> {
    const plan = await this.prisma.taskPlan.findFirst({
      where: { taskId, version },
      include: PLAN_WITH_STEPS,
    });

    if (!plan) {
      throw new NotFoundException(
        `Plan version ${version} was not found for task ${taskId}.`,
      );
    }

    return plan;
  }

  // Every try at a step, with its output and what the checks found.
  async listAttempts(taskId: string, stepId: string) {
    const step = await this.prisma.taskStep.findFirst({
      where: { id: stepId, plan: { taskId } },
      include: { attempts: { orderBy: { number: 'asc' } } },
    });

    if (!step) {
      throw new NotFoundException(
        `Step ${stepId} was not found for task ${taskId}.`,
      );
    }

    return step.attempts;
  }

  // The newest completed plan as one document, even if a newer draft exists.
  async getResult(taskId: string) {
    const task = await this.getTask(taskId);
    const plan = await this.prisma.taskPlan.findFirst({
      where: { taskId, status: 'completed' },
      orderBy: { version: 'desc' },
      include: PLAN_WITH_STEPS,
    });

    if (!plan) {
      throw new NotFoundException('This task has no finished result yet.');
    }

    return { version: plan.version, markdown: resultDocument(task, plan) };
  }
}
