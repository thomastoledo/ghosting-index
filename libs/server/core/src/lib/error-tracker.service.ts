import { Injectable } from '@nestjs/common';
import { StructuredLoggerService } from './structured-logger.service';

@Injectable()
export class ErrorTrackerService {
  constructor(private readonly logger: StructuredLoggerService) {}

  captureException(error: unknown, context: string): void {
    this.logger.error(
      error instanceof Error ? error.message : String(error),
      error instanceof Error ? error.stack : undefined,
      context,
    );
  }
}
