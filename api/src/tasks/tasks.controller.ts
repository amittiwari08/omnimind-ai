import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';

import { parseListTasks } from './list-tasks.query.js';
import { TasksService } from './tasks.service.js';
import type { TaskPlanRecord } from './task.types.js';

@Controller('api/tasks')
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  @Post()
  createTask(@Body() body: unknown) {
    return this.tasks.createTask(body);
  }

  @Get()
  listTasks(@Query() query: Record<string, unknown>) {
    return this.tasks.listTasks(parseListTasks(query));
  }

  @Get(':id')
  getTask(@Param('id', ParseUUIDPipe) id: string) {
    return this.tasks.getTask(id);
  }

  @Delete(':id')
  @HttpCode(204)
  deleteTask(@Param('id', ParseUUIDPipe) id: string) {
    return this.tasks.deleteTask(id);
  }

  // Rule-based planning
  @Post(':id/plan')
  createPlan(@Param('id', ParseUUIDPipe) id: string): Promise<TaskPlanRecord> {
    return this.tasks.createPlan(id);
  }

  // Retrieve latest plan
  @Get(':id/plan')
  getLatestPlan(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<TaskPlanRecord> {
    return this.tasks.getLatestPlan(id);
  }

  @Get(':id/plans')
  listPlans(@Param('id', ParseUUIDPipe) id: string) {
    return this.tasks.listPlans(id);
  }

  @Get(':id/plans/:version')
  getPlanVersion(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('version', ParseIntPipe) version: number,
  ): Promise<TaskPlanRecord> {
    return this.tasks.getPlanVersion(id, version);
  }

  // AI-powered planning using Groq
  @Post(':id/ai-plan')
  createAiPlan(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<TaskPlanRecord> {
    return this.tasks.createAiPlan(id);
  }

  @Get(':id/steps/:stepId/attempts')
  listAttempts(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('stepId', ParseUUIDPipe) stepId: string,
  ) {
    return this.tasks.listAttempts(id, stepId);
  }

  @Get(':id/result')
  getResult(@Param('id', ParseUUIDPipe) id: string) {
    return this.tasks.getResult(id);
  }
}
