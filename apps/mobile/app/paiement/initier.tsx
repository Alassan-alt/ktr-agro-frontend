import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text } from 'react-native';
import { useInitiatePayment, useOrder } from '@ktr/app-core';
import {
  PAYMENT_PROVIDERS,
  PAYMENT_PROVIDER_LABELS,
  formatXof,
  initiatePaymentRequestSchema,
  type PaymentProvider,
} from '@ktr/shared';
import { Button, Card, ErrorText, Field, Loading, Muted, Price, Row, Screen, colors } from '@/ui';

export default function InitiatePaymentScreen() {
  const router = useRouter();
  const { commande } = useLocalSearchParams<{ commande: string }>();
  const order = useOrder(commande);
  const initiate = useInitiatePayment();
  const [provider, setProvider] = useState<PaymentProvider>('ORANGE_MONEY');
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  if (order.isLoading)
    return (
      <Screen>
        <Loading />
      </Screen>
    );
  if (!order.data)
    return (
      <Screen>
        <ErrorText error={order.error} />
      </Screen>
    );
  const o = order.data;
  const next = o.installments.find((i) => i.receivedAmount < i.expectedAmount);
  const due = next ? next.expectedAmount - next.receivedAmount : o.balance;
  const pay = async () => {
    const parsed = initiatePaymentRequestSchema.safeParse({
      orderId: o.id,
      provider,
      payerPhone: phone,
      amount: due,
      ...(next ? { installmentId: next.id } : {}),
    });
    if (!parsed.success)
      return setErrors(Object.fromEntries(parsed.error.issues.map((i) => [i.path.join('.'), i.message])));
    setErrors({});
    const res = await initiate.mutateAsync(parsed.data);
    router.replace(`/paiement/${res.payment.id}` as never);
  };
  return (
    <Screen>
      <Muted>Commande {o.reference}</Muted>
      <Card>
        <Row>
          <Text>Total</Text>
          <Text>{formatXof(o.total)}</Text>
        </Row>
        <Row>
          <Text>Déjà payé</Text>
          <Text>{formatXof(o.paidAmount)}</Text>
        </Row>
        <Row>
          <Text style={{ fontWeight: '700' }}>À payer maintenant</Text>
          <Price amount={due} size={20} />
        </Row>
      </Card>
      {PAYMENT_PROVIDERS.map((p) => (
        <Pressable
          key={p}
          accessibilityRole="radio"
          accessibilityState={{ selected: provider === p }}
          onPress={() => setProvider(p)}
          style={{
            padding: 14,
            borderRadius: 10,
            borderWidth: 2,
            borderColor: provider === p ? colors.brand : colors.line,
            backgroundColor: '#fff',
          }}
        >
          <Text style={{ fontWeight: '600' }}>{PAYMENT_PROVIDER_LABELS[p]}</Text>
        </Pressable>
      ))}
      <Field
        label="Numéro Mobile Money qui paie"
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
        placeholder="+225 07 00 00 00 01"
        error={errors['payerPhone']}
      />
      <Muted>Démo : un numéro finissant par 99 simule un échec, par 98 une vérification en cours.</Muted>
      <ErrorText error={initiate.error} />
      <Button
        title={`Payer ${formatXof(due)}`}
        loading={initiate.isPending}
        onPress={() => void pay()}
        disabled={o.balance === 0}
      />
    </Screen>
  );
}
