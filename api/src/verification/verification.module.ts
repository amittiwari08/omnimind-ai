import { Module } from '@nestjs/common';

import { ModelsModule } from '../models/models.module.js';
import { ProviderAdaptersModule } from '../provider-adapters/provider-adapters.module.js';
import { VerifierService } from './verifier.service.js';

@Module({
  imports: [ModelsModule, ProviderAdaptersModule],
  providers: [VerifierService],
  exports: [VerifierService],
})
export class VerificationModule {}
