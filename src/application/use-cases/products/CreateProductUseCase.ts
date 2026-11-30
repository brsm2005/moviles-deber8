import type { CreateProductInputDTO } from '@/application/dtos';
import type { Product } from '@/domain/entities';
import { ProductError } from '@/domain/errors';
import type { IProductRepository } from '@/domain/repositories';
import { isValidImageUrl } from '@/shared';

export class CreateProductUseCase {
  constructor(private readonly productRepository: IProductRepository) {}

  async execute(input: CreateProductInputDTO): Promise<Product> {
    const vendorId = input.vendorId.trim();
    const name = input.name.trim();
    const description = input.description.trim();
    const category = input.category.trim() || 'General';
    const currency = (input.currency?.trim() || 'USD').toUpperCase();
    const trimmedImageUrl = input.imageUrl?.trim() || '';
    const imageUrl = trimmedImageUrl.length > 0 ? trimmedImageUrl : null;

    if (!vendorId) {
      throw new ProductError(
        'No se identificó al vendedor propietario del producto.',
        'UNAUTHORIZED_PRODUCT_ACTION'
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

    return this.productRepository.createProduct({
      vendorId,
      name,
      description,
      price: Number(input.price.toFixed(2)),
      currency,
      category,
      imageUrl,
      stock: input.stock,
      isActive: input.isActive ?? true,
    });
  }
}
