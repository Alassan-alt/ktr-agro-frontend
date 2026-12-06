import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text } from 'react-native';
import { useAddresses, useAuth, useCart, useCreateOrder } from '@ktr/app-core';
import { PAYMENT_PLAN_LABELS, formatXof, type PaymentPlan } from '@ktr/shared';
import { Button, Card, ErrorText, H2, Loading, Muted, Price, Row, Screen, colors } from '@/ui';
import { AddressForm } from '@/AddressForm';

export default function CheckoutScreen() {
  const router = useRouter();
  const { status } = useAuth();
  const cart = useCart();
  const addresses = useAddresses();
  const createOrder = useCreateOrder();
  const [addressId, setAddressId] = useState('');
  const [plan, setPlan] = useState<PaymentPlan>('FULL');
  const [accept, setAccept] = useState(false);

  if (status !== 'authenticated')
    return (
      <Screen>
        <Muted>Connectez-vous pour commander.</Muted>
        <Button title="Se connecter" onPress={() => router.push('/connexion' as never)} />
      </Screen>
    );
  if (cart.loading || addresses.isLoading)
    return (
      <Screen>
        <Loading />
      </Screen>
    );
  const list = addresses.data?.items ?? [];
  const selected = addressId || list.find((a) => a.isDefault)?.id || list[0]?.id || '';

  const submit = async () => {
    const order = await createOrder.mutateAsync({
      addressId: selected,
      paymentPlan: plan,
      acceptTerms: true,
      expectedTotal: cart.total,
    });
    router.replace(`/paiement/initier?commande=${order.id}` as never);
  };

  const choice = (active: boolean, onPress: () => void, children: React.ReactNode) => (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={{
        padding: 12,
        borderRadius: 10,
        borderWidth: 2,
        borderColor: active ? colors.brand : colors.line,
        backgroundColor: '#fff',
      }}
    >
      {children}
    </Pressable>
  );

  return (
    <Screen>
      <H2>1. Adresse de livraison</H2>
      {list.map((a) =>
        choice(
          selected === a.id,
          () => setAddressId(a.id),
          <Text key={a.id}>
            <Text style={{ fontWeight: '700' }}>{a.label}</Text>
            {'\n'}
            {a.street}, {a.quarter}, {a.commune}
          </Text>,
        ),
      )}
      {list.length === 0 && <AddressForm isFirst />}
      <H2>2. Mode de règlement</H2>
      {(['FULL', 'INSTALLMENTS'] as const).map((p) =>
        choice(
          plan === p,
          () => setPlan(p),
          <Text key={p}>
            <Text style={{ fontWeight: '700' }}>{PAYMENT_PLAN_LABELS[p]}</Text>
            {p === 'INSTALLMENTS' ? '\nÉchéancier à valider avec KTR AGRO.' : '\nOrange Money ou Wave.'}
          </Text>,
        ),
      )}
      <Card>
        <H2>Récapitulatif</H2>
        {cart.lines.map((l) => (
          <Row key={l.id}>
            <Text style={{ flex: 1 }}>
              {l.quantity} × {l.label}
            </Text>
            <Text>{formatXof(l.lineTotal)}</Text>
          </Row>
        ))}
        <Row>
          <Text>Livraison</Text>
          <Text>{cart.deliveryFee ? formatXof(cart.deliveryFee) : 'Offerte'}</Text>
        </Row>
        <Row>
          <Text style={{ fontWeight: '700' }}>Total</Text>
          <Price amount={cart.total} size={20} />
        </Row>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: accept }}
          onPress={() => setAccept(!accept)}
        >
          <Text>{accept ? '☑' : '☐'} J’accepte les conditions générales de vente</Text>
        </Pressable>
        <ErrorText error={createOrder.error} />
        <Button
          title="Confirmer et payer"
          disabled={!accept || !selected}
          loading={createOrder.isPending}
          onPress={() => void submit()}
        />
      </Card>
    </Screen>
  );
}
