import type { DeleteProductInputDTO } from '@/application/dtos';
import { ProductError } from '@/domain/errors';
import type { IProductRepository } from '@/domain/repositories';

export class DeleteProductUseCase {
  constructor(private readonly productRepository: IProductRepository) {}

  async execute(input: DeleteProductInputDTO): Promise<void> {
    const productId = input.productId.trim();
    const vendorId = input.vendorId.trim();

    if (!productId) {
      throw new ProductError(
        'Identificador de producto inválido.',
        'PRODUCT_NOT_FOUND'
      );
    }

    const existing = await this.productRepository.getProductById(productId);
    if (!existing) {
      throw new ProductError(
        'El producto que intentas eliminar ya no existe.',
        'PRODUCT_NOT_FOUND'
      );
    }

    if (existing.vendorId !== vendorId) {
      throw new ProductError(
        'Solo puedes eliminar productos que pertenecen a tu cuenta.',
        'UNAUTHORIZED_PRODUCT_ACTION'
      );
    }

    await this.productRepository.deleteProduct(productId);
  }
}
