export interface Product {
  readonly id: string;
  readonly vendorId: string;
  readonly vendorName: string;
  readonly name: string;
  readonly description: string;
  readonly price: number;
  readonly currency: string;
  readonly category: string;
  readonly imageUrl: string | null;
  readonly stock: number;
  readonly isActive: boolean;
  readonly createdAt: string;
}
