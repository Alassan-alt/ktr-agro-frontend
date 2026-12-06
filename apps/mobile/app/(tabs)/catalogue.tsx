import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useCategories, useProducts } from '@ktr/app-core';
import {
  Badge,
  Button,
  Card,
  CATEGORY_ICONS,
  Empty,
  ErrorText,
  Field,
  Loading,
  Muted,
  Price,
  Row,
  Screen,
  colors,
  useGo,
} from '@/ui';

const PAGE = 10;

export default function Catalogue() {
  const go = useGo();
  const params = useLocalSearchParams<{ categorie?: string }>();
  const categories = useCategories();
  const [q, setQ] = useState('');
  const [category, setCategory] = useState<string | undefined>(params.categorie);
  const [available, setAvailable] = useState(false);
  const [sort, setSort] = useState<'newest' | 'price_asc' | 'price_desc'>('newest');
  const [count, setCount] = useState(PAGE);
  // Pagination « charger plus » : on agrandit pageSize (le contrat serveur reste page/pageSize).
  const products = useProducts({
    pageSize: count,
    q,
    sort,
    ...(category ? { categorySlug: category } : {}),
    ...(available ? { available: true } : {}),
  });
  const chip = (label: string, active: boolean, onPress: () => void) => (
    <Pressable
      key={label}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={{
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 99,
        backgroundColor: active ? colors.brand : '#fff',
        borderWidth: 1,
        borderColor: colors.line,
      }}
    >
      <Text style={{ color: active ? '#fff' : colors.text, fontSize: 13 }}>{label}</Text>
    </Pressable>
  );
  return (
    <Screen>
      <Field
        label="Rechercher (nom ou référence)"
        value={q}
        onChangeText={(t) => {
          setQ(t);
          setCount(PAGE);
        }}
        placeholder="Riz, huile, KTR-…"
        returnKeyType="search"
      />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {chip('Toutes', !category, () => setCategory(undefined))}
        {categories.data?.items.map((c) =>
          chip(`${CATEGORY_ICONS[c.slug] ?? ''} ${c.name}`, category === c.slug, () => setCategory(c.slug)),
        )}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {chip('Disponibles', available, () => setAvailable(!available))}
        {chip('Prix ↑', sort === 'price_asc', () => setSort(sort === 'price_asc' ? 'newest' : 'price_asc'))}
        {chip('Prix ↓', sort === 'price_desc', () =>
          setSort(sort === 'price_desc' ? 'newest' : 'price_desc'),
        )}
      </View>
      {products.isLoading ? (
        <Loading />
      ) : products.error ? (
        <ErrorText error={products.error} />
      ) : products.data && products.data.items.length > 0 ? (
        <>
          <Muted>{products.data.pagination.total} résultat(s)</Muted>
          {products.data.items.map((p) => (
            <Card key={p.id} onPress={() => go(`/produit/${p.id}`)}>
              <Row>
                <Text style={{ flex: 1, fontWeight: '600' }}>
                  {CATEGORY_ICONS[p.categorySlug]} {p.name}
                </Text>
                <Price
                  amount={
                    p.variants.length
                      ? Math.min(...p.variants.map((v) => v.price))
                      : (p.promoPrice ?? p.price)
                  }
                />
              </Row>
              <Row>
                <Muted>
                  {p.variants.length ? 'dès · ' : ''}
                  {p.categoryName}
                </Muted>
                {!p.inStock && <Badge text="Rupture" tone="red" />}
              </Row>
            </Card>
          ))}
          {products.data.pagination.total > products.data.items.length && (
            <Button title="Charger plus" variant="secondary" onPress={() => setCount(count + PAGE)} />
          )}
        </>
      ) : (
        <Empty title="Aucun produit trouvé" message="Essayez d’autres mots-clés ou retirez des filtres." />
      )}
    </Screen>
  );
}
