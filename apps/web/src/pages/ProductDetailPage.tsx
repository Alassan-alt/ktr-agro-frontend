import { Link, useParams } from 'react-router';
import { useState } from 'react';
import { useCart, useProduct } from '@ktr/app-core';
import { ApiError, unitPriceOf } from '@ktr/shared';
import {
  Badge,
  Button,
  ErrorState,
  Field,
  Input,
  Price,
  ProductThumb,
  Select,
  Spinner,
} from '@/components/ui';
import { useDocumentTitle } from '@/lib/useDocumentTitle';

export default function ProductDetailPage() {
  useDocumentTitle('Produit');
  const { id = '' } = useParams();
  const { data: p, isLoading, error } = useProduct(id);
  const cart = useCart();
  const [variantId, setVariantId] = useState<string>('');
  const [qty, setQty] = useState(1);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  if (isLoading) return <Spinner />;
  if (error || !p) return <ErrorState error={error} />;

  const selected = variantId || p.variants.find((v) => v.available)?.id || '';
  const price = unitPriceOf(p, selected || null);
  const max = p.maxQuantity ?? 99;

  const add = async () => {
    setMsg(null);
    try {
      await cart.add(
        { type: 'PRODUCT', productId: p.id, variantId: selected || null, quantity: qty },
        {
          label: p.name,
          variantLabel: p.variants.find((v) => v.id === selected)?.label ?? null,
          unitPrice: price,
          maxQuantity: max,
        },
      );
      setMsg({ ok: true, text: 'Ajouté au panier.' });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof ApiError ? e.message : 'Ajout impossible.' });
    }
  };

  return (
    <div className="grid gap-8 md:grid-cols-2">
      <div>
        <ProductThumb slug={p.categorySlug} size="lg" />
        {p.images.length === 0 && (
          <p className="mt-2 text-xs text-neutral-500">
            Photo à venir (gestion des médias côté back-office).
          </p>
        )}
      </div>
      <div className="space-y-4">
        <nav className="text-sm text-neutral-500">
          <Link to="/catalogue" className="hover:underline">
            Catalogue
          </Link>{' '}
          / {p.categoryName}
        </nav>
        <h1 className="text-3xl font-bold text-brand-900">{p.name}</h1>
        <p className="text-sm text-neutral-500">
          Réf. {p.sku}
          {p.brand ? ` · ${p.brand}` : ''}
        </p>
        <p className="text-neutral-700">{p.shortDescription}</p>
        <div className="flex items-center gap-3">
          <Price amount={price} className="text-2xl" />
          {p.promoPrice && <Badge color="amber">Promo</Badge>}
          {p.inStock ? <Badge color="green">En stock</Badge> : <Badge color="red">Rupture de stock</Badge>}
        </div>
        {p.variants.length > 0 && (
          <Field label="Format">
            <Select value={selected} onChange={(e) => setVariantId(e.target.value)}>
              {p.variants.map((v) => (
                <option key={v.id} value={v.id} disabled={!v.available}>
                  {v.label}
                  {v.available ? '' : ' (indisponible)'}
                </option>
              ))}
            </Select>
          </Field>
        )}
        <Field label="Quantité" hint={`Maximum ${max}`}>
          <Input
            type="number"
            min={p.minQuantity}
            max={max}
            value={qty}
            onChange={(e) => setQty(Math.max(1, Math.min(max, Number(e.target.value) || 1)))}
            className="max-w-28"
          />
        </Field>
        <Button onClick={() => void add()} disabled={!p.inStock || cart.loading}>
          Ajouter au panier
        </Button>
        {msg && (
          <p role="status" className={msg.ok ? 'text-sm text-green-700' : 'text-sm text-red-700'}>
            {msg.text}{' '}
            {msg.ok && (
              <Link to="/panier" className="font-semibold underline">
                Voir le panier
              </Link>
            )}
          </p>
        )}
        <p className="text-xs text-neutral-500">
          Le prix et la disponibilité sont confirmés par le serveur à la commande.
        </p>
        <section className="border-t pt-4">
          <h2 className="font-semibold">Description</h2>
          <p className="mt-1 text-sm text-neutral-700">{p.description}</p>
          {p.details && (
            <dl className="mt-3 space-y-1 text-sm">
              {p.details.composition && (
                <div>
                  <dt className="inline font-medium">Composition : </dt>
                  <dd className="inline">{p.details.composition}</dd>
                </div>
              )}
              {p.details.origin && (
                <div>
                  <dt className="inline font-medium">Origine : </dt>
                  <dd className="inline">{p.details.origin}</dd>
                </div>
              )}
              {p.details.storage && (
                <div>
                  <dt className="inline font-medium">Conservation : </dt>
                  <dd className="inline">{p.details.storage}</dd>
                </div>
              )}
            </dl>
          )}
        </section>
      </div>
    </div>
  );
}
