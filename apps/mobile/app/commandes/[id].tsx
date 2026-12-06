import { useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';
import { useOrder, useOrderTimeline } from '@ktr/app-core';
import { DELIVERY_STATUS_LABELS, ORDER_STATUS_LABELS, formatDateFr, formatXof } from '@ktr/shared';
import { Badge, Button, Card, ErrorText, H1, H2, Loading, Muted, Row, Screen, colors, useGo } from '@/ui';

export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const order = useOrder(id);
  const timeline = useOrderTimeline(id);
  const go = useGo();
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
  const payable = (o.status === 'PENDING_PAYMENT' || o.status === 'PARTIALLY_PAID') && o.balance > 0;
  return (
    <Screen>
      <H1>{o.reference}</H1>
      <Row>
        <Badge text={ORDER_STATUS_LABELS[o.status]} tone="amber" />
        <Badge text={DELIVERY_STATUS_LABELS[o.deliveryStatus]} />
      </Row>
      <Card>
        {o.lines.map((l) => (
          <Row key={l.id}>
            <Text style={{ flex: 1 }}>
              {l.quantity} × {l.label}
            </Text>
            <Text>{formatXof(l.lineTotal)}</Text>
          </Row>
        ))}
        <Row>
          <Text>Livraison</Text>
          <Text>{o.deliveryFee ? formatXof(o.deliveryFee) : 'Offerte'}</Text>
        </Row>
        <Row>
          <Text style={{ fontWeight: '700' }}>Total</Text>
          <Text style={{ fontWeight: '700' }}>{formatXof(o.total)}</Text>
        </Row>
        <Row>
          <Text>Payé</Text>
          <Text>{formatXof(o.paidAmount)}</Text>
        </Row>
        <Row>
          <Text style={{ fontWeight: '700' }}>Solde restant</Text>
          <Text style={{ fontWeight: '700' }}>{formatXof(o.balance)}</Text>
        </Row>
      </Card>
      {payable && (
        <Button title="Payer maintenant" onPress={() => go(`/paiement/initier?commande=${o.id}`)} />
      )}
      {o.installments.length > 0 && (
        <Card>
          <H2>Échéancier</H2>
          {o.installments.map((i) => (
            <Row key={i.id}>
              <Text>Versement {i.number}</Text>
              <Text>
                {formatXof(i.receivedAmount)} / {formatXof(i.expectedAmount)}
              </Text>
            </Row>
          ))}
        </Card>
      )}
      <H2>Suivi</H2>
      {timeline.isLoading ? (
        <Loading />
      ) : (
        <View style={{ borderLeftWidth: 2, borderLeftColor: colors.brand, paddingLeft: 14, gap: 12 }}>
          {timeline.data?.map((e) => (
            <View key={e.id}>
              <Text style={{ fontWeight: '600' }}>{e.label}</Text>
              <Muted>
                {formatDateFr(e.at, true)}
                {e.reason ? ` · ${e.reason}` : ''}
              </Muted>
            </View>
          ))}
        </View>
      )}
    </Screen>
  );
}
