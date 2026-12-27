import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';

@Controller('api/health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async check() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      throw new ServiceUnavailableException('The database is not reachable.');
    }

    return {
      status: 'ok',
      database: 'connected',
      aiConfigured: Boolean(process.env.GROQ_API_KEY?.trim()),
    };
  }
}
