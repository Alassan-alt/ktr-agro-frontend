import { Link, useNavigate, useSearchParams } from 'react-router';
import { useState } from 'react';
import { useInitiatePayment, useOrder } from '@ktr/app-core';
import {
  PAYMENT_PROVIDERS,
  PAYMENT_PROVIDER_LABELS,
  formatXof,
  initiatePaymentRequestSchema,
  type PaymentProvider,
} from '@ktr/shared';
import { AuthGuard } from '@/components/AuthGuard';
import {
  Button,
  Card,
  ErrorState,
  Field,
  Input,
  PageTitle,
  Price,
  Spinner,
  useFieldErrors,
} from '@/components/ui';
import { useDocumentTitle } from '@/lib/useDocumentTitle';

export default function PaymentPage() {
  useDocumentTitle('Paiement');
  return (
    <AuthGuard>
      <Inner />
    </AuthGuard>
  );
}

function Inner() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('commande') ?? undefined;
  const order = useOrder(orderId);
  const initiate = useInitiatePayment();
  const [provider, setProvider] = useState<PaymentProvider>('ORANGE_MONEY');
  const [phone, setPhone] = useState('');
  const [localErrors, setLocalErrors] = useState<Record<string, string>>({});
  const serverErrors = useFieldErrors(initiate.error);

  if (!orderId) return <ErrorState error={null} />;
  if (order.isLoading) return <Spinner />;
  if (order.error || !order.data) return <ErrorState error={order.error} />;
  const o = order.data;
  const nextInstallment = o.installments.find((i) => i.receivedAmount < i.expectedAmount);
  const due = nextInstallment ? nextInstallment.expectedAmount - nextInstallment.receivedAmount : o.balance;

  if (o.balance === 0) {
    return (
      <Card>
        <p>
          La commande {o.reference} est entièrement payée.{' '}
          <Link className="underline" to={`/compte/commandes/${o.id}`}>
            Voir la commande
          </Link>
        </p>
      </Card>
    );
  }

  const pay = async () => {
    const parsed = initiatePaymentRequestSchema.safeParse({
      orderId: o.id,
      provider,
      payerPhone: phone,
      ...(nextInstallment ? { installmentId: nextInstallment.id } : {}),
      amount: due,
    });
    if (!parsed.success) {
      setLocalErrors(Object.fromEntries(parsed.error.issues.map((i) => [i.path.join('.'), i.message])));
      return;
    }
    setLocalErrors({});
    const res = await initiate.mutateAsync(parsed.data);
    // Passerelle externe (ex. Wave) : si le prestataire fournit une URL, elle serait ouverte ici.
    // En mode mock l'URL est factice, on reste dans l'application.
    void navigate(`/paiement/${res.payment.id}`);
  };

  return (
    <div className="mx-auto max-w-xl">
      <PageTitle title="Paiement Mobile Money" subtitle={`Commande ${o.reference}`} />
      <Card className="space-y-4">
        <dl className="space-y-1 text-sm">
          <div className="flex justify-between">
            <dt>Total de la commande</dt>
            <dd>{formatXof(o.total)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>Déjà payé</dt>
            <dd>{formatXof(o.paidAmount)}</dd>
          </div>
          <div className="flex justify-between border-t pt-2 text-base">
            <dt className="font-semibold">
              {nextInstallment
                ? `À payer maintenant (versement ${nextInstallment.number}/${o.installments.length})`
                : 'À payer maintenant'}
            </dt>
            <dd>
              <Price amount={due} />
            </dd>
          </div>
        </dl>
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Opérateur</legend>
          <div className="grid grid-cols-2 gap-2">
            {PAYMENT_PROVIDERS.map((p) => (
              <label
                key={p}
                className="flex cursor-pointer items-center gap-2 rounded-lg p-3 ring-1 ring-black/10 has-[:checked]:ring-2 has-[:checked]:ring-brand-600"
              >
                <input
                  type="radio"
                  name="provider"
                  checked={provider === p}
                  onChange={() => setProvider(p)}
                />{' '}
                {PAYMENT_PROVIDER_LABELS[p]}
              </label>
            ))}
          </div>
        </fieldset>
        <Field
          label="Numéro Mobile Money qui paie"
          error={localErrors['payerPhone'] ?? serverErrors['payerPhone']}
          hint="Démo : un numéro finissant par 99 simule un échec, par 98 un paiement en vérification."
        >
          <Input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            inputMode="tel"
            placeholder="+225 07 00 00 00 01"
          />
        </Field>
        {initiate.error && <ErrorState error={initiate.error} />}
        <Button className="w-full" onClick={() => void pay()} disabled={initiate.isPending}>
          {initiate.isPending ? 'Initialisation…' : `Payer ${formatXof(due)}`}
        </Button>
        <p className="text-xs text-neutral-500">
          La confirmation vient uniquement du serveur (prestataire de paiement). Ne payez pas deux fois : si
          le résultat tarde, il sera visible dans votre compte.
        </p>
      </Card>
    </div>
  );
}
