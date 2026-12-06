import { useLocalSearchParams } from 'expo-router';
import { Text } from 'react-native';
import { usePayment } from '@ktr/app-core';
import { PAYMENT_PROVIDER_LABELS } from '@ktr/shared';
import { Badge, Button, ErrorText, H1, Loading, Muted, Price, Screen, useGo } from '@/ui';

export default function PaymentResultScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: p, error, isLoading } = usePayment(id);
  const go = useGo();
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
  const waiting = p.status === 'CREATED' || p.status === 'PENDING';
  const ok = p.status === 'CONFIRMED';
  const verifying = p.status === 'VERIFYING';
  return (
    <Screen>
      <Text style={{ fontSize: 56, textAlign: 'center' }}>
        {ok ? '✅' : waiting ? '📱' : verifying ? '🔎' : '⚠️'}
      </Text>
      <H1>
        {ok
          ? 'Paiement confirmé'
          : waiting
            ? 'En attente de votre validation'
            : verifying
              ? 'Vérification en cours'
              : 'Paiement non abouti'}
      </H1>
      <Badge text={p.status} tone={ok ? 'green' : waiting || verifying ? 'amber' : 'red'} />
      <Price amount={p.amount} size={28} />
      <Muted>{PAYMENT_PROVIDER_LABELS[p.provider]}</Muted>
      {waiting && (
        <Muted>Validez le paiement sur votre téléphone. Cet écran se met à jour automatiquement.</Muted>
      )}
      {verifying && (
        <Text>Résultat non encore confirmé : ne relancez pas de paiement. Vous serez notifié.</Text>
      )}
      {(p.status === 'FAILED' || p.status === 'EXPIRED' || p.status === 'CANCELLED') && (
        <Text style={{ color: '#b91c1c' }}>{p.failureReason ?? 'Le paiement n’a pas abouti.'}</Text>
      )}
      <Button title="Voir ma commande" onPress={() => go(`/commandes/${p.orderId}`)} />
      {(p.status === 'FAILED' || p.status === 'EXPIRED' || p.status === 'CANCELLED') && (
        <Button
          title="Réessayer"
          variant="secondary"
          onPress={() => go(`/paiement/initier?commande=${p.orderId}`)}
        />
      )}
      <Muted>Si vous quittez l’écran, retrouvez le résultat dans Compte → Paiements & soldes.</Muted>
    </Screen>
  );
}
