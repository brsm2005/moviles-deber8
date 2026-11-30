export class DomainError extends Error {
  public readonly code: string;
  public readonly cause?: unknown;

  constructor(message: string, code = 'DOMAIN_ERROR', cause?: unknown) {
    super(message);
    this.name = new.target.name;
    this.code = code;
    this.cause = cause;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
