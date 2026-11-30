import { useCallback, useEffect, useMemo, useState } from 'react';

import type { Product } from '@/domain/entities';
import { DomainError } from '@/domain/errors';
import { useDependencies } from '@/presentation/context';
import { DEFAULT_PRODUCT_CATEGORY } from '@/shared';

export function useProducts() {
  const { products: productUseCases } = useDependencies();
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>(
    DEFAULT_PRODUCT_CATEGORY
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadProducts = useCallback(
    async (refresh = false) => {
      if (refresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setError(null);

      try {
        const result = await productUseCases.getProducts.execute();
        setAllProducts(result);
      } catch (err) {
        const message =
          err instanceof DomainError
            ? err.message
            : 'No se pudieron cargar los productos.';
        setError(message);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [productUseCases]
  );

  useEffect(() => {
    let active = true;

    const bootstrap = async () => {
      try {
        const result = await productUseCases.getProducts.execute();
        if (active) {
          setAllProducts(result);
          setError(null);
        }
      } catch (err) {
        if (active) {
          const message =
            err instanceof DomainError
              ? err.message
              : 'No se pudieron cargar los productos.';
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
  }, [productUseCases]);

  const categories = useMemo(() => {
    const unique = new Set<string>([DEFAULT_PRODUCT_CATEGORY]);
    for (const item of allProducts) {
      if (item.category) {
        unique.add(item.category);
      }
    }
    return Array.from(unique);
  }, [allProducts]);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return allProducts.filter((product) => {
      const matchesCategory =
        selectedCategory === DEFAULT_PRODUCT_CATEGORY ||
        product.category === selectedCategory;

      if (!matchesCategory) {
        return false;
      }

      if (!query) {
        return true;
      }

      return (
        product.name.toLowerCase().includes(query) ||
        product.description.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query) ||
        product.vendorName.toLowerCase().includes(query)
      );
    });
  }, [allProducts, searchQuery, selectedCategory]);

  return {
    products: filteredProducts,
    totalCount: allProducts.length,
    categories,
    selectedCategory,
    setSelectedCategory,
    searchQuery,
    setSearchQuery,
    isLoading,
    isRefreshing,
    error,
    refresh: () => loadProducts(true),
    reload: () => loadProducts(false),
  };
}
