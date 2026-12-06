import { useEffect, useState } from 'react';
import { formatXof, type Product } from '@ktr/shared';
import { coverImage, type ProductListQuery } from '@/api/products';
import { SectionGuard } from '@/components/Shell';
import { ConfirmDeleteDialog } from '@/features/products/ConfirmDeleteDialog';
import { ProductFormDialog } from '@/features/products/ProductFormDialog';
import { useAdminProductList, useProductCategories, useProductMutations } from '@/features/products/hooks';
import { StatusPill, KButton, controlClass } from '@/features/products/ui';
import { useDocumentTitle } from '@/lib/useDocumentTitle';

const PAGE_SIZE = 10;

export default function ProductsPage() {
  useDocumentTitle('Produits');
  return (
    <SectionGuard section="products">
      <Products />
    </SectionGuard>
  );
}

type Toast = { kind: 'success' | 'error'; text: string };
type Dialog = { type: 'create' } | { type: 'edit'; product: Product } | { type: 'delete'; product: Product };

function Products() {
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [status, setStatus] = useState<'' | 'active' | 'inactive'>('');
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);

  const query: ProductListQuery = {
    page,
    pageSize: PAGE_SIZE,
    ...(q.trim() ? { q: q.trim() } : {}),
    ...(categoryId ? { categoryId } : {}),
    ...(status ? { status } : {}),
  };
  const list = useAdminProductList(query);
  const categories = useProductCategories();
  const { create, update, remove } = useProductMutations();
  const filtered = !!(q.trim() || categoryId || status);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  const changeFilter = (fn: () => void) => {
    fn();
    setPage(1);
  };
  const reset = () => {
    setQ('');
    setCategoryId('');
    setStatus('');
    setPage(1);
  };

  const toggleActive = async (p: Product) => {
    try {
      await update.mutateAsync({ id: p.id, input: { active: !p.active } });
      setToast({
        kind: 'success',
        text: `« ${p.name} » est maintenant ${p.active ? 'désactivé' : 'publié'}.`,
      });
    } catch (e) {
      setToast({ kind: 'error', text: e instanceof Error ? e.message : 'Action impossible.' });
    }
  };

  const total = list.data?.pagination.total ?? 0;
  const items = list.data?.items ?? [];
  const pagination = list.data?.pagination;

  return (
    <div className="font-body text-on-surface">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-headline text-headline-md">Gestion des produits</h1>
        <KButton onClick={() => setDialog({ type: 'create' })}>
          <span aria-hidden>＋</span> Ajouter un produit
        </KButton>
      </div>

      <section className="flex flex-col gap-4 rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-headline text-title-lg">Catalogue produits{list.data ? ` (${total})` : ''}</h2>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <input
            type="search"
            aria-label="Rechercher un produit"
            placeholder="Rechercher par nom ou référence..."
            value={q}
            onChange={(e) => changeFilter(() => setQ(e.target.value))}
            className={`${controlClass()} sm:w-80`}
          />
          <div className="flex gap-2">
            <select
              aria-label="Catégorie"
              value={categoryId}
              onChange={(e) => changeFilter(() => setCategoryId(e.target.value))}
              className={`${controlClass()} w-auto`}
            >
              <option value="">Toutes catégories</option>
              {categories.data?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Statut"
              value={status}
              onChange={(e) => changeFilter(() => setStatus(e.target.value as typeof status))}
              className={`${controlClass()} w-auto`}
            >
              <option value="">Tous statuts</option>
              <option value="active">Publié</option>
              <option value="inactive">Désactivé</option>
            </select>
          </div>
        </div>

        {list.isLoading ? (
          <p role="status" className="py-8 text-center text-body-md text-on-surface-variant">
            Chargement des produits…
          </p>
        ) : list.error ? (
          <div role="alert" className="flex flex-col items-center gap-3 py-8 text-center">
            <p className="text-body-md text-error">
              Impossible de charger les produits : {list.error.message}
            </p>
            <KButton variant="secondary" onClick={() => void list.refetch()}>
              Réessayer
            </KButton>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <p className="text-body-md text-on-surface-variant">
              {filtered
                ? 'Aucun produit ne correspond à votre recherche.'
                : 'Aucun produit pour le moment. Ajoutez le premier produit du catalogue.'}
            </p>
            {filtered ? (
              <KButton variant="secondary" onClick={reset}>
                Réinitialiser les filtres
              </KButton>
            ) : (
              <KButton onClick={() => setDialog({ type: 'create' })}>Ajouter un produit</KButton>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-outline-variant font-label text-label-md text-on-surface-variant">
                    <th className="py-2.5 pr-4">Référence</th>
                    <th className="py-2.5 pr-4">Produit</th>
                    <th className="py-2.5 pr-4">Catégorie</th>
                    <th className="py-2.5 pr-4">Prix (FCFA)</th>
                    <th className="py-2.5 pr-4">Stock</th>
                    <th className="py-2.5 pr-4">Statut</th>
                    <th className="py-2.5">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant text-body-md">
                  {items.map((p) => (
                    <ProductRow
                      key={p.id}
                      product={p}
                      onEdit={() => setDialog({ type: 'edit', product: p })}
                      onToggle={() => void toggleActive(p)}
                      onDelete={() => setDialog({ type: 'delete', product: p })}
                    />
                  ))}
                </tbody>
              </table>
            </div>
            {pagination && pagination.totalPages > 1 && (
              <nav aria-label="Pagination" className="flex items-center justify-between text-label-md">
                <span className="text-on-surface-variant">
                  Page {pagination.page} sur {pagination.totalPages}
                </span>
                <span className="flex gap-2">
                  <KButton
                    variant="secondary"
                    disabled={pagination.page <= 1}
                    onClick={() => setPage(pagination.page - 1)}
                  >
                    Précédent
                  </KButton>
                  <KButton
                    variant="secondary"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => setPage(pagination.page + 1)}
                  >
                    Suivant
                  </KButton>
                </span>
              </nav>
            )}
          </>
        )}
      </section>

      {dialog?.type === 'create' && (
        <ProductFormDialog
          product={null}
          categories={categories.data ?? []}
          categoriesError={categories.error?.message}
          onClose={() => setDialog(null)}
          onSubmit={async (input) => {
            const created = await create.mutateAsync(input);
            setDialog(null);
            setToast({ kind: 'success', text: `Produit « ${created.name} » créé.` });
          }}
        />
      )}
      {dialog?.type === 'edit' && (
        <ProductFormDialog
          product={dialog.product}
          categories={categories.data ?? []}
          categoriesError={categories.error?.message}
          onClose={() => setDialog(null)}
          onSubmit={async (input) => {
            const saved = await update.mutateAsync({ id: dialog.product.id, input });
            setDialog(null);
            setToast({ kind: 'success', text: `Produit « ${saved.name} » mis à jour.` });
          }}
        />
      )}
      {dialog?.type === 'delete' && (
        <ConfirmDeleteDialog
          product={dialog.product}
          onClose={() => setDialog(null)}
          onConfirm={async () => {
            await remove.mutateAsync(dialog.product.id);
            setDialog(null);
            setToast({ kind: 'success', text: `Produit « ${dialog.product.name} » supprimé.` });
          }}
        />
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-4 right-4 z-50 max-w-sm rounded-lg px-4 py-3 text-body-md shadow-lg ${toast.kind === 'success' ? 'bg-success-container text-on-success-container' : 'bg-error-container text-on-error-container'}`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}

function ProductRow({
  product: p,
  onEdit,
  onToggle,
  onDelete,
}: {
  product: Product;
  onEdit: () => void;
  onToggle: () => void;
  onDelete: () => void;
}) {
  const cover = coverImage(p);
  return (
    <tr>
      <td className="py-3 pr-4 font-ref text-mono-sm">{p.sku}</td>
      <td className="py-3 pr-4">
        <span className="flex items-center gap-3">
          {cover ? (
            <img
              src={cover.url}
              alt={cover.alt || `Image principale de ${p.name}`}
              className="size-10 shrink-0 rounded-lg border border-outline-variant object-cover"
            />
          ) : (
            <span
              aria-label="Aucune image"
              className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-surface-container-high text-label-md text-on-surface-variant"
            >
              —
            </span>
          )}
          <span className="font-label text-label-lg">{p.name}</span>
        </span>
      </td>
      <td className="py-3 pr-4">{p.categoryName ?? '—'}</td>
      <td className="py-3 pr-4 tabular-nums">{formatXof(p.price).replace('F CFA', 'FCFA')}</td>
      <td className={`py-3 pr-4 tabular-nums ${p.inStock ? '' : 'text-error'}`}>
        {p.stockQuantity ?? '—'} {p.unit}
      </td>
      <td className="py-3 pr-4">
        {!p.active ? (
          <StatusPill tone="neutral">Désactivé</StatusPill>
        ) : p.inStock ? (
          <StatusPill tone="success">Publié</StatusPill>
        ) : (
          <StatusPill tone="error">Rupture</StatusPill>
        )}
      </td>
      <td className="py-3">
        <span className="flex gap-3 font-label text-label-md">
          <KButton variant="link" onClick={onEdit} aria-label={`Modifier ${p.name}`}>
            Modifier
          </KButton>
          <KButton
            variant="link"
            onClick={onToggle}
            className="text-on-surface-variant!"
            aria-label={`${p.active ? 'Désactiver' : 'Activer'} ${p.name}`}
          >
            {p.active ? 'Désactiver' : 'Activer'}
          </KButton>
          <KButton
            variant="link"
            onClick={onDelete}
            className="text-error!"
            aria-label={`Supprimer ${p.name}`}
          >
            Supprimer
          </KButton>
        </span>
      </td>
    </tr>
  );
}
