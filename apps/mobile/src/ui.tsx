import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ApiError, formatXof } from '@ktr/shared';

export const colors = {
  brand: '#3b7d20',
  brandDark: '#1b3a10',
  brandLight: '#f1f8ec',
  bg: '#faf8f2',
  text: '#1f2a1a',
  muted: '#6b7280',
  line: '#e5e7eb',
  danger: '#b91c1c',
  warn: '#b45309',
};

export const CATEGORY_ICONS: Record<string, string> = {
  riz: '🌾',
  huile: '🫒',
  sucre: '🍬',
  'pates-farines': '🍝',
  conserves: '🥫',
  'lait-cafe': '☕',
  condiments: '🧂',
  kit: '🧺',
};

export function Screen({ children, scroll = true }: { children: ReactNode; scroll?: boolean }) {
  const body = scroll ? (
    <ScrollView contentContainerStyle={s.screen} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  ) : (
    <View style={s.screen}>{children}</View>
  );
  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: colors.bg }}>
      {body}
    </SafeAreaView>
  );
}

export function H1({ children }: { children: ReactNode }) {
  return (
    <Text accessibilityRole="header" style={s.h1}>
      {children}
    </Text>
  );
}
export function H2({ children }: { children: ReactNode }) {
  return (
    <Text accessibilityRole="header" style={s.h2}>
      {children}
    </Text>
  );
}
export const Muted = ({ children }: { children: ReactNode }) => <Text style={s.muted}>{children}</Text>;

export function Button({
  title,
  onPress,
  variant = 'primary',
  disabled,
  loading,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  loading?: boolean;
}) {
  const bg = variant === 'primary' ? colors.brand : variant === 'danger' ? colors.danger : '#fff';
  const fg = variant === 'secondary' ? colors.brand : '#fff';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        s.btn,
        { backgroundColor: bg, opacity: disabled ? 0.45 : pressed ? 0.85 : 1 },
        variant === 'secondary' && { borderWidth: 1, borderColor: colors.brand },
      ]}
    >
      {loading ? <ActivityIndicator color={fg} /> : <Text style={[s.btnText, { color: fg }]}>{title}</Text>}
    </Pressable>
  );
}

export function Card({ children, onPress }: { children: ReactNode; onPress?: () => void }) {
  if (onPress)
    return (
      <Pressable accessibilityRole="button" onPress={onPress} style={s.card}>
        {children}
      </Pressable>
    );
  return <View style={s.card}>{children}</View>;
}

export function Field({
  label,
  error,
  ...props
}: TextInputProps & { label: string; error?: string | undefined }) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor="#9ca3af"
        {...props}
        style={[s.input, error ? { borderColor: colors.danger } : null]}
      />
      {error ? (
        <Text accessibilityRole="alert" style={s.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

export function Price({ amount, size = 16 }: { amount: number; size?: number }) {
  return (
    <Text style={{ fontWeight: '700', fontSize: size, color: colors.brandDark }}>{formatXof(amount)}</Text>
  );
}

export function Badge({ text, tone = 'gray' }: { text: string; tone?: 'green' | 'amber' | 'red' | 'gray' }) {
  const map = {
    green: ['#dcfce7', '#166534'],
    amber: ['#fef3c7', '#92400e'],
    red: ['#fee2e2', '#991b1b'],
    gray: ['#f3f4f6', '#374151'],
  } as const;
  const [bg, fg] = map[tone];
  return (
    <Text
      style={{
        alignSelf: 'flex-start',
        backgroundColor: bg,
        color: fg,
        fontSize: 12,
        fontWeight: '600',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 99,
        overflow: 'hidden',
      }}
    >
      {text}
    </Text>
  );
}

export function Loading() {
  return (
    <ActivityIndicator style={{ marginVertical: 24 }} color={colors.brand} accessibilityLabel="Chargement" />
  );
}

export function ErrorText({ error }: { error: unknown }) {
  if (!error) return null;
  return (
    <Text accessibilityRole="alert" style={s.error}>
      {error instanceof ApiError ? error.message : 'Une erreur est survenue.'}
    </Text>
  );
}

export function Empty({ title, message }: { title: string; message?: string }) {
  return (
    <View style={[s.card, { alignItems: 'center' }]}>
      <Text style={{ fontWeight: '700' }}>{title}</Text>
      {message ? <Text style={s.muted}>{message}</Text> : null}
    </View>
  );
}

export function useGo() {
  const r = useRouter();
  return (path: string) => r.push(path as never);
}

export function Row({ children }: { children: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
      {children}
    </View>
  );
}

export function Stepper({
  value,
  onChange,
  min = 0,
  max = 99,
  label,
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  label: string;
}) {
  const b = (t: string, d: number, off: boolean) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${d > 0 ? 'Ajouter' : 'Retirer'} ${label}`}
      disabled={off}
      onPress={() => onChange(value + d)}
      style={[s.step, { opacity: off ? 0.3 : 1, backgroundColor: d > 0 ? colors.brand : '#fff' }]}
    >
      <Text style={{ fontSize: 20, color: d > 0 ? '#fff' : colors.text }}>{t}</Text>
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      {b('−', -1, value <= min)}
      <Text style={{ minWidth: 22, textAlign: 'center', fontWeight: '600' }}>{value}</Text>
      {b('+', 1, value >= max)}
    </View>
  );
}

const s = StyleSheet.create({
  screen: { padding: 16, gap: 14 },
  h1: { fontSize: 24, fontWeight: '800', color: colors.brandDark },
  h2: { fontSize: 17, fontWeight: '700', color: colors.text },
  muted: { color: colors.muted, fontSize: 13 },
  btn: {
    minHeight: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  btnText: { fontWeight: '700', fontSize: 15 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    gap: 6,
    borderWidth: 1,
    borderColor: colors.line,
  },
  label: { fontSize: 13, fontWeight: '600', color: colors.text },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 10,
    paddingHorizontal: 12,
    backgroundColor: '#fff',
    fontSize: 15,
  },
  error: { color: colors.danger, fontSize: 13 },
  step: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.line,
  },
});
