import type { Product } from '../entities';

export interface ProductFilter {
  readonly category?: string;
  readonly searchQuery?: string;
  readonly vendorId?: string;
  readonly includeInactive?: boolean;
}

export interface CreateProductParams {
  readonly vendorId: string;
  readonly name: string;
  readonly description: string;
  readonly price: number;
  readonly currency: string;
  readonly category: string;
  readonly imageUrl: string | null;
  readonly stock: number;
  readonly isActive: boolean;
}

export interface UpdateProductParams {
  readonly name?: string;
  readonly description?: string;
  readonly price?: number;
  readonly currency?: string;
  readonly category?: string;
  readonly imageUrl?: string | null;
  readonly stock?: number;
  readonly isActive?: boolean;
}

export interface IProductRepository {
  getProducts(filter?: ProductFilter): Promise<Product[]>;
  getProductById(productId: string): Promise<Product | null>;
  createProduct(params: CreateProductParams): Promise<Product>;
  updateProduct(
    productId: string,
    params: UpdateProductParams
  ): Promise<Product>;
  deleteProduct(productId: string): Promise<void>;
}
