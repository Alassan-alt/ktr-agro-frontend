import { Link } from 'react-router';
import { useCart } from '@ktr/app-core';
import { Button, ButtonLink, Card, EmptyState, Input, PageTitle, Price, Spinner } from '@/components/ui';
import { formatXof } from '@ktr/shared';
import { useAuth } from '@ktr/app-core';
import { useDocumentTitle } from '@/lib/useDocumentTitle';

export default function CartPage() {
  useDocumentTitle('Panier');
  const cart = useCart();
  const { status } = useAuth();
  if (cart.loading) return <Spinner />;

  if (cart.lines.length === 0) {
    return (
      <>
        <PageTitle title="Mon panier" />
        <EmptyState
          title="Votre panier est vide"
          message="Ajoutez des produits ou composez un kit."
          action={<ButtonLink href="/catalogue">Voir le catalogue</ButtonLink>}
        />
      </>
    );
  }
  const blocked = cart.lines.some((l) => !l.available);

  return (
    <>
      <PageTitle title="Mon panier" subtitle={`${cart.count} article(s)`} />
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <ul className="space-y-3">
          {cart.lines.map((l) => (
            <li key={l.id} className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-black/5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">
                    {l.label}
                    {l.variantLabel ? ` — ${l.variantLabel}` : ''}
                  </p>
                  <p className="text-sm text-neutral-600">{formatXof(l.unitPrice)} l’unité</p>
                  {l.composition && l.composition.length > 0 && (
                    <p className="mt-1 text-xs text-neutral-500">
                      Kit personnalisé · {l.composition.length} produit(s)
                    </p>
                  )}
                  {l.issue && (
                    <p role="alert" className="mt-1 text-sm text-red-700">
                      {l.issue}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <label className="sr-only" htmlFor={`q-${l.id}`}>
                    Quantité
                  </label>
                  <Input
                    id={`q-${l.id}`}
                    type="number"
                    min={1}
                    max={99}
                    className="w-20"
                    value={l.quantity}
                    onChange={(e) => void cart.setQuantity(l.id, Math.max(1, Number(e.target.value) || 1))}
                  />
                  <Price amount={l.lineTotal} className="w-28 text-right" />
                  <Button
                    variant="ghost"
                    aria-label={`Retirer ${l.label}`}
                    onClick={() => void cart.remove(l.id)}
                  >
                    Retirer
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <Card className="lg:self-start">
          <h2 className="text-lg font-semibold">Récapitulatif</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt>Sous-total</dt>
              <dd>
                <Price amount={cart.subtotal} />
              </dd>
            </div>
            <div className="flex justify-between">
              <dt>Livraison</dt>
              <dd>
                {cart.isServerCart
                  ? cart.deliveryFee === 0
                    ? 'Offerte'
                    : formatXof(cart.deliveryFee)
                  : 'Calculée à la commande'}
              </dd>
            </div>
            <div className="flex justify-between border-t pt-2 text-base">
              <dt className="font-semibold">Total</dt>
              <dd>
                <Price amount={cart.total} />
              </dd>
            </div>
          </dl>
          {!cart.isServerCart && (
            <p className="mt-3 text-xs text-neutral-500">
              Panier enregistré sur cet appareil. Connectez-vous pour le fusionner avec votre compte ; les
              prix sont vérifiés par le serveur.
            </p>
          )}
          {blocked && (
            <p role="alert" className="mt-3 text-sm text-red-700">
              Certains articles ne sont plus disponibles : modifiez votre panier.
            </p>
          )}
          <div className="mt-4">
            {status === 'authenticated' ? (
              <ButtonLink href="/checkout">Passer la commande</ButtonLink>
            ) : (
              <Link
                to="/connexion?redirect=/checkout"
                className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
              >
                Se connecter pour commander
              </Link>
            )}
          </div>
        </Card>
      </div>
    </>
  );
}
