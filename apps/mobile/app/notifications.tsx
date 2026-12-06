import { Text } from 'react-native';
import { useMarkNotificationRead, useNotifications } from '@ktr/app-core';
import { formatDateFr } from '@ktr/shared';
import { Card, Empty, ErrorText, Loading, Muted, Screen } from '@/ui';

export default function NotificationsScreen() {
  const { data, isLoading, error } = useNotifications();
  const mark = useMarkNotificationRead();
  if (isLoading)
    return (
      <Screen>
        <Loading />
      </Screen>
    );
  return (
    <Screen>
      <ErrorText error={error} />
      {data?.items.length === 0 && <Empty title="Aucune notification" />}
      {data?.items.map((n) => (
        <Card key={n.id} onPress={n.readAt ? undefined : () => mark.mutate(n.id)}>
          <Text style={{ fontWeight: n.readAt ? '500' : '800' }}>{n.title}</Text>
          <Text>{n.body}</Text>
          <Muted>
            {formatDateFr(n.createdAt, true)}
            {n.readAt ? '' : ' · toucher pour marquer comme lue'}
          </Muted>
        </Card>
      ))}
    </Screen>
  );
}
