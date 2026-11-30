import { DomainError } from './DomainError';

export type ProductErrorCode =
  | 'PRODUCT_NOT_FOUND'
  | 'INVALID_PRODUCT_DATA'
  | 'PRODUCT_CREATION_FAILED'
  | 'PRODUCT_UPDATE_FAILED'
  | 'PRODUCT_DELETE_FAILED'
  | 'UNAUTHORIZED_PRODUCT_ACTION'
  | 'UNKNOWN_PRODUCT_ERROR';

export class ProductError extends DomainError {
  public override readonly code: ProductErrorCode;

  constructor(
    message: string,
    code: ProductErrorCode = 'UNKNOWN_PRODUCT_ERROR',
    cause?: unknown
  ) {
    super(message, code, cause);
    this.code = code;
  }
}
