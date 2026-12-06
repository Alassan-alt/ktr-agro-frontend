import { Link, useParams } from 'react-router';
import { useState } from 'react';
import { useCart, useKit } from '@ktr/app-core';
import { ApiError, formatXof } from '@ktr/shared';
import { Badge, Button, Card, CATEGORY_ICONS, ErrorState, Price, Spinner } from '@/components/ui';
import { useDocumentTitle } from '@/lib/useDocumentTitle';

export default function KitDetailPage() {
  useDocumentTitle('Kit');
  const { id = '' } = useParams();
  const { data: kit, isLoading, error } = useKit(id);
  const cart = useCart();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  if (isLoading) return <Spinner />;
  if (error || !kit) return <ErrorState error={error} />;

  const add = async () => {
    setMsg(null);
    try {
      await cart.add({ type: 'KIT', kitId: kit.id, quantity: 1 }, { label: kit.name, unitPrice: kit.price });
      setMsg({ ok: true, text: 'Kit ajouté au panier.' });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof ApiError ? e.message : 'Ajout impossible.' });
    }
  };

  return (
    <div className="space-y-6">
      <nav className="text-sm text-neutral-500">
        <Link to="/catalogue?type=kits" className="hover:underline">
          Kits
        </Link>{' '}
        / {kit.name}
      </nav>
      <div className="grid gap-8 md:grid-cols-2">
        <div
          className="flex h-64 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-50 to-sand-100 text-8xl"
          aria-hidden
        >
          {CATEGORY_ICONS['kit']}
        </div>
        <div className="space-y-4">
          <h1 className="text-3xl font-bold text-brand-900">{kit.name}</h1>
          <p className="text-neutral-700">{kit.description}</p>
          <div className="flex items-center gap-3">
            <Price amount={kit.price} className="text-2xl" />
            <Badge color="gray">{kit.pricingMode === 'FIXED' ? 'Prix fixe' : 'Somme des composants'}</Badge>
            {kit.available ? (
              <Badge color="green">Disponible</Badge>
            ) : (
              <Badge color="red">Indisponible</Badge>
            )}
          </div>
          <Button onClick={() => void add()} disabled={!kit.available}>
            Ajouter le kit au panier
          </Button>
          {msg && (
            <p role="status" className={msg.ok ? 'text-sm text-green-700' : 'text-sm text-red-700'}>
              {msg.text}
            </p>
          )}
          <p className="text-xs text-neutral-500">
            Remplacer ou ajuster les composants d’un kit prédéfini : à valider avec KTR AGRO.
          </p>
        </div>
      </div>
      <Card>
        <h2 className="mb-3 text-lg font-semibold">Composition du kit</h2>
        <ul className="divide-y">
          {kit.components.map((c) => (
            <li
              key={`${c.productId}-${c.variantId ?? ''}`}
              className="flex items-center justify-between py-2 text-sm"
            >
              <span>
                {c.quantity} × {c.productName}
                {c.variantLabel ? ` — ${c.variantLabel}` : ''}
              </span>
              <span className="tabular-nums text-neutral-600">{formatXof(c.unitPrice * c.quantity)}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
