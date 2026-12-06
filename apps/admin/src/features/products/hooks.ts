import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useApi } from '@ktr/app-core';
import {
  createProductsApi,
  type AdminProductsApi,
  type ProductListQuery,
  type ProductWriteInput,
} from '@/api/products';

/** Implémentation de l'API produits choisie selon VITE_USE_MOCKS (voir src/api/products.ts). */
export function useProductsApi(): AdminProductsApi {
  const api = useApi();
  return useMemo(() => createProductsApi(api), [api]);
}

const KEY = ['admin', 'products'] as const;

export function useProductCategories() {
  const api = useProductsApi();
  return useQuery({
    queryKey: [...KEY, 'categories'],
    queryFn: () => api.listCategories(),
    staleTime: 5 * 60_000,
    retry: false,
  });
}

export function useAdminProductList(query: ProductListQuery) {
  const api = useProductsApi();
  return useQuery({
    queryKey: [...KEY, 'list', query],
    queryFn: () => api.list(query),
    placeholderData: keepPreviousData,
    retry: false,
  });
}

export function useProductMutations() {
  const api = useProductsApi();
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: KEY });
  return {
    create: useMutation({ mutationFn: (input: ProductWriteInput) => api.create(input), onSuccess: refresh }),
    update: useMutation({
      mutationFn: ({ id, input }: { id: string; input: Partial<ProductWriteInput> }) => api.update(id, input),
      onSuccess: refresh,
    }),
    remove: useMutation({ mutationFn: (id: string) => api.remove(id), onSuccess: refresh }),
  };
}
