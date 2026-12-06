import { Text } from 'react-native';
import { useAuth, useCart } from '@ktr/app-core';
import { formatXof } from '@ktr/shared';
import { Button, Card, Empty, H2, Loading, Muted, Price, Row, Screen, Stepper, colors, useGo } from '@/ui';

export default function CartScreen() {
  const cart = useCart();
  const { status } = useAuth();
  const go = useGo();
  if (cart.loading)
    return (
      <Screen>
        <Loading />
      </Screen>
    );
  if (cart.lines.length === 0)
    return (
      <Screen>
        <Empty title="Votre panier est vide" message="Ajoutez des produits ou composez un kit." />
        <Button title="Voir le catalogue" onPress={() => go('/catalogue')} />
      </Screen>
    );
  const blocked = cart.lines.some((l) => !l.available);
  return (
    <Screen>
      {cart.lines.map((l) => (
        <Card key={l.id}>
          <Text style={{ fontWeight: '600' }}>
            {l.label}
            {l.variantLabel ? ` — ${l.variantLabel}` : ''}
          </Text>
          <Muted>
            {formatXof(l.unitPrice)} l’unité
            {l.composition?.length ? ` · kit personnalisé (${l.composition.length} produits)` : ''}
          </Muted>
          {l.issue ? (
            <Text accessibilityRole="alert" style={{ color: colors.danger }}>
              {l.issue}
            </Text>
          ) : null}
          <Row>
            <Stepper
              label={l.label}
              value={l.quantity}
              min={0}
              onChange={(q) => void cart.setQuantity(l.id, q)}
            />
            <Price amount={l.lineTotal} />
          </Row>
          <Button title="Retirer" variant="secondary" onPress={() => void cart.remove(l.id)} />
        </Card>
      ))}
      <Card>
        <H2>Récapitulatif</H2>
        <Row>
          <Text>Sous-total</Text>
          <Price amount={cart.subtotal} />
        </Row>
        <Row>
          <Text>Livraison</Text>
          <Text>
            {cart.isServerCart
              ? cart.deliveryFee
                ? formatXof(cart.deliveryFee)
                : 'Offerte'
              : 'Calculée à la commande'}
          </Text>
        </Row>
        <Row>
          <Text style={{ fontWeight: '700' }}>Total</Text>
          <Price amount={cart.total} size={20} />
        </Row>
        {!cart.isServerCart && (
          <Muted>
            Panier enregistré sur cet appareil. Connectez-vous pour le fusionner avec votre compte ; les prix
            sont vérifiés par le serveur.
          </Muted>
        )}
        {blocked && (
          <Text accessibilityRole="alert" style={{ color: colors.danger }}>
            Certains articles ne sont plus disponibles.
          </Text>
        )}
        <Button
          title={status === 'authenticated' ? 'Passer la commande' : 'Se connecter pour commander'}
          disabled={blocked}
          onPress={() => go(status === 'authenticated' ? '/checkout' : '/connexion')}
        />
      </Card>
    </Screen>
  );
}
