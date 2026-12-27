import { Module } from '@nestjs/common';

import { HealthModule } from './health/health.module.js';
import { observeImports } from './observe.js';
import { TasksModule } from './tasks/tasks.module.js';

@Module({
  imports: [...observeImports, HealthModule, TasksModule],
})
export class AppModule {}
