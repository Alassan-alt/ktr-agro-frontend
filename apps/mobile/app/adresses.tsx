import { useState } from 'react';
import { Text } from 'react-native';
import { useAddressMutations, useAddresses } from '@ktr/app-core';
import { AddressForm } from '@/AddressForm';
import { Badge, Button, Card, Empty, Loading, Muted, Screen } from '@/ui';

export default function AddressesScreen() {
  const { data, isLoading } = useAddresses();
  const m = useAddressMutations();
  const [open, setOpen] = useState(false);
  if (isLoading)
    return (
      <Screen>
        <Loading />
      </Screen>
    );
  const list = data?.items ?? [];
  return (
    <Screen>
      {list.length === 0 && <Empty title="Aucune adresse" message="Ajoutez une adresse de livraison." />}
      {list.map((a) => (
        <Card key={a.id}>
          <Text style={{ fontWeight: '700' }}>{a.label}</Text>
          {a.isDefault && <Badge text="Par défaut" tone="green" />}
          <Muted>
            {a.recipientName} · {a.phone}
          </Muted>
          <Muted>
            {a.street}, {a.quarter}, {a.commune}
          </Muted>
          {!a.isDefault && (
            <Button
              title="Définir par défaut"
              variant="secondary"
              onPress={() => m.update.mutate({ id: a.id, body: { isDefault: true } })}
            />
          )}
          <Button title="Supprimer" variant="danger" onPress={() => m.remove.mutate(a.id)} />
        </Card>
      ))}
      {open ? (
        <AddressForm isFirst={list.length === 0} onDone={() => setOpen(false)} />
      ) : (
        <Button title="+ Ajouter une adresse" onPress={() => setOpen(true)} />
      )}
    </Screen>
  );
}
