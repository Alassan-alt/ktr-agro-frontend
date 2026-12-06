import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text } from 'react-native';
import { useAuth } from '@ktr/app-core';
import { ApiError, registerRequestSchema } from '@ktr/shared';
import { Button, ErrorText, Field, Screen } from '@/ui';

export default function RegisterScreen() {
  const { register } = useAuth();
  const router = useRouter();
  const [f, setF] = useState({ name: '', phone: '', email: '', password: '' });
  const [accept, setAccept] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    const parsed = registerRequestSchema.safeParse({
      ...f,
      email: f.email || null,
      password: f.password || undefined,
      acceptTerms: accept,
    });
    if (!parsed.success)
      return setErrors(Object.fromEntries(parsed.error.issues.map((i) => [i.path.join('.'), i.message])));
    setErrors({});
    setBusy(true);
    try {
      await register(parsed.data);
      router.back();
    } catch (e) {
      if (e instanceof ApiError) setErrors(e.fieldErrors());
      setError(e);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Screen>
      <Field
        label="Nom complet"
        value={f.name}
        onChangeText={(t) => setF({ ...f, name: t })}
        error={errors['name']}
      />
      <Field
        label="Téléphone"
        value={f.phone}
        onChangeText={(t) => setF({ ...f, phone: t })}
        keyboardType="phone-pad"
        placeholder="+225 07 00 00 00 00"
        error={errors['phone']}
      />
      <Field
        label="E-mail (facultatif)"
        value={f.email}
        onChangeText={(t) => setF({ ...f, email: t })}
        autoCapitalize="none"
        keyboardType="email-address"
        error={errors['email']}
      />
      <Field
        label="Mot de passe (8 caractères min.)"
        value={f.password}
        onChangeText={(t) => setF({ ...f, password: t })}
        secureTextEntry
        error={errors['password']}
      />
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: accept }}
        onPress={() => setAccept(!accept)}
      >
        <Text>{accept ? '☑' : '☐'} J’accepte les CGU et la politique de confidentialité</Text>
      </Pressable>
      {errors['acceptTerms'] ? <Text style={{ color: '#b91c1c' }}>{errors['acceptTerms']}</Text> : null}
      <ErrorText error={error} />
      <Button title="Créer mon compte" onPress={() => void submit()} loading={busy} />
    </Screen>
  );
}
