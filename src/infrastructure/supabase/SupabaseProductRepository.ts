import type { Product } from '@/domain/entities';
import { ProductError } from '@/domain/errors';
import type {
  CreateProductParams,
  IProductRepository,
  ProductFilter,
  UpdateProductParams,
} from '@/domain/repositories';

import {
  mapProductRowToProduct,
  type ProductRow,
} from './mappers/supabaseMappers';
import { assertSupabaseConfigured, supabase } from './supabaseClient';

const PRODUCT_SELECT = `
  id,
  vendor_id,
  name,
  description,
  price,
  currency,
  category,
  image_url,
  stock,
  is_active,
  created_at,
  vendor:profiles!products_vendor_id_fkey(id, full_name)
`;

export class SupabaseProductRepository implements IProductRepository {
  async getProducts(filter?: ProductFilter): Promise<Product[]> {
    assertSupabaseConfigured();

    let query = supabase
      .from('products')
      .select(PRODUCT_SELECT)
      .order('created_at', { ascending: false });

    if (!filter?.includeInactive) {
      query = query.eq('is_active', true);
    }

    if (filter?.category) {
      query = query.eq('category', filter.category);
    }

    if (filter?.vendorId) {
      query = query.eq('vendor_id', filter.vendorId);
    }

    if (filter?.searchQuery) {
      const sanitized = filter.searchQuery.replace(/[%_,]/g, '');
      if (sanitized.length > 0) {
        query = query.or(
          `name.ilike.%${sanitized}%,description.ilike.%${sanitized}%,category.ilike.%${sanitized}%`
        );
      }
    }

    const { data, error } = await query;

    if (error) {
      throw new ProductError(
        'No se pudo cargar el catálogo de productos.',
        'UNKNOWN_PRODUCT_ERROR',
        error
      );
    }

    return ((data ?? []) as ProductRow[]).map(mapProductRowToProduct);
  }

  async getProductById(productId: string): Promise<Product | null> {
    assertSupabaseConfigured();

    const { data, error } = await supabase
      .from('products')
      .select(PRODUCT_SELECT)
      .eq('id', productId)
      .maybeSingle<ProductRow>();

    if (error) {
      throw new ProductError(
        'No se pudo obtener el detalle del producto.',
        'PRODUCT_NOT_FOUND',
        error
      );
    }

    return data ? mapProductRowToProduct(data) : null;
  }

  async createProduct(params: CreateProductParams): Promise<Product> {
    assertSupabaseConfigured();

    const { data, error } = await supabase
      .from('products')
      .insert({
        vendor_id: params.vendorId,
        name: params.name,
        description: params.description,
        price: params.price,
        currency: params.currency,
        category: params.category,
        image_url: params.imageUrl,
        stock: params.stock,
        is_active: params.isActive,
      })
      .select(PRODUCT_SELECT)
      .single<ProductRow>();

    if (error || !data) {
      throw new ProductError(
        'No se pudo crear el producto. Verifica tus permisos de vendedor.',
        'PRODUCT_CREATION_FAILED',
        error
      );
    }

    return mapProductRowToProduct(data);
  }

  async updateProduct(
    productId: string,
    params: UpdateProductParams
  ): Promise<Product> {
    assertSupabaseConfigured();

    const payload: Record<string, unknown> = {};
    if (params.name !== undefined) payload.name = params.name;
    if (params.description !== undefined) payload.description = params.description;
    if (params.price !== undefined) payload.price = params.price;
    if (params.currency !== undefined) payload.currency = params.currency;
    if (params.category !== undefined) payload.category = params.category;
    if (params.imageUrl !== undefined) payload.image_url = params.imageUrl;
    if (params.stock !== undefined) payload.stock = params.stock;
    if (params.isActive !== undefined) payload.is_active = params.isActive;

    const { data, error } = await supabase
      .from('products')
      .update(payload)
      .eq('id', productId)
      .select(PRODUCT_SELECT)
      .single<ProductRow>();

    if (error || !data) {
      throw new ProductError(
        'No se pudo actualizar el producto.',
        'PRODUCT_UPDATE_FAILED',
        error
      );
    }

    return mapProductRowToProduct(data);
  }

  async deleteProduct(productId: string): Promise<void> {
    assertSupabaseConfigured();

    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', productId);

    if (error) {
      throw new ProductError(
        'No se pudo eliminar el producto.',
        'PRODUCT_DELETE_FAILED',
        error
      );
    }
  }
}
