import {
  Controller,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';

import type { TaskPlanRecord } from '../tasks/task.types.js';
import { ExecutionService } from './execution.service.js';

@Controller('api/tasks/:id')
export class ExecutionController {
  constructor(private readonly execution: ExecutionService) {}

  // Starts the latest plan, or continues it after a failed step.
  @Post('execute')
  @HttpCode(202)
  execute(@Param('id', ParseUUIDPipe) id: string): Promise<TaskPlanRecord> {
    return this.execution.start(id);
  }

  @Post('cancel')
  @HttpCode(204)
  cancel(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.execution.cancel(id);
  }
}
