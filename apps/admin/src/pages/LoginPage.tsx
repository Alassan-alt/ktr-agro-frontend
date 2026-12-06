import { useNavigate } from 'react-router';
import { useState } from 'react';
import { useAuth } from '@ktr/app-core';
import { ApiError, ROLE_LABELS, STAFF_ROLES } from '@ktr/shared';
import { Button, Card, Field, Input } from '@/components/ui';
import { appConfig } from '@/lib/config';
import { useDocumentTitle } from '@/lib/useDocumentTitle';

const DEMO_EMAILS: Record<string, string> = {
  SUPER_ADMIN: 'admin@ktr-agro.test',
  CATALOG_MANAGER: 'catalogue@ktr-agro.test',
  STOCK_MANAGER: 'stock@ktr-agro.test',
  ORDER_MANAGER: 'commandes@ktr-agro.test',
  FINANCE_MANAGER: 'finance@ktr-agro.test',
  DELIVERY_AGENT: 'livreur@ktr-agro.test',
  CUSTOMER_SERVICE: 'support@ktr-agro.test',
};

export default function LoginPage() {
  useDocumentTitle('Connexion');
  const { login } = useAuth();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await login({ identifier, password });
      void navigate('/', { replace: true });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Connexion impossible.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto mt-16 max-w-md px-4">
      <h1 className="mb-1 text-2xl font-bold">Back-office KTR AGRO</h1>
      <p className="mb-4 text-sm text-slate-600">Réservé au personnel autorisé.</p>
      <Card className="space-y-4">
        <Field label="E-mail professionnel">
          <Input value={identifier} onChange={(e) => setIdentifier(e.target.value)} autoComplete="username" />
        </Field>
        <Field label="Mot de passe">
          <Input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            onKeyDown={(e) => e.key === 'Enter' && void submit()}
          />
        </Field>
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        <Button className="w-full" disabled={busy} onClick={() => void submit()}>
          Se connecter
        </Button>
      </Card>
      {appConfig.useMocks && (
        <Card className="mt-4 text-xs">
          <p className="mb-2 font-semibold">
            Démo — mot de passe <b>admin1234</b> :
          </p>
          <ul className="space-y-1">
            {STAFF_ROLES.map((r) => (
              <li key={r}>
                <button
                  className="underline"
                  onClick={() => {
                    setIdentifier(DEMO_EMAILS[r] ?? '');
                    setPassword('admin1234');
                  }}
                >
                  {ROLE_LABELS[r]}
                </button>{' '}
                — {DEMO_EMAILS[r]}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
