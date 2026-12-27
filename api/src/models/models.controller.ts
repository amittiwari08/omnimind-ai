import { Controller, Get } from '@nestjs/common';

import { MODELS } from './model-registry.js';
import { ModelSelectorService } from './model-selector.service.js';

@Controller('api/models')
export class ModelsController {
  constructor(private readonly selector: ModelSelectorService) {}

  @Get()
  listModels() {
    const enabled = new Set(this.selector.available().map(({ id }) => id));

    return MODELS.map((model) => ({
      ...model,
      enabled: enabled.has(model.id),
    }));
  }
}
