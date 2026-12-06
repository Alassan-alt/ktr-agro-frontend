import { Text } from 'react-native';
import { useOrders } from '@ktr/app-core';
import { ORDER_STATUS_LABELS, formatDateFr, formatXof } from '@ktr/shared';
import { Badge, Card, Empty, ErrorText, Loading, Muted, Row, Screen, useGo } from '@/ui';

export default function OrdersScreen() {
  const { data, isLoading, error } = useOrders({ pageSize: 50 });
  const go = useGo();
  if (isLoading)
    return (
      <Screen>
        <Loading />
      </Screen>
    );
  return (
    <Screen>
      <ErrorText error={error} />
      {data && data.items.length === 0 && <Empty title="Aucune commande" />}
      {data?.items.map((o) => (
        <Card key={o.id} onPress={() => go(`/commandes/${o.id}`)}>
          <Row>
            <Text style={{ fontWeight: '700' }}>{o.reference}</Text>
            <Badge
              text={ORDER_STATUS_LABELS[o.status]}
              tone={
                o.status === 'COMPLETED' || o.status === 'PAID'
                  ? 'green'
                  : o.status === 'CANCELLED'
                    ? 'red'
                    : 'amber'
              }
            />
          </Row>
          <Muted>
            {formatDateFr(o.createdAt)} · {formatXof(o.total)}
            {o.balance > 0 && o.status !== 'CANCELLED' ? ` · solde ${formatXof(o.balance)}` : ''}
          </Muted>
        </Card>
      ))}
    </Screen>
  );
}
