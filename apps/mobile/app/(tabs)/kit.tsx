import { useState } from 'react';
import { Text, View } from 'react-native';
import { useKitBuilder } from '@ktr/app-core';
import { ApiError, formatXof } from '@ktr/shared';
import {
  Badge,
  Button,
  Card,
  CATEGORY_ICONS,
  ErrorText,
  H2,
  Loading,
  Muted,
  Price,
  Row,
  Screen,
  Stepper,
  colors,
  useGo,
} from '@/ui';

const ORDER = ['riz', 'huile', 'sucre', 'pates-farines', 'conserves', 'lait-cafe', 'condiments'];

export default function KitBuilderScreen() {
  const b = useKitBuilder();
  const go = useGo();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  if (b.productsLoading)
    return (
      <Screen>
        <Loading />
      </Screen>
    );

  const missing = b.localValidation.errors.filter((e) => e.code === 'MISSING_CATEGORY');
  const submit = async () => {
    setMsg(null);
    try {
      const res = await b.addToCart();
      setMsg(
        res.valid
          ? { ok: true, text: 'Votre kit a été ajouté au panier.' }
          : { ok: false, text: res.errors[0]?.message ?? 'Kit invalide.' },
      );
    } catch (e) {
      setMsg({ ok: false, text: e instanceof ApiError ? e.message : 'Ajout impossible.' });
    }
  };

  return (
    <Screen>
      <Muted>Choisissez au moins un riz et une huile, puis complétez avec ce que vous voulez.</Muted>
      <Card>
        <H2>Votre kit</H2>
        {b.items.length === 0 ? (
          <Muted>Aucun produit sélectionné.</Muted>
        ) : (
          b.items.map((i) => {
            const p = b.products.find((x) => x.id === i.productId);
            const v = p?.variants.find((x) => x.id === i.variantId);
            return (
              <Text key={`${i.productId}${i.variantId ?? ''}`}>
                {i.quantity} × {p?.name}
                {v ? ` (${v.label})` : ''}
              </Text>
            );
          })
        )}
        {b.items.length > 0 &&
          missing.map((e) => (
            <Text key={e.categorySlug} accessibilityRole="alert" style={{ color: colors.danger }}>
              ✗ {e.message}
            </Text>
          ))}
        {b.items.length > 0 &&
          b.serverValidation &&
          !b.serverValidation.valid &&
          b.serverValidation.errors
            .filter((e) => !['MISSING_CATEGORY', 'EMPTY'].includes(e.code))
            .map((e, k) => (
              <Text key={k} style={{ color: colors.danger }}>
                ✗ {e.message}
              </Text>
            ))}
        <Row>
          <Muted>{b.totalIsServer ? 'Total (serveur)' : 'Estimation'}</Muted>
          <Price amount={b.total} size={20} />
        </Row>
        <Button
          title={b.validating ? 'Vérification…' : 'Ajouter au panier'}
          disabled={!b.canAddToCart}
          onPress={() => void submit()}
        />
        {msg && (
          <Text accessibilityRole="alert" style={{ color: msg.ok ? '#166534' : colors.danger }}>
            {msg.text}
          </Text>
        )}
        {msg?.ok && <Button title="Voir le panier" variant="secondary" onPress={() => go('/panier')} />}
      </Card>

      {ORDER.map((slug) => {
        const items = b.products.filter((p) => p.categorySlug === slug);
        if (!items.length) return null;
        return (
          <View key={slug} style={{ gap: 8 }}>
            <Row>
              <H2>
                {CATEGORY_ICONS[slug]} {items[0]?.categoryName}
              </H2>
              {(slug === 'riz' || slug === 'huile') && <Badge text="obligatoire" tone="amber" />}
            </Row>
            {items.map((p) => {
              const variants = p.variants.length
                ? p.variants
                : [
                    {
                      id: '',
                      label: p.unit,
                      price: p.promoPrice ?? p.price,
                      available: p.inStock,
                      sku: p.sku,
                    },
                  ];
              return (
                <Card key={p.id}>
                  <Text style={{ fontWeight: '600' }}>{p.name}</Text>
                  {variants.map((v) => {
                    const vid = v.id || null;
                    return (
                      <Row key={v.id || 'base'}>
                        <Text style={{ flex: 1, opacity: v.available ? 1 : 0.4 }}>
                          {v.label} — {formatXof(v.price)}
                        </Text>
                        <Stepper
                          label={`${p.name} ${v.label}`}
                          value={b.quantityOf(p.id, vid)}
                          max={v.available ? (p.maxQuantity ?? 99) : 0}
                          onChange={(q) => b.setQuantity(p, vid, q)}
                        />
                      </Row>
                    );
                  })}
                </Card>
              );
            })}
          </View>
        );
      })}
      <ErrorText error={null} />
    </Screen>
  );
}
