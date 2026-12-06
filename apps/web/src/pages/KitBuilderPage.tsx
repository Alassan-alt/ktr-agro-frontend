import { Link } from 'react-router';
import { useState } from 'react';
import { useKitBuilder } from '@ktr/app-core';
import { ApiError, formatXof, unitPriceOf, type Product } from '@ktr/shared';
import { Badge, Button, Card, CATEGORY_ICONS, ErrorState, PageTitle, Price, Spinner } from '@/components/ui';
import { useDocumentTitle } from '@/lib/useDocumentTitle';

const CATEGORY_ORDER = ['riz', 'huile', 'sucre', 'pates-farines', 'conserves', 'lait-cafe', 'condiments'];

export default function KitBuilderPage() {
  useDocumentTitle('Composer mon kit');
  const b = useKitBuilder();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  if (b.productsLoading) return <Spinner />;
  if (!b.products.length) return <ErrorState error={null} />;

  const grouped = CATEGORY_ORDER.map((slug) => ({
    slug,
    products: b.products.filter((p) => p.categorySlug === slug),
  })).filter((g) => g.products.length);
  const missing = b.localValidation.errors.filter((e) => e.code === 'MISSING_CATEGORY');

  const submit = async () => {
    setMessage(null);
    try {
      const res = await b.addToCart();
      setMessage(
        res.valid
          ? { ok: true, text: 'Votre kit a été ajouté au panier.' }
          : { ok: false, text: res.errors[0]?.message ?? 'Kit invalide.' },
      );
    } catch (e) {
      setMessage({ ok: false, text: e instanceof ApiError ? e.message : 'Ajout impossible.' });
    }
  };

  return (
    <>
      <PageTitle
        title="Composer mon kit"
        subtitle="Choisissez au moins un riz et une huile, puis complétez avec ce que vous voulez."
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          {grouped.map((g) => (
            <section key={g.slug} aria-labelledby={`g-${g.slug}`}>
              <h2 id={`g-${g.slug}`} className="mb-2 flex items-center gap-2 font-semibold">
                <span aria-hidden>{CATEGORY_ICONS[g.slug]}</span> {g.products[0]?.categoryName}
                {(g.slug === 'riz' || g.slug === 'huile') && <Badge color="amber">obligatoire</Badge>}
              </h2>
              <ul className="space-y-2">
                {g.products.map((p) => (
                  <ProductRow key={p.id} product={p} b={b} />
                ))}
              </ul>
            </section>
          ))}
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <Card>
            <h2 className="text-lg font-semibold">Votre kit</h2>
            {b.items.length === 0 ? (
              <p className="mt-2 text-sm text-neutral-600">Aucun produit sélectionné.</p>
            ) : (
              <ul className="mt-3 divide-y text-sm">
                {b.items.map((i) => {
                  const p = b.products.find((x) => x.id === i.productId);
                  const v = p?.variants.find((x) => x.id === i.variantId);
                  return (
                    <li
                      key={`${i.productId}-${i.variantId ?? ''}`}
                      className="flex justify-between gap-2 py-1.5"
                    >
                      <span>
                        {i.quantity} × {p?.name}
                        {v ? ` (${v.label})` : ''}
                      </span>
                      <span className="tabular-nums">
                        {p ? formatXof(unitPriceOf(p, i.variantId) * i.quantity) : ''}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}

            <ul className="mt-4 space-y-1 text-sm" aria-live="polite">
              {missing.map((e) => (
                <li key={e.categorySlug} className="text-red-700">
                  ✗ {e.message}
                </li>
              ))}
              {['riz', 'huile']
                .filter((s) => !missing.some((e) => e.categorySlug === s) && b.items.length > 0)
                .map((s) => (
                  <li key={s} className="text-green-700">
                    ✓ {s === 'riz' ? 'Riz' : 'Huile'} présent{s === 'riz' ? '' : 'e'}
                  </li>
                ))}
              {b.serverValidation &&
                !b.serverValidation.valid &&
                b.serverValidation.errors
                  .filter((e) => e.code !== 'MISSING_CATEGORY' && e.code !== 'EMPTY')
                  .map((e, k) => (
                    <li key={k} className="text-red-700">
                      ✗ {e.message}
                    </li>
                  ))}
            </ul>

            <div className="mt-4 flex items-baseline justify-between border-t pt-3">
              <span className="text-sm text-neutral-600">
                {b.totalIsServer ? 'Total (calculé par le serveur)' : 'Estimation'}
              </span>
              <Price amount={b.total} className="text-xl" />
            </div>
            <Button className="mt-4 w-full" disabled={!b.canAddToCart} onClick={() => void submit()}>
              {b.validating ? 'Vérification…' : 'Ajouter au panier'}
            </Button>
            {b.items.length > 0 && (
              <Button variant="ghost" className="mt-2 w-full" onClick={b.clear}>
                Vider le kit
              </Button>
            )}
            {message && (
              <p role="status" className={`mt-3 text-sm ${message.ok ? 'text-green-700' : 'text-red-700'}`}>
                {message.text}{' '}
                {message.ok && (
                  <Link to="/panier" className="font-semibold underline">
                    Panier
                  </Link>
                )}
              </p>
            )}
          </Card>
        </aside>
      </div>
    </>
  );
}

function ProductRow({ product: p, b }: { product: Product; b: ReturnType<typeof useKitBuilder> }) {
  const variants = p.variants.length
    ? p.variants
    : [{ id: '', label: p.unit, price: p.promoPrice ?? p.price, available: p.inStock, sku: p.sku }];
  return (
    <li className="rounded-xl bg-white p-3 shadow-sm ring-1 ring-black/5">
      <p className="font-medium">{p.name}</p>
      <ul className="mt-2 space-y-1">
        {variants.map((v) => {
          const vid = v.id || null;
          const qty = b.quantityOf(p.id, vid);
          return (
            <li key={v.id || 'base'} className="flex items-center justify-between gap-3 text-sm">
              <span className={v.available && p.inStock ? '' : 'text-neutral-400'}>
                {v.label} — {formatXof(v.price)}
              </span>
              <span className="flex items-center gap-2">
                <button
                  aria-label={`Retirer un ${p.name} ${v.label}`}
                  className="h-9 w-9 rounded-lg ring-1 ring-black/10 disabled:opacity-30"
                  disabled={qty === 0}
                  onClick={() => b.setQuantity(p, vid, qty - 1)}
                >
                  −
                </button>
                <span className="w-6 text-center tabular-nums" aria-live="polite">
                  {qty}
                </span>
                <button
                  aria-label={`Ajouter un ${p.name} ${v.label}`}
                  className="h-9 w-9 rounded-lg bg-brand-600 text-white disabled:opacity-30"
                  disabled={!v.available || !p.inStock || qty >= (p.maxQuantity ?? 99)}
                  onClick={() => b.setQuantity(p, vid, qty + 1)}
                >
                  +
                </button>
              </span>
            </li>
          );
        })}
      </ul>
    </li>
  );
}
