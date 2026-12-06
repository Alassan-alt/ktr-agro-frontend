import { Link, useNavigate } from 'react-router';
import { useState } from 'react';
import { useAddressMutations, useAddresses, useCart, useCreateOrder } from '@ktr/app-core';
import {
  ABIDJAN_COMMUNES,
  PAYMENT_PLAN_LABELS,
  addressInputSchema,
  formatXof,
  type PaymentPlan,
} from '@ktr/shared';
import { AuthGuard } from '@/components/AuthGuard';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Field,
  Input,
  PageTitle,
  Price,
  Select,
  Spinner,
} from '@/components/ui';
import { useDocumentTitle } from '@/lib/useDocumentTitle';

export default function CheckoutPage() {
  useDocumentTitle('Validation de la commande');
  return (
    <AuthGuard>
      <Checkout />
    </AuthGuard>
  );
}

function Checkout() {
  const navigate = useNavigate();
  const cart = useCart();
  const addresses = useAddresses();
  const mutations = useAddressMutations();
  const createOrder = useCreateOrder();
  const [addressId, setAddressId] = useState('');
  const [plan, setPlan] = useState<PaymentPlan>('FULL');
  const [note, setNote] = useState('');
  const [accept, setAccept] = useState(false);
  const [adding, setAdding] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState({
    label: '',
    recipientName: '',
    phone: '',
    commune: 'Cocody',
    quarter: '',
    street: '',
    details: '',
  });

  if (cart.loading || addresses.isLoading) return <Spinner />;
  if (cart.lines.length === 0)
    return (
      <EmptyState
        title="Votre panier est vide"
        action={
          <Link to="/catalogue" className="font-semibold text-brand-700 underline">
            Retour au catalogue
          </Link>
        }
      />
    );

  const list = addresses.data?.items ?? [];
  const selected = addressId || list.find((a) => a.isDefault)?.id || list[0]?.id || '';

  const saveAddress = async () => {
    const parsed = addressInputSchema.safeParse({
      ...form,
      details: form.details || null,
      isDefault: list.length === 0,
    });
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((i) => [i.path.join('.'), i.message])));
      return;
    }
    setErrors({});
    const created = await mutations.create.mutateAsync(parsed.data);
    setAddressId(created.id);
    setAdding(false);
  };

  const submit = async () => {
    const order = await createOrder.mutateAsync({
      addressId: selected,
      paymentPlan: plan,
      note: note || null,
      acceptTerms: true,
      expectedTotal: cart.total,
    });
    void navigate(`/paiement?commande=${order.id}`);
  };

  return (
    <>
      <PageTitle title="Validation de la commande" />
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          <Card>
            <h2 className="mb-3 text-lg font-semibold">1. Adresse de livraison (Abidjan)</h2>
            {list.length > 0 && (
              <ul className="space-y-2">
                {list.map((a) => (
                  <li key={a.id}>
                    <label className="flex cursor-pointer gap-3 rounded-lg p-3 ring-1 ring-black/10 has-[:checked]:ring-2 has-[:checked]:ring-brand-600">
                      <input
                        type="radio"
                        name="address"
                        checked={selected === a.id}
                        onChange={() => setAddressId(a.id)}
                      />
                      <span className="text-sm">
                        <b>{a.label}</b> — {a.recipientName}
                        <br />
                        {a.street}, {a.quarter}, {a.commune}
                        <br />
                        {a.phone}
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            )}
            {!adding ? (
              <Button variant="secondary" className="mt-3" onClick={() => setAdding(true)}>
                + Nouvelle adresse
              </Button>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <Field label="Nom de l’adresse" error={errors['label']}>
                  <Input
                    value={form.label}
                    onChange={(e) => setForm({ ...form, label: e.target.value })}
                    placeholder="Maison"
                  />
                </Field>
                <Field label="Destinataire" error={errors['recipientName']}>
                  <Input
                    value={form.recipientName}
                    onChange={(e) => setForm({ ...form, recipientName: e.target.value })}
                  />
                </Field>
                <Field label="Téléphone" error={errors['phone']}>
                  <Input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+225 07 00 00 00 00"
                    inputMode="tel"
                  />
                </Field>
                <Field label="Commune" error={errors['commune']}>
                  <Select
                    value={form.commune}
                    onChange={(e) => setForm({ ...form, commune: e.target.value })}
                  >
                    {ABIDJAN_COMMUNES.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="Quartier" error={errors['quarter']}>
                  <Input
                    value={form.quarter}
                    onChange={(e) => setForm({ ...form, quarter: e.target.value })}
                  />
                </Field>
                <Field label="Rue / repère" error={errors['street']}>
                  <Input value={form.street} onChange={(e) => setForm({ ...form, street: e.target.value })} />
                </Field>
                <div className="sm:col-span-2">
                  <Field label="Précisions (facultatif)">
                    <Input
                      value={form.details}
                      onChange={(e) => setForm({ ...form, details: e.target.value })}
                    />
                  </Field>
                </div>
                <div className="flex gap-2 sm:col-span-2">
                  <Button onClick={() => void saveAddress()} disabled={mutations.create.isPending}>
                    Enregistrer l’adresse
                  </Button>
                  <Button variant="ghost" onClick={() => setAdding(false)}>
                    Annuler
                  </Button>
                </div>
              </div>
            )}
          </Card>

          <Card>
            <h2 className="mb-3 text-lg font-semibold">2. Mode de règlement</h2>
            <div className="space-y-2">
              {(['FULL', 'INSTALLMENTS'] as const).map((p) => (
                <label
                  key={p}
                  className="flex cursor-pointer gap-3 rounded-lg p-3 ring-1 ring-black/10 has-[:checked]:ring-2 has-[:checked]:ring-brand-600"
                >
                  <input type="radio" name="plan" checked={plan === p} onChange={() => setPlan(p)} />
                  <span className="text-sm">
                    <b>{PAYMENT_PLAN_LABELS[p]}</b>
                    <br />
                    <span className="text-neutral-600">
                      {p === 'FULL'
                        ? 'Orange Money ou Wave, en une fois.'
                        : 'Plusieurs versements Mobile Money — échéancier et conditions à valider avec KTR AGRO.'}
                    </span>
                  </span>
                </label>
              ))}
            </div>
            <div className="mt-4">
              <Field label="Instruction pour le livreur (facultatif)">
                <Input value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} />
              </Field>
            </div>
          </Card>
        </div>

        <Card className="lg:self-start">
          <h2 className="text-lg font-semibold">Récapitulatif</h2>
          <ul className="mt-3 space-y-1 text-sm">
            {cart.lines.map((l) => (
              <li key={l.id} className="flex justify-between gap-2">
                <span>
                  {l.quantity} × {l.label}
                </span>
                <span className="tabular-nums">{formatXof(l.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-1 border-t pt-3 text-sm">
            <div className="flex justify-between">
              <dt>Livraison</dt>
              <dd>{cart.deliveryFee ? formatXof(cart.deliveryFee) : 'Offerte'}</dd>
            </div>
            <div className="flex justify-between text-base">
              <dt className="font-semibold">Total</dt>
              <dd>
                <Price amount={cart.total} />
              </dd>
            </div>
          </dl>
          <label className="mt-4 flex gap-2 text-sm">
            <input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} />
            <span>
              J’accepte les{' '}
              <Link className="underline" to="/legal/cgv">
                conditions générales de vente
              </Link>
              .
            </span>
          </label>
          {createOrder.error && (
            <div className="mt-3">
              <ErrorState error={createOrder.error} />
            </div>
          )}
          <Button
            className="mt-4 w-full"
            disabled={!accept || !selected || createOrder.isPending}
            onClick={() => void submit()}
          >
            {createOrder.isPending ? 'Création…' : 'Confirmer et payer'}
          </Button>
          <p className="mt-2 text-xs text-neutral-500">
            Le serveur recalcule les prix et le stock ; si le total change, vous serez prévenu avant toute
            commande.
          </p>
        </Card>
      </div>
    </>
  );
}
