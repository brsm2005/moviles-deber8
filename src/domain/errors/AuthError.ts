import { DomainError } from './DomainError';

export type AuthErrorCode =
  | 'INVALID_CREDENTIALS'
  | 'EMAIL_ALREADY_EXISTS'
  | 'WEAK_PASSWORD'
  | 'INVALID_EMAIL'
  | 'USER_NOT_FOUND'
  | 'SESSION_EXPIRED'
  | 'UNAUTHENTICATED'
  | 'UNAUTHORIZED_ROLE_CREATION'
  | 'PROFILE_NOT_FOUND'
  | 'EMAIL_CONFIRMATION_REQUIRED'
  | 'PROVIDER_NOT_CONFIGURED'
  | 'UNKNOWN_AUTH_ERROR';

export class AuthError extends DomainError {
  public override readonly code: AuthErrorCode;

  constructor(
    message: string,
    code: AuthErrorCode = 'UNKNOWN_AUTH_ERROR',
    cause?: unknown
  ) {
    super(message, code, cause);
    this.code = code;
  }
}
