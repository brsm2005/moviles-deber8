import type { Models } from 'react-native-appwrite';

import type { Product } from '@/domain/entities';
import { ProductError } from '@/domain/errors';
import type {
  CreateProductParams,
  IProductRepository,
  ProductFilter,
  UpdateProductParams,
} from '@/domain/repositories';

import {
  APPWRITE_COLLECTIONS,
  APPWRITE_DATABASE_ID,
  assertAppwriteConfigured,
  databases,
  ID,
  isAppwriteNotFoundError,
  Query,
} from './appwriteClient';

interface ProductDocument extends Models.Document {
  vendor_id: string;
  name: string;
  description: string;
  price: number | string;
  currency: string;
  category: string;
  image_url?: string | null;
  stock: number;
  is_active: boolean;
  created_at?: string;
}

interface VendorProfileDocument extends Models.Document {
  full_name: string;
}

const DEFAULT_VENDOR_NAME = 'Vendedor verificado';
const QUERY_BATCH_SIZE = 100;

function mapProductDocumentToProduct(
  doc: ProductDocument,
  vendorName?: string
): Product {
  return {
    id: String(doc.$id),
    vendorId: String(doc.vendor_id),
    vendorName: vendorName || DEFAULT_VENDOR_NAME,
    name: doc.name,
    description: doc.description,
    price: typeof doc.price === 'number' ? doc.price : Number(doc.price),
    currency: doc.currency || 'USD',
    category: doc.category || 'General',
    imageUrl: doc.image_url ?? null,
    stock: doc.stock ?? 0,
    isActive: doc.is_active ?? true,
    createdAt: doc.created_at ?? doc.$createdAt,
  };
}

export class AppwriteProductRepository implements IProductRepository {
  async getProducts(filter?: ProductFilter): Promise<Product[]> {
    assertAppwriteConfigured();

    const queries: string[] = [
      Query.orderDesc('$createdAt'),
      Query.limit(QUERY_BATCH_SIZE),
    ];

    if (!filter?.includeInactive) {
      queries.push(Query.equal('is_active', true));
    }

    if (filter?.category) {
      queries.push(Query.equal('category', filter.category));
    }

    if (filter?.vendorId) {
      queries.push(Query.equal('vendor_id', String(filter.vendorId)));
    }

    try {
      const response = await databases.listDocuments<ProductDocument>({
        databaseId: APPWRITE_DATABASE_ID,
        collectionId: APPWRITE_COLLECTIONS.PRODUCTS,
        queries,
      });

      const vendorNames = await this.fetchVendorNamesByIds(
        response.documents.map((doc) => String(doc.vendor_id))
      );

      let products = response.documents.map((doc) =>
        mapProductDocumentToProduct(
          doc,
          vendorNames.get(String(doc.vendor_id))
        )
      );

      const searchTerm = filter?.searchQuery?.trim().toLowerCase();
      if (searchTerm) {
        products = products.filter(
          (product) =>
            product.name.toLowerCase().includes(searchTerm) ||
            product.description.toLowerCase().includes(searchTerm) ||
            product.category.toLowerCase().includes(searchTerm) ||
            product.vendorName.toLowerCase().includes(searchTerm)
        );
      }

      return products;
    } catch (error) {
      throw new ProductError(
        'No se pudo cargar el catálogo de productos.',
        'UNKNOWN_PRODUCT_ERROR',
        error
      );
    }
  }

  async getProductById(productId: string): Promise<Product | null> {
    assertAppwriteConfigured();

    try {
      const doc = await databases.getDocument<ProductDocument>({
        databaseId: APPWRITE_DATABASE_ID,
        collectionId: APPWRITE_COLLECTIONS.PRODUCTS,
        documentId: String(productId),
      });

      const vendorName = await this.fetchVendorNameById(String(doc.vendor_id));
      return mapProductDocumentToProduct(doc, vendorName);
    } catch (error) {
      if (isAppwriteNotFoundError(error)) {
        return null;
      }

      throw new ProductError(
        'No se pudo obtener el detalle del producto.',
        'PRODUCT_NOT_FOUND',
        error
      );
    }
  }

  async createProduct(params: CreateProductParams): Promise<Product> {
    assertAppwriteConfigured();

    try {
      const created = await databases.createDocument<ProductDocument>({
        databaseId: APPWRITE_DATABASE_ID,
        collectionId: APPWRITE_COLLECTIONS.PRODUCTS,
        documentId: ID.unique(),
        data: {
          vendor_id: String(params.vendorId),
          name: params.name,
          description: params.description,
          price: params.price,
          currency: params.currency,
          category: params.category,
          image_url: params.imageUrl,
          stock: params.stock,
          is_active: params.isActive,
        },
      });

      const vendorName = await this.fetchVendorNameById(
        String(created.vendor_id)
      );
      return mapProductDocumentToProduct(created, vendorName);
    } catch (error) {
      throw new ProductError(
        'No se pudo crear el producto. Verifica tus permisos de vendedor.',
        'PRODUCT_CREATION_FAILED',
        error
      );
    }
  }

  async updateProduct(
    productId: string,
    params: UpdateProductParams
  ): Promise<Product> {
    assertAppwriteConfigured();

    const payload: Record<string, unknown> = {};
    if (params.name !== undefined) payload.name = params.name;
    if (params.description !== undefined) {
      payload.description = params.description;
    }
    if (params.price !== undefined) payload.price = params.price;
    if (params.currency !== undefined) payload.currency = params.currency;
    if (params.category !== undefined) payload.category = params.category;
    if (params.imageUrl !== undefined) payload.image_url = params.imageUrl;
    if (params.stock !== undefined) payload.stock = params.stock;
    if (params.isActive !== undefined) payload.is_active = params.isActive;

    try {
      const updated = await databases.updateDocument<ProductDocument>({
        databaseId: APPWRITE_DATABASE_ID,
        collectionId: APPWRITE_COLLECTIONS.PRODUCTS,
        documentId: String(productId),
        data: payload,
      });

      const vendorName = await this.fetchVendorNameById(
        String(updated.vendor_id)
      );
      return mapProductDocumentToProduct(updated, vendorName);
    } catch (error) {
      throw new ProductError(
        'No se pudo actualizar el producto.',
        'PRODUCT_UPDATE_FAILED',
        error
      );
    }
  }

  async deleteProduct(productId: string): Promise<void> {
    assertAppwriteConfigured();

    try {
      await databases.deleteDocument({
        databaseId: APPWRITE_DATABASE_ID,
        collectionId: APPWRITE_COLLECTIONS.PRODUCTS,
        documentId: String(productId),
      });
    } catch (error) {
      throw new ProductError(
        'No se pudo eliminar el producto.',
        'PRODUCT_DELETE_FAILED',
        error
      );
    }
  }

  /**
   * Resuelve manualmente la relación `products.vendor_id -> profiles.$id`
   * comparando identificadores tipo string.
   */
  private async fetchVendorNamesByIds(
    vendorIds: string[]
  ): Promise<Map<string, string>> {
    const names = new Map<string, string>();
    const uniqueIds = Array.from(
      new Set(vendorIds.map((id) => String(id).trim()).filter(Boolean))
    );

    if (uniqueIds.length === 0) {
      return names;
    }

    for (let i = 0; i < uniqueIds.length; i += QUERY_BATCH_SIZE) {
      const batch = uniqueIds.slice(i, i + QUERY_BATCH_SIZE);
      try {
        const response = await databases.listDocuments<VendorProfileDocument>({
          databaseId: APPWRITE_DATABASE_ID,
          collectionId: APPWRITE_COLLECTIONS.PROFILES,
          queries: [
            Query.equal('$id', batch),
            Query.limit(QUERY_BATCH_SIZE),
          ],
        });

        for (const profile of response.documents) {
          names.set(
            String(profile.$id),
            profile.full_name || DEFAULT_VENDOR_NAME
          );
        }
      } catch {
        // Non-blocking: si falla la resolución del perfil, usamos el nombre por defecto.
      }
    }

    return names;
  }

  private async fetchVendorNameById(vendorId: string): Promise<string> {
    const cleanId = String(vendorId).trim();
    if (!cleanId) {
      return DEFAULT_VENDOR_NAME;
    }

    try {
      const profile = await databases.getDocument<VendorProfileDocument>({
        databaseId: APPWRITE_DATABASE_ID,
        collectionId: APPWRITE_COLLECTIONS.PROFILES,
        documentId: cleanId,
      });

      return profile.full_name || DEFAULT_VENDOR_NAME;
    } catch {
      return DEFAULT_VENDOR_NAME;
    }
  }
}
