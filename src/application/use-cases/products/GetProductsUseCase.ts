import type { GetProductsInputDTO } from '@/application/dtos';
import type { Product } from '@/domain/entities';
import type { IProductRepository } from '@/domain/repositories';
import { DEFAULT_PRODUCT_CATEGORY } from '@/shared';

export class GetProductsUseCase {
  constructor(private readonly productRepository: IProductRepository) {}

  async execute(input?: GetProductsInputDTO): Promise<Product[]> {
    const normalizedCategory =
      input?.category && input.category !== DEFAULT_PRODUCT_CATEGORY
        ? input.category.trim()
        : undefined;

    const normalizedSearch = input?.searchQuery?.trim() || undefined;

    return this.productRepository.getProducts({
      category: normalizedCategory,
      searchQuery: normalizedSearch,
      vendorId: input?.vendorId,
      includeInactive: input?.includeInactive,
    });
  }
}
