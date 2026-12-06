import { Pressable, Text, View } from 'react-native';
import { useCategories, useKits, useProducts } from '@ktr/app-core';
import { formatXof } from '@ktr/shared';
import { appConfig } from '@/config';
import {
  Button,
  Card,
  CATEGORY_ICONS,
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

export default function Home() {
  const go = useGo();
  const categories = useCategories();
  const featured = useProducts({ featured: true, pageSize: 6 });
  const kits = useKits();
  return (
    <Screen>
      {appConfig.useMocks && (
        <Text
          style={{ backgroundColor: '#fef3c7', color: '#92400e', padding: 8, borderRadius: 8, fontSize: 12 }}
        >
          Mode démo : données simulées. Compte : awa@example.ci / demo1234
        </Text>
      )}
      <View style={{ backgroundColor: colors.brand, borderRadius: 16, padding: 20, gap: 8 }}>
        <Text style={{ color: '#dcefd0', fontSize: 12, textTransform: 'uppercase' }}>
          Livraison à Abidjan
        </Text>
        <Text style={{ color: '#fff', fontSize: 24, fontWeight: '800' }}>
          Vos courses du mois, en un kit.
        </Text>
        <Button title="Composer mon kit" variant="secondary" onPress={() => go('/kit')} />
      </View>
      <H2>Catégories</H2>
      {categories.isLoading ? (
        <Loading />
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {categories.data?.items.map((c) => (
            <Pressable
              key={c.id}
              accessibilityRole="button"
              onPress={() => go(`/catalogue?categorie=${c.slug}`)}
              style={{
                backgroundColor: '#fff',
                borderRadius: 10,
                padding: 10,
                borderWidth: 1,
                borderColor: colors.line,
              }}
            >
              <Text>
                {CATEGORY_ICONS[c.slug] ?? '🛒'} {c.name}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
      <H2>Nos kits</H2>
      {kits.isLoading ? (
        <Loading />
      ) : (
        kits.data?.items.map((k) => (
          <Card key={k.id} onPress={() => go(k.type === 'CUSTOM' ? '/kit' : `/kit/${k.id}`)}>
            <Text style={{ fontWeight: '700' }}>
              {CATEGORY_ICONS['kit']} {k.name}
            </Text>
            <Muted>{k.description}</Muted>
            <Text>
              {k.type === 'CUSTOM' ? 'dès ' : ''}
              {formatXof(k.price)}
            </Text>
          </Card>
        ))
      )}
      <H2>Produits mis en avant</H2>
      {featured.isLoading ? (
        <Loading />
      ) : featured.error ? (
        <ErrorText error={featured.error} />
      ) : (
        featured.data?.items.map((p) => (
          <Card key={p.id} onPress={() => go(`/produit/${p.id}`)}>
            <Row>
              <Text style={{ flex: 1, fontWeight: '600' }}>
                {CATEGORY_ICONS[p.categorySlug]} {p.name}
              </Text>
              <Price amount={p.promoPrice ?? p.price} />
            </Row>
          </Card>
        ))
      )}
      <H1> </H1>
    </Screen>
  );
}
