import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider } from '@ktr/app-core';
import { appConfig } from '@/config';
import { storage } from '@/storage';
import { colors } from '@/ui';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppProvider config={appConfig} storage={storage}>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerTintColor: colors.brandDark,
            headerStyle: { backgroundColor: colors.bg },
            contentStyle: { backgroundColor: colors.bg },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="produit/[id]" options={{ title: 'Produit' }} />
          <Stack.Screen name="kit/[id]" options={{ title: 'Kit' }} />
          <Stack.Screen name="checkout" options={{ title: 'Commande' }} />
          <Stack.Screen name="paiement/initier" options={{ title: 'Paiement' }} />
          <Stack.Screen name="paiement/[id]" options={{ title: 'Résultat du paiement' }} />
          <Stack.Screen name="commandes/index" options={{ title: 'Mes commandes' }} />
          <Stack.Screen name="commandes/[id]" options={{ title: 'Commande' }} />
          <Stack.Screen name="paiements" options={{ title: 'Paiements & soldes' }} />
          <Stack.Screen name="notifications" options={{ title: 'Notifications' }} />
          <Stack.Screen name="adresses" options={{ title: 'Mes adresses' }} />
          <Stack.Screen name="reclamations" options={{ title: 'Réclamations' }} />
          <Stack.Screen name="connexion" options={{ title: 'Connexion', presentation: 'modal' }} />
          <Stack.Screen name="inscription" options={{ title: 'Créer un compte', presentation: 'modal' }} />
        </Stack>
      </AppProvider>
    </SafeAreaProvider>
  );
}
