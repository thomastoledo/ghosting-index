import { ConsoleLogger, Injectable, LogLevel, LoggerService } from '@nestjs/common';
import { AppConfigService } from './app-config.service';

@Injectable()
export class StructuredLoggerService
  extends ConsoleLogger
  implements LoggerService
{
  constructor(private readonly appConfig: AppConfigService) {
    super(StructuredLoggerService.name, {
      logLevels: StructuredLoggerService.resolveLevels(appConfig.isProduction),
    });
  }

  private static resolveLevels(isProduction: boolean): LogLevel[] {
    return isProduction
      ? ['fatal', 'error', 'warn', 'log']
      : ['fatal', 'error', 'warn', 'log', 'debug', 'verbose'];
  }

  private emit(level: LogLevel, message: unknown, context?: string, trace?: string): void {
    const consoleMethod: 'log' | 'warn' | 'error' =
      level === 'error' || level === 'fatal'
        ? 'error'
        : level === 'warn'
          ? 'warn'
          : 'log';
    const payload = {
      level,
      context,
      message,
      trace,
      timestamp: new Date().toISOString(),
      service: 'ghosting-index-api',
    };

    console[consoleMethod](JSON.stringify(payload));
  }

  override log(message: unknown, context?: string): void {
    this.emit('log', message, context);
  }

  override error(message: unknown, trace?: string, context?: string): void {
    this.emit('error', message, context, trace);
  }

  override warn(message: unknown, context?: string): void {
    this.emit('warn', message, context);
  }

  override debug(message: unknown, context?: string): void {
    this.emit('debug', message, context);
  }

  override verbose(message: unknown, context?: string): void {
    this.emit('verbose', message, context);
  }
}
