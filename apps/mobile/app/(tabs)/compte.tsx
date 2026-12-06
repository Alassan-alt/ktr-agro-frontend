import { useAuth } from '@ktr/app-core';
import { ROLE_LABELS } from '@ktr/shared';
import { Button, Card, H1, Loading, Muted, Screen, useGo } from '@/ui';

export default function AccountScreen() {
  const { user, status, logout } = useAuth();
  const go = useGo();
  if (status === 'loading')
    return (
      <Screen>
        <Loading />
      </Screen>
    );
  if (!user) {
    return (
      <Screen>
        <H1>Mon compte</H1>
        <Muted>Connectez-vous pour suivre vos commandes, vos paiements et gérer vos adresses.</Muted>
        <Button title="Se connecter" onPress={() => go('/connexion')} />
        <Button title="Créer un compte" variant="secondary" onPress={() => go('/inscription')} />
      </Screen>
    );
  }
  const links: [string, string][] = [
    ['Mes commandes et suivi', '/commandes'],
    ['Paiements & soldes', '/paiements'],
    ['Mes adresses', '/adresses'],
    ['Notifications', '/notifications'],
    ['Réclamations', '/reclamations'],
  ];
  return (
    <Screen>
      <H1>{user.name}</H1>
      <Muted>
        {user.phone ?? user.email} · {ROLE_LABELS[user.role]}
      </Muted>
      {links.map(([label, path]) => (
        <Card key={path} onPress={() => go(path)}>
          <Muted>{label} →</Muted>
        </Card>
      ))}
      <Button title="Se déconnecter" variant="secondary" onPress={() => void logout()} />
    </Screen>
  );
}
