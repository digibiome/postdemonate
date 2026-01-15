export class SystemError extends Error {
  readonly kind = 'SYSTEM_ERROR';

  constructor(
    message: string,
    public readonly cause?: unknown,
  ) {
    super(message);
    this.name = 'SystemError';
  }
}
