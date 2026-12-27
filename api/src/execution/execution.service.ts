import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import { GroqProvider } from '../provider-adapters/groq.provider.js';
import { ProviderError } from '../provider-adapters/provider.error.js';
import { PLAN_WITH_STEPS } from '../tasks/plan-query.js';
import type { TaskPlanRecord, TaskRecord } from '../tasks/task.types.js';
import type { FinishedStep } from './step-prompt.js';
import { StepRunnerService } from './step-runner.service.js';

type Outcome = 'completed' | 'failed' | 'cancelled';

interface ActiveRun {
  controller: AbortController;
  done: Promise<void>;
}

// Runs plans in the background of this process, one step at a time.
@Injectable()
export class ExecutionService
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(ExecutionService.name);
  private readonly active = new Map<string, ActiveRun>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly groq: GroqProvider,
    private readonly stepRunner: StepRunnerService,
  ) {}

  // Runs live in this process, so any task still marked as running was cut off
  // by a crash. Closing it lets the user continue.
  async onApplicationBootstrap(): Promise<void> {
    const interrupted = await this.prisma.taskPlan.findMany({
      where: { status: 'running' },
      select: { id: true, taskId: true },
    });

    for (const plan of interrupted) {
      await this.finish(plan, 'failed', 'The API stopped during this run.');
    }
  }

  // Close every run before the database connection goes away.
  async onModuleDestroy(): Promise<void> {
    const runs = [...this.active.values()];

    runs.forEach((run) => run.controller.abort());
    await Promise.all(runs.map((run) => run.done));
  }

  // Starts the latest plan and returns without waiting for it to finish.
  async start(taskId: string): Promise<TaskPlanRecord> {
    if (!this.groq.isConfigured()) {
      throw new ProviderError('not-configured');
    }

    const { task, plan } = await this.claim(taskId);

    const controller = new AbortController();
    const done = this.runPlan(task, plan, controller.signal).finally(() =>
      this.active.delete(taskId),
    );
    this.active.set(taskId, { controller, done });

    return plan;
  }

  // Stops the current model call and waits until the run is closed.
  async cancel(taskId: string): Promise<void> {
    const run = this.active.get(taskId);

    if (!run) {
      throw new ConflictException('This task is not running.');
    }

    run.controller.abort();
    await run.done;
  }

  // Marks the task as running, so that only one run can hold it.
  private claim(taskId: string) {
    return this.prisma.$transaction(async (tx) => {
      const task = await tx.task.findUnique({ where: { id: taskId } });

      if (!task) {
        throw new NotFoundException(`Task ${taskId} was not found.`);
      }

      const claimed = await tx.task.updateMany({
        where: { id: taskId, status: { not: 'running' } },
        data: { status: 'running' },
      });

      if (claimed.count === 0) {
        throw new ConflictException('This task is already running.');
      }

      const latest = await tx.taskPlan.findFirst({
        where: { taskId },
        orderBy: { version: 'desc' },
      });

      if (!latest) {
        throw new ConflictException('Create a plan before running the task.');
      }

      if (latest.status === 'completed') {
        throw new ConflictException(
          'This plan is already completed. Create a new plan to run the task again.',
        );
      }

      const plan = await tx.taskPlan.update({
        where: { id: latest.id },
        data: { status: 'running', error: null },
        include: PLAN_WITH_STEPS,
      });

      return { task, plan };
    });
  }

  private async runPlan(
    task: TaskRecord,
    plan: TaskPlanRecord,
    signal: AbortSignal,
  ): Promise<void> {
    try {
      const failure = await this.runSteps(task, plan, signal);

      await this.finish(plan, failure ? 'failed' : 'completed', failure);
    } catch (error) {
      if (!signal.aborted) {
        this.logger.error(`Run of task ${task.id} stopped`, error);
      }

      await (
        signal.aborted
          ? this.finish(plan, 'cancelled', null)
          : this.finish(
              plan,
              'failed',
              'The run stopped because of an internal error.',
            )
      ).catch((finishError: unknown) =>
        this.logger.error(`Could not close task ${task.id}`, finishError),
      );
    }
  }

  // Returns why the plan failed, or null when every step passed.
  private async runSteps(
    task: TaskRecord,
    plan: TaskPlanRecord,
    signal: AbortSignal,
  ): Promise<string | null> {
    const previous: FinishedStep[] = [];

    for (const step of plan.steps) {
      // Steps that passed in an earlier run are kept.
      if (step.status === 'completed') {
        previous.push({ ...step, output: step.output ?? '' });
        continue;
      }

      await this.prisma.taskStep.update({
        where: { id: step.id },
        data: { status: 'running', startedAt: new Date(), completedAt: null },
      });

      const result = await this.stepRunner.run(
        step,
        {
          goal: task.input,
          taskType: task.taskType,
          step,
          totalSteps: plan.steps.length,
          previous,
        },
        signal,
      );

      if (!result.passed) {
        await this.prisma.taskStep.update({
          where: { id: step.id },
          data: { status: 'failed', completedAt: new Date() },
        });

        return `Step ${step.position} did not pass: ${result.reason}`;
      }

      await this.prisma.taskStep.update({
        where: { id: step.id },
        data: {
          status: 'completed',
          output: result.output,
          model: result.model,
          completedAt: new Date(),
        },
      });

      previous.push({ ...step, output: result.output });
    }

    return null;
  }

  private async finish(
    plan: { id: string; taskId: string },
    status: Outcome,
    error: string | null,
  ): Promise<void> {
    await this.prisma.$transaction([
      // Only a step that was interrupted is still running here.
      this.prisma.taskStep.updateMany({
        where: { planId: plan.id, status: 'running' },
        data: { status: 'pending', startedAt: null },
      }),
      this.prisma.taskPlan.update({
        where: { id: plan.id },
        data: { status, error },
      }),
      this.prisma.task.update({
        where: { id: plan.taskId },
        data: { status },
      }),
    ]);
  }
}
