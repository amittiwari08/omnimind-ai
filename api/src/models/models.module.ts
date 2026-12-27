import { Module } from '@nestjs/common';

import { ModelSelectorService } from './model-selector.service.js';
import { ModelsController } from './models.controller.js';

@Module({
  controllers: [ModelsController],
  providers: [ModelSelectorService],
  exports: [ModelSelectorService],
})
export class ModelsModule {}
