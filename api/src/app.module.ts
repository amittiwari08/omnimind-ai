import { Module } from '@nestjs/common';

import { ExecutionModule } from './execution/execution.module.js';
import { HealthModule } from './health/health.module.js';
import { ModelsModule } from './models/models.module.js';
import { observeImports } from './observe.js';
import { TasksModule } from './tasks/tasks.module.js';

@Module({
  imports: [
    ...observeImports,
    ExecutionModule,
    HealthModule,
    ModelsModule,
    TasksModule,
  ],
})
export class AppModule {}
