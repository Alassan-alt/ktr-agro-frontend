import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useCreateTicket, useTickets } from '@ktr/app-core';
import {
  TICKET_REASONS,
  TICKET_REASON_LABELS,
  TICKET_STATUS_LABELS,
  createTicketRequestSchema,
} from '@ktr/shared';
import { Badge, Button, Card, ErrorText, Field, H2, Loading, Muted, Row, Screen, colors } from '@/ui';

export default function TicketsScreen() {
  const tickets = useTickets();
  const create = useCreateTicket();
  const [reason, setReason] = useState<(typeof TICKET_REASONS)[number]>('ORDER_DELAY');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | undefined>();
  const submit = async () => {
    const parsed = createTicketRequestSchema.safeParse({ reason, description });
    if (!parsed.success) return setError(parsed.error.issues[0]?.message);
    setError(undefined);
    await create.mutateAsync(parsed.data);
    setDescription('');
  };
  return (
    <Screen>
      <Card>
        <H2>Nouvelle réclamation</H2>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {TICKET_REASONS.map((r) => (
            <Pressable
              key={r}
              accessibilityRole="button"
              accessibilityState={{ selected: reason === r }}
              onPress={() => setReason(r)}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 8,
                borderRadius: 99,
                backgroundColor: reason === r ? colors.brand : '#fff',
                borderWidth: 1,
                borderColor: colors.line,
              }}
            >
              <Text style={{ color: reason === r ? '#fff' : colors.text, fontSize: 12 }}>
                {TICKET_REASON_LABELS[r]}
              </Text>
            </Pressable>
          ))}
        </View>
        <Field
          label="Description"
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={4}
          error={error}
        />
        <ErrorText error={create.error} />
        <Button title="Envoyer" onPress={() => void submit()} loading={create.isPending} />
        <Muted>Pièces jointes : à prévoir avec le backend.</Muted>
      </Card>
      {tickets.isLoading ? (
        <Loading />
      ) : (
        tickets.data?.items.map((t) => (
          <Card key={t.id}>
            <Row>
              <Text style={{ fontWeight: '700' }}>{t.reference}</Text>
              <Badge
                text={TICKET_STATUS_LABELS[t.status]}
                tone={t.status === 'RESOLVED' || t.status === 'CLOSED' ? 'green' : 'amber'}
              />
            </Row>
            {t.messages.map((m) => (
              <Text key={m.id}>
                <Text style={{ fontWeight: '600' }}>{m.author === 'STAFF' ? 'KTR AGRO' : 'Vous'} : </Text>
                {m.body}
              </Text>
            ))}
          </Card>
        ))
      )}
    </Screen>
  );
}
