import { Module } from '@nestjs/common';

import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { HealthModule } from './health/health.module.js';
import { observeImports } from './observe.js';
import { PlannerModule } from './planner/planner.module.js';
import { PrismaModule } from './prisma/prisma.module.js';

@Module({
  imports: [...observeImports, PrismaModule, PlannerModule, HealthModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
