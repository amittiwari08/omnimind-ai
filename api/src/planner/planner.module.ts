import { Module } from '@nestjs/common';

import { ModelsModule } from '../models/models.module.js';
import { PlannerService } from './planner.service.js';
import { PlanEvaluatorService } from './plan-evaluator.service.js';
import { ProviderAdaptersModule } from '../provider-adapters/provider-adapters.module.js';

@Module({
  imports: [ModelsModule, ProviderAdaptersModule],

  providers: [PlannerService, PlanEvaluatorService],

  exports: [PlannerService, PlanEvaluatorService],
})
export class PlannerModule {}
