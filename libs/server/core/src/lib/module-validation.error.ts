export class CoreModuleValidationError extends Error {
  constructor(details: unknown) {
    super(`Invalid environment configuration: ${JSON.stringify(details)}`);
    this.name = 'CoreModuleValidationError';
  }
}
