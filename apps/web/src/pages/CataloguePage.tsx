import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import { useState } from 'react';
import { useCategories, useKits, useProducts } from '@ktr/app-core';
import { formatXof, type ProductListParams } from '@ktr/shared';
import {
  Button,
  CATEGORY_ICONS,
  EmptyState,
  ErrorState,
  Field,
  Input,
  PageTitle,
  Pager,
  ProductCard,
  Select,
  Spinner,
} from '@/components/ui';
import { useDocumentTitle } from '@/lib/useDocumentTitle';

const SORTS: { value: NonNullable<ProductListParams['sort']>; label: string }[] = [
  { value: 'newest', label: 'Nouveautés' },
  { value: 'price_asc', label: 'Prix croissant' },
  { value: 'price_desc', label: 'Prix décroissant' },
  { value: 'name', label: 'Nom (A→Z)' },
];

export default function CataloguePage() {
  useDocumentTitle('Catalogue');
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [sp] = useSearchParams();
  const categories = useCategories();
  const [q, setQ] = useState(sp.get('q') ?? '');

  const tab = sp.get('type') === 'kits' ? 'kits' : 'produits';
  const params: ProductListParams = {
    page: Number(sp.get('page') ?? 1),
    pageSize: 12,
    ...(sp.get('q') ? { q: sp.get('q')! } : {}),
    ...(sp.get('categorie') ? { categorySlug: sp.get('categorie')! } : {}),
    ...(sp.get('dispo') === '1' ? { available: true } : {}),
    ...(sp.get('min') ? { minPrice: Number(sp.get('min')) } : {}),
    ...(sp.get('max') ? { maxPrice: Number(sp.get('max')) } : {}),
    sort: (sp.get('tri') as ProductListParams['sort']) ?? 'newest',
  };
  const products = useProducts(params);
  const kits = useKits();

  const update = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(changes)) {
      if (v === null || v === '') next.delete(k);
      else next.set(k, v);
    }
    if (!('page' in changes)) next.delete('page');
    void navigate(`${pathname}?${next.toString()}`);
  };

  return (
    <>
      <PageTitle title="Catalogue" subtitle="Produits KTR AGRO et produits du quotidien" />
      <div className="mb-6 flex gap-2" role="tablist">
        {(['produits', 'kits'] as const).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => update({ type: t === 'kits' ? 'kits' : null })}
            className={`rounded-full px-4 py-2 text-sm font-semibold ${tab === t ? 'bg-brand-600 text-white' : 'bg-white ring-1 ring-black/10'}`}
          >
            {t === 'produits' ? 'Produits' : 'Kits'}
          </button>
        ))}
      </div>

      {tab === 'kits' ? (
        kits.isLoading ? (
          <Spinner />
        ) : kits.error ? (
          <ErrorState error={kits.error} onRetry={() => void kits.refetch()} />
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {kits.data?.items.map((k) => (
              <li key={k.id} className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-black/5">
                <p className="text-4xl" aria-hidden>
                  {CATEGORY_ICONS['kit']}
                </p>
                <h2 className="mt-2 text-lg font-semibold">{k.name}</h2>
                <p className="mt-1 text-sm text-neutral-600">{k.description}</p>
                <p className="mt-3">
                  {k.type === 'CUSTOM' ? 'à partir de ' : ''}
                  <b>{formatXof(k.price)}</b>{' '}
                  {k.pricingMode === 'FIXED' ? (
                    <span className="text-xs text-neutral-500">(prix fixe)</span>
                  ) : (
                    <span className="text-xs text-neutral-500">(somme des produits)</span>
                  )}
                </p>
                {!k.available && <p className="mt-1 text-sm text-red-700">Indisponible actuellement</p>}
                <Link
                  className="mt-3 inline-block font-semibold text-brand-700 hover:underline"
                  to={k.type === 'CUSTOM' ? '/constructeur-de-kit' : `/kits/${k.id}`}
                >
                  {k.type === 'CUSTOM' ? 'Composer mon kit' : 'Voir le détail'} →
                </Link>
              </li>
            ))}
          </ul>
        )
      ) : (
        <div className="grid gap-6 lg:grid-cols-[16rem_1fr]">
          <form
            className="space-y-4 rounded-xl bg-white p-4 shadow-sm ring-1 ring-black/5 lg:self-start"
            onSubmit={(e) => {
              e.preventDefault();
              update({ q });
            }}
            role="search"
          >
            <Field label="Recherche (nom ou référence)">
              <Input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Riz, huile, KTR-…"
              />
            </Field>
            <Field label="Catégorie">
              <Select
                value={sp.get('categorie') ?? ''}
                onChange={(e) => update({ categorie: e.target.value })}
              >
                <option value="">Toutes</option>
                {categories.data?.items.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Prix min">
                <Input
                  type="number"
                  min={0}
                  step={100}
                  defaultValue={sp.get('min') ?? ''}
                  onBlur={(e) => update({ min: e.target.value })}
                />
              </Field>
              <Field label="Prix max">
                <Input
                  type="number"
                  min={0}
                  step={100}
                  defaultValue={sp.get('max') ?? ''}
                  onBlur={(e) => update({ max: e.target.value })}
                />
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={sp.get('dispo') === '1'}
                onChange={(e) => update({ dispo: e.target.checked ? '1' : null })}
              />
              Disponibles uniquement
            </label>
            <Field label="Trier par">
              <Select value={params.sort} onChange={(e) => update({ tri: e.target.value })}>
                {SORTS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="flex gap-2">
              <Button type="submit" className="flex-1">
                Rechercher
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setQ('');
                  void navigate(pathname);
                }}
              >
                Réinitialiser
              </Button>
            </div>
          </form>

          <div>
            {products.isLoading ? (
              <Spinner />
            ) : products.error ? (
              <ErrorState error={products.error} onRetry={() => void products.refetch()} />
            ) : products.data && products.data.items.length > 0 ? (
              <>
                <p className="mb-3 text-sm text-neutral-600" aria-live="polite">
                  {products.data.pagination.total} résultat(s)
                </p>
                <ul className="grid grid-cols-2 gap-4 md:grid-cols-3">
                  {products.data.items.map((p) => (
                    <li key={p.id}>
                      <ProductCard product={p} />
                    </li>
                  ))}
                </ul>
                <Pager pagination={products.data.pagination} onPage={(p) => update({ page: String(p) })} />
              </>
            ) : (
              <EmptyState
                title="Aucun produit trouvé"
                message="Essayez d’autres mots-clés ou retirez des filtres."
                action={
                  <Button variant="secondary" onClick={() => void navigate(pathname)}>
                    Voir tout le catalogue
                  </Button>
                }
              />
            )}
          </div>
        </div>
      )}
    </>
  );
}
