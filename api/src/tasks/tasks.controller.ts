import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';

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
  listTasks() {
    return this.tasks.listTasks();
  }

  @Get(':id')
  getTask(@Param('id', ParseUUIDPipe) id: string) {
    return this.tasks.getTask(id);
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

  // AI-powered planning using Groq
  @Post(':id/ai-plan')
  createAiPlan(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<TaskPlanRecord> {
    return this.tasks.createAiPlan(id);
  }
}
