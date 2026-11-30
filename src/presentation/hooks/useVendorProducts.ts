import { useCallback, useEffect, useMemo, useState } from 'react';

import type { Product } from '@/domain/entities';
import { DomainError } from '@/domain/errors';
import { useDependencies } from '@/presentation/context';

import { useAuth } from './useAuth';

export interface ProductFormValues {
  readonly name: string;
  readonly description: string;
  readonly price: number;
  readonly currency: string;
  readonly category: string;
  readonly imageUrl: string | null;
  readonly stock: number;
  readonly isActive: boolean;
}

export function useVendorProducts() {
  const { user } = useAuth();
  const { products: productUseCases } = useDependencies();

  const [products, setProducts] = useState<Product[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'paused'>(
    'all'
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isMutating, setIsMutating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadProducts = useCallback(
    async (refresh = false) => {
      if (!user) {
        setProducts([]);
        setIsLoading(false);
        return;
      }

      if (refresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setError(null);

      try {
        const result = await productUseCases.getProducts.execute({
          vendorId: user.id,
          includeInactive: true,
        });
        setProducts(result);
      } catch (err) {
        const message =
          err instanceof DomainError
            ? err.message
            : 'No se pudieron cargar tus productos.';
        setError(message);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [productUseCases, user]
  );

  useEffect(() => {
    let active = true;

    const bootstrap = async () => {
      if (!user) {
        if (active) {
          setProducts([]);
          setIsLoading(false);
        }
        return;
      }

      try {
        const result = await productUseCases.getProducts.execute({
          vendorId: user.id,
          includeInactive: true,
        });
        if (active) {
          setProducts(result);
          setError(null);
        }
      } catch (err) {
        if (active) {
          const message =
            err instanceof DomainError
              ? err.message
              : 'No se pudieron cargar tus productos.';
          setError(message);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    void bootstrap();

    return () => {
      active = false;
    };
  }, [productUseCases, user]);

  const createProduct = useCallback(
    async (values: ProductFormValues): Promise<Product> => {
      if (!user) {
        throw new Error('Debes iniciar sesión como vendedor.');
      }

      setIsMutating(true);
      try {
        const created = await productUseCases.createProduct.execute({
          vendorId: user.id,
          name: values.name,
          description: values.description,
          price: values.price,
          currency: values.currency,
          category: values.category,
          imageUrl: values.imageUrl,
          stock: values.stock,
          isActive: values.isActive,
        });
        setProducts((prev) => [created, ...prev]);
        return created;
      } finally {
        setIsMutating(false);
      }
    },
    [productUseCases, user]
  );

  const updateProduct = useCallback(
    async (productId: string, values: ProductFormValues): Promise<Product> => {
      if (!user) {
        throw new Error('Debes iniciar sesión como vendedor.');
      }

      setIsMutating(true);
      try {
        const updated = await productUseCases.updateProduct.execute({
          productId,
          vendorId: user.id,
          name: values.name,
          description: values.description,
          price: values.price,
          currency: values.currency,
          category: values.category,
          imageUrl: values.imageUrl,
          stock: values.stock,
          isActive: values.isActive,
        });
        setProducts((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item))
        );
        return updated;
      } finally {
        setIsMutating(false);
      }
    },
    [productUseCases, user]
  );

  const toggleProductActive = useCallback(
    async (product: Product): Promise<Product> => {
      return updateProduct(product.id, {
        name: product.name,
        description: product.description,
        price: product.price,
        currency: product.currency,
        category: product.category,
        imageUrl: product.imageUrl,
        stock: product.stock,
        isActive: !product.isActive,
      });
    },
    [updateProduct]
  );

  const deleteProduct = useCallback(
    async (productId: string): Promise<void> => {
      if (!user) {
        throw new Error('Debes iniciar sesión como vendedor.');
      }

      setIsMutating(true);
      try {
        await productUseCases.deleteProduct.execute({
          productId,
          vendorId: user.id,
        });
        setProducts((prev) => prev.filter((item) => item.id !== productId));
      } finally {
        setIsMutating(false);
      }
    },
    [productUseCases, user]
  );

  const activeCount = useMemo(
    () => products.filter((item) => item.isActive).length,
    [products]
  );

  const pausedCount = useMemo(
    () => products.filter((item) => !item.isActive).length,
    [products]
  );

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return products.filter((item) => {
      if (statusFilter === 'active' && !item.isActive) {
        return false;
      }
      if (statusFilter === 'paused' && item.isActive) {
        return false;
      }
      if (!query) {
        return true;
      }
      return (
        item.name.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query)
      );
    });
  }, [products, searchQuery, statusFilter]);

  return {
    products: filteredProducts,
    totalCount: products.length,
    activeCount,
    pausedCount,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    isLoading,
    isRefreshing,
    isMutating,
    error,
    refresh: () => loadProducts(true),
    reload: () => loadProducts(false),
    createProduct,
    updateProduct,
    toggleProductActive,
    deleteProduct,
  };
}
