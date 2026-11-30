import type { Product } from '@/domain/entities';
import { ChatError } from '@/domain/errors';
import type { IProductRepository } from '@/domain/repositories';

export class GetProductByIdUseCase {
  constructor(private readonly productRepository: IProductRepository) {}

  async execute(productId: string): Promise<Product> {
    if (!productId.trim()) {
      throw new ChatError(
        'Identificador de producto inválido.',
        'PRODUCT_NOT_FOUND'
      );
    }

    const product = await this.productRepository.getProductById(productId);
    if (!product) {
      throw new ChatError(
        'El producto solicitado no se encuentra disponible.',
        'PRODUCT_NOT_FOUND'
      );
    }

    return product;
  }
}
