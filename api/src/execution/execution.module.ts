import { Module } from '@nestjs/common';

import { ModelsModule } from '../models/models.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { ProviderAdaptersModule } from '../provider-adapters/provider-adapters.module.js';
import { VerificationModule } from '../verification/verification.module.js';
import { ExecutionController } from './execution.controller.js';
import { ExecutionService } from './execution.service.js';
import { StepRunnerService } from './step-runner.service.js';

@Module({
  imports: [
    ModelsModule,
    PrismaModule,
    ProviderAdaptersModule,
    VerificationModule,
  ],
  controllers: [ExecutionController],
  providers: [ExecutionService, StepRunnerService],
})
export class ExecutionModule {}
