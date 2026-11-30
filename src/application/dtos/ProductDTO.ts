export interface GetProductsInputDTO {
  readonly category?: string;
  readonly searchQuery?: string;
  readonly vendorId?: string;
  readonly includeInactive?: boolean;
}

export interface CreateProductInputDTO {
  readonly vendorId: string;
  readonly name: string;
  readonly description: string;
  readonly price: number;
  readonly currency?: string;
  readonly category: string;
  readonly imageUrl?: string | null;
  readonly stock: number;
  readonly isActive?: boolean;
}

export interface UpdateProductInputDTO {
  readonly productId: string;
  readonly vendorId: string;
  readonly name: string;
  readonly description: string;
  readonly price: number;
  readonly currency?: string;
  readonly category: string;
  readonly imageUrl?: string | null;
  readonly stock: number;
  readonly isActive: boolean;
}

export interface DeleteProductInputDTO {
  readonly productId: string;
  readonly vendorId: string;
}
