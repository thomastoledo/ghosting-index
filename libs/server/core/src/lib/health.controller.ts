import { Controller, Get } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from './prisma.service';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('liveness')
  liveness(): Record<string, string> {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
    };
  }

  @Get('readiness')
  async readiness(): Promise<Record<string, string>> {
    await this.prisma.$queryRaw(Prisma.sql`SELECT 1`);

    return {
      status: 'ready',
      timestamp: new Date().toISOString(),
    };
  }
}
