import type { UpdateProductInputDTO } from '@/application/dtos';
import type { Product } from '@/domain/entities';
import { ProductError } from '@/domain/errors';
import type { IProductRepository } from '@/domain/repositories';
import { isValidImageUrl } from '@/shared';

export class UpdateProductUseCase {
  constructor(private readonly productRepository: IProductRepository) {}

  async execute(input: UpdateProductInputDTO): Promise<Product> {
    const productId = input.productId.trim();
    const vendorId = input.vendorId.trim();
    const name = input.name.trim();
    const description = input.description.trim();
    const category = input.category.trim() || 'General';
    const currency = (input.currency?.trim() || 'USD').toUpperCase();
    const trimmedImageUrl = input.imageUrl?.trim() || '';
    const imageUrl = trimmedImageUrl.length > 0 ? trimmedImageUrl : null;

    if (!productId) {
      throw new ProductError(
        'Identificador de producto inválido.',
        'PRODUCT_NOT_FOUND'
      );
    }

    if (name.length < 2) {
      throw new ProductError(
        'El nombre del producto debe tener al menos 2 caracteres.',
        'INVALID_PRODUCT_DATA'
      );
    }

    if (description.length < 5) {
      throw new ProductError(
        'La descripción debe tener al menos 5 caracteres.',
        'INVALID_PRODUCT_DATA'
      );
    }

    if (!Number.isFinite(input.price) || input.price < 0) {
      throw new ProductError(
        'Ingresa un precio válido mayor o igual a 0.',
        'INVALID_PRODUCT_DATA'
      );
    }

    if (!Number.isInteger(input.stock) || input.stock < 0) {
      throw new ProductError(
        'El stock debe ser un número entero mayor o igual a 0.',
        'INVALID_PRODUCT_DATA'
      );
    }

    if (imageUrl && !isValidImageUrl(imageUrl)) {
      throw new ProductError(
        'La URL de la imagen debe iniciar con http:// o https://.',
        'INVALID_PRODUCT_DATA'
      );
    }

    const existing = await this.productRepository.getProductById(productId);
    if (!existing) {
      throw new ProductError(
        'El producto que intentas editar ya no existe.',
        'PRODUCT_NOT_FOUND'
      );
    }

    if (existing.vendorId !== vendorId) {
      throw new ProductError(
        'Solo puedes editar productos que pertenecen a tu cuenta.',
        'UNAUTHORIZED_PRODUCT_ACTION'
      );
    }

    return this.productRepository.updateProduct(productId, {
      name,
      description,
      price: Number(input.price.toFixed(2)),
      currency,
      category,
      imageUrl,
      stock: input.stock,
      isActive: input.isActive,
    });
  }
}
