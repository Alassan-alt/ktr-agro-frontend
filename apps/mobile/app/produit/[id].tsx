import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useCart, useProduct } from '@ktr/app-core';
import { ApiError, unitPriceOf } from '@ktr/shared';
import {
  Badge,
  Button,
  CATEGORY_ICONS,
  ErrorText,
  H1,
  Loading,
  Muted,
  Price,
  Screen,
  Stepper,
  colors,
  useGo,
} from '@/ui';

export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: p, isLoading, error } = useProduct(id);
  const cart = useCart();
  const go = useGo();
  const [variantId, setVariantId] = useState('');
  const [qty, setQty] = useState(1);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  if (isLoading)
    return (
      <Screen>
        <Loading />
      </Screen>
    );
  if (error || !p)
    return (
      <Screen>
        <ErrorText error={error} />
      </Screen>
    );
  const selected = variantId || p.variants.find((v) => v.available)?.id || '';
  const price = unitPriceOf(p, selected || null);

  const add = async () => {
    setMsg(null);
    try {
      await cart.add(
        { type: 'PRODUCT', productId: p.id, variantId: selected || null, quantity: qty },
        {
          label: p.name,
          variantLabel: p.variants.find((v) => v.id === selected)?.label ?? null,
          unitPrice: price,
          maxQuantity: p.maxQuantity ?? 99,
        },
      );
      setMsg({ ok: true, text: 'Ajouté au panier.' });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof ApiError ? e.message : 'Ajout impossible.' });
    }
  };

  return (
    <Screen>
      <Text style={{ fontSize: 64, textAlign: 'center' }}>{CATEGORY_ICONS[p.categorySlug] ?? '🛒'}</Text>
      <H1>{p.name}</H1>
      <Muted>
        Réf. {p.sku}
        {p.brand ? ` · ${p.brand}` : ''}
      </Muted>
      <Text>{p.shortDescription}</Text>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <Price amount={price} size={22} />
        {p.inStock ? <Badge text="En stock" tone="green" /> : <Badge text="Rupture" tone="red" />}
      </View>
      {p.variants.length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {p.variants.map((v) => (
            <Pressable
              key={v.id}
              disabled={!v.available}
              accessibilityRole="button"
              accessibilityState={{ selected: selected === v.id, disabled: !v.available }}
              onPress={() => setVariantId(v.id)}
              style={{
                opacity: v.available ? 1 : 0.4,
                paddingHorizontal: 12,
                paddingVertical: 10,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: selected === v.id ? colors.brand : colors.line,
                backgroundColor: selected === v.id ? colors.brandLight : '#fff',
              }}
            >
              <Text>{v.label}</Text>
            </Pressable>
          ))}
        </View>
      )}
      <Stepper label={p.name} value={qty} min={1} max={p.maxQuantity ?? 99} onChange={setQty} />
      <Button title="Ajouter au panier" onPress={() => void add()} disabled={!p.inStock} />
      {msg && (
        <Text accessibilityRole="alert" style={{ color: msg.ok ? '#166534' : colors.danger }}>
          {msg.text}
        </Text>
      )}
      {msg?.ok && <Button title="Voir le panier" variant="secondary" onPress={() => go('/panier')} />}
      <Muted>{p.description}</Muted>
    </Screen>
  );
}
