import { Text } from 'react-native';
import { useOrders, usePaymentHistory } from '@ktr/app-core';
import { PAYMENT_PROVIDER_LABELS, PAYMENT_STATUS_LABELS, formatDateFr, formatXof } from '@ktr/shared';
import { Badge, Card, Empty, ErrorText, H2, Loading, Muted, Price, Row, Screen, useGo } from '@/ui';

export default function PaymentsScreen() {
  const payments = usePaymentHistory();
  const orders = useOrders({ pageSize: 50 });
  const go = useGo();
  if (payments.isLoading || orders.isLoading)
    return (
      <Screen>
        <Loading />
      </Screen>
    );
  const due = (orders.data?.items ?? []).filter(
    (o) => o.balance > 0 && !['CANCELLED', 'DRAFT'].includes(o.status),
  );
  return (
    <Screen>
      <ErrorText error={payments.error} />
      <Card>
        <H2>Solde restant à régler</H2>
        <Price amount={due.reduce((s, o) => s + o.balance, 0)} size={24} />
        {due.map((o) => (
          <Row key={o.id}>
            <Text onPress={() => go(`/commandes/${o.id}`)} style={{ textDecorationLine: 'underline' }}>
              {o.reference}
            </Text>
            <Text>{formatXof(o.balance)}</Text>
          </Row>
        ))}
      </Card>
      <H2>Historique</H2>
      {payments.data?.items.length === 0 && <Empty title="Aucun paiement" />}
      {payments.data?.items.map((p) => (
        <Card key={p.id} onPress={() => go(`/paiement/${p.id}`)}>
          <Row>
            <Text style={{ fontWeight: '600' }}>
              {PAYMENT_PROVIDER_LABELS[p.provider]} · {formatXof(p.amount)}
            </Text>
            <Badge
              text={PAYMENT_STATUS_LABELS[p.status]}
              tone={p.status === 'CONFIRMED' ? 'green' : p.status === 'FAILED' ? 'red' : 'amber'}
            />
          </Row>
          <Muted>
            {formatDateFr(p.createdAt, true)} · {p.orderReference ?? p.orderId}
          </Muted>
        </Card>
      ))}
    </Screen>
  );
}
