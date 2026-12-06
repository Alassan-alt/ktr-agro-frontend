import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';
import { useAuth } from '@ktr/app-core';
import { ApiError, loginRequestSchema } from '@ktr/shared';
import { appConfig } from '@/config';
import { Button, ErrorText, Field, Muted, Screen, useGo } from '@/ui';

export default function LoginScreen() {
  const { login } = useAuth();
  const router = useRouter();
  const go = useGo();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    const parsed = loginRequestSchema.safeParse({ identifier, password });
    if (!parsed.success)
      return setErrors(Object.fromEntries(parsed.error.issues.map((i) => [i.path.join('.'), i.message])));
    setErrors({});
    setBusy(true);
    setError(null);
    try {
      await login(parsed.data);
      router.back();
    } catch (e) {
      setError(e instanceof ApiError ? e : new Error('Connexion impossible'));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Screen>
      <Field
        label="Téléphone ou e-mail"
        value={identifier}
        onChangeText={setIdentifier}
        autoCapitalize="none"
        autoComplete="username"
        error={errors['identifier']}
      />
      <Field
        label="Mot de passe"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="current-password"
        error={errors['password']}
      />
      <ErrorText error={error} />
      <Button title="Se connecter" onPress={() => void submit()} loading={busy} />
      <Muted>Connexion par code SMS (OTP) : prévue, arbitrage en attente avec KTR AGRO.</Muted>
      {appConfig.useMocks && (
        <Text style={{ backgroundColor: '#fef3c7', padding: 8, borderRadius: 8, fontSize: 12 }}>
          Démo : awa@example.ci / demo1234
        </Text>
      )}
      <Button
        title="Créer un compte"
        variant="secondary"
        onPress={() => {
          router.back();
          go('/inscription');
        }}
      />
    </Screen>
  );
}
