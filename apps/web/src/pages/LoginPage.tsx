import { Link, useNavigate, useSearchParams } from 'react-router';
import { useState } from 'react';
import { useApi, useAuth } from '@ktr/app-core';
import { ApiError, loginRequestSchema } from '@ktr/shared';
import { Button, Card, Field, Input, PageTitle } from '@/components/ui';
import { appConfig } from '@/lib/config';
import { useDocumentTitle } from '@/lib/useDocumentTitle';

export default function LoginPage() {
  useDocumentTitle('Connexion');
  const { login, loginWithOtp } = useAuth();
  const api = useApi();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') ?? '/compte';
  const [mode, setMode] = useState<'password' | 'otp'>('password');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [otpInfo, setOtpInfo] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<unknown>, thenRedirect = true) => {
    setBusy(true);
    setFormError(null);
    try {
      await fn();
      if (thenRedirect) void navigate(redirect.startsWith('/') ? redirect : '/compte', { replace: true });
    } catch (e) {
      setFormError(e instanceof ApiError ? e.message : 'Connexion impossible.');
    } finally {
      setBusy(false);
    }
  };

  const submitPassword = () => {
    const parsed = loginRequestSchema.safeParse({ identifier, password });
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((i) => [i.path.join('.'), i.message])));
      return;
    }
    setErrors({});
    void run(() => login(parsed.data));
  };

  const tab = (m: 'password' | 'otp', label: string) => (
    <button
      role="tab"
      aria-selected={mode === m}
      onClick={() => setMode(m)}
      className={`rounded-full px-3 py-1.5 font-medium ${mode === m ? 'bg-brand-600 text-white' : 'ring-1 ring-black/10'}`}
    >
      {label}
    </button>
  );

  return (
    <div className="mx-auto max-w-md">
      <PageTitle title="Connexion" subtitle="Accédez à votre compte KTR AGRO" />
      <Card className="space-y-4">
        <div className="flex gap-2 text-sm" role="tablist">
          {tab('password', 'Mot de passe')}
          {tab('otp', 'Code SMS')}
        </div>
        <Field label="Téléphone ou e-mail" error={errors['identifier']}>
          <Input value={identifier} onChange={(e) => setIdentifier(e.target.value)} autoComplete="username" />
        </Field>
        {mode === 'password' ? (
          <>
            <Field label="Mot de passe" error={errors['password']}>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                onKeyDown={(e) => e.key === 'Enter' && submitPassword()}
              />
            </Field>
            <Button className="w-full" disabled={busy} onClick={submitPassword}>
              Se connecter
            </Button>
          </>
        ) : otpInfo === null ? (
          <Button
            className="w-full"
            disabled={busy || identifier.length < 3}
            onClick={() => void run(async () => setOtpInfo(await api.auth.requestOtp(identifier)), false)}
          >
            Recevoir un code
          </Button>
        ) : (
          <>
            <p className="text-sm text-neutral-600">{otpInfo}</p>
            <Field label="Code à 6 chiffres">
              <Input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                inputMode="numeric"
                maxLength={6}
              />
            </Field>
            <Button
              className="w-full"
              disabled={busy || code.length !== 6}
              onClick={() => void run(() => loginWithOtp(identifier, code))}
            >
              Valider le code
            </Button>
          </>
        )}
        {formError && (
          <p role="alert" className="text-sm text-red-700">
            {formError}
          </p>
        )}
        <p className="text-xs text-neutral-500">
          Mot de passe ou code SMS : arbitrage en attente (voir docs/points-a-valider.md).
        </p>
        {appConfig.useMocks && (
          <p className="rounded-lg bg-amber-50 p-2 text-xs text-amber-900">
            Démo : <b>awa@example.ci</b> / <b>demo1234</b> — ou code SMS <b>123456</b>.
          </p>
        )}
        <p className="text-sm">
          Pas encore de compte ?{' '}
          <Link
            className="font-semibold text-brand-700 underline"
            to={`/inscription?redirect=${encodeURIComponent(redirect)}`}
          >
            Créer un compte
          </Link>
        </p>
      </Card>
    </div>
  );
}
