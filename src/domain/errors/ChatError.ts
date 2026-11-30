import { DomainError } from './DomainError';

export type ChatErrorCode =
  | 'CONVERSATION_NOT_FOUND'
  | 'CONVERSATION_CREATION_FAILED'
  | 'MESSAGE_SEND_FAILED'
  | 'EMPTY_MESSAGE'
  | 'MESSAGE_TOO_LONG'
  | 'UNAUTHORIZED_ACCESS'
  | 'SUBSCRIPTION_FAILED'
  | 'PRODUCT_NOT_FOUND'
  | 'PROVIDER_NOT_CONFIGURED'
  | 'UNKNOWN_CHAT_ERROR';

export class ChatError extends DomainError {
  public override readonly code: ChatErrorCode;

  constructor(
    message: string,
    code: ChatErrorCode = 'UNKNOWN_CHAT_ERROR',
    cause?: unknown
  ) {
    super(message, code, cause);
    this.code = code;
  }
}
