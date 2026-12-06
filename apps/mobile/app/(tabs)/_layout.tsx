import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { useCart } from '@ktr/app-core';
import { colors } from '@/ui';

const icon = (e: string) => () => <Text style={{ fontSize: 20 }}>{e}</Text>;

export default function TabsLayout() {
  const cart = useCart();
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.brand,
        headerStyle: { backgroundColor: colors.bg },
        headerTitleStyle: { color: colors.brandDark },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Accueil', tabBarIcon: icon('🏠') }} />
      <Tabs.Screen name="catalogue" options={{ title: 'Catalogue', tabBarIcon: icon('🛒') }} />
      <Tabs.Screen name="kit" options={{ title: 'Mon kit', tabBarIcon: icon('🧺') }} />
      <Tabs.Screen
        name="panier"
        options={{
          title: 'Panier',
          tabBarIcon: icon('👜'),
          ...(cart.count > 0 ? { tabBarBadge: cart.count } : {}),
        }}
      />
      <Tabs.Screen name="compte" options={{ title: 'Compte', tabBarIcon: icon('👤') }} />
    </Tabs>
  );
}
