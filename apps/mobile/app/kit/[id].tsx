import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';
import { useCart, useKit } from '@ktr/app-core';
import { ApiError, formatXof } from '@ktr/shared';
import {
  Badge,
  Button,
  Card,
  ErrorText,
  H1,
  H2,
  Loading,
  Muted,
  Price,
  Row,
  Screen,
  colors,
  useGo,
} from '@/ui';

export default function KitScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: kit, isLoading, error } = useKit(id);
  const cart = useCart();
  const go = useGo();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  if (isLoading)
    return (
      <Screen>
        <Loading />
      </Screen>
    );
  if (error || !kit)
    return (
      <Screen>
        <ErrorText error={error} />
      </Screen>
    );
  const add = async () => {
    try {
      await cart.add({ type: 'KIT', kitId: kit.id, quantity: 1 }, { label: kit.name, unitPrice: kit.price });
      setMsg({ ok: true, text: 'Kit ajouté au panier.' });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof ApiError ? e.message : 'Ajout impossible.' });
    }
  };
  return (
    <Screen>
      <H1>{kit.name}</H1>
      <Muted>{kit.description}</Muted>
      <Row>
        <Price amount={kit.price} size={22} />
        <Badge text={kit.pricingMode === 'FIXED' ? 'Prix fixe' : 'Somme des composants'} />
      </Row>
      <Button title="Ajouter le kit au panier" onPress={() => void add()} disabled={!kit.available} />
      {msg && (
        <Text accessibilityRole="alert" style={{ color: msg.ok ? '#166534' : colors.danger }}>
          {msg.text}
        </Text>
      )}
      {msg?.ok && <Button title="Voir le panier" variant="secondary" onPress={() => go('/panier')} />}
      <H2>Composition</H2>
      <Card>
        {kit.components.map((c) => (
          <Row key={`${c.productId}${c.variantId ?? ''}`}>
            <Text style={{ flex: 1 }}>
              {c.quantity} × {c.productName}
              {c.variantLabel ? ` — ${c.variantLabel}` : ''}
            </Text>
            <Text>{formatXof(c.unitPrice * c.quantity)}</Text>
          </Row>
        ))}
      </Card>
    </Screen>
  );
}
