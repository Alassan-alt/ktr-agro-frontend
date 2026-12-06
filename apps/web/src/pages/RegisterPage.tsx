import { Link, useNavigate, useSearchParams } from 'react-router';
import { useState } from 'react';
import { useAuth } from '@ktr/app-core';
import { ApiError, registerRequestSchema } from '@ktr/shared';
import { Button, Card, Field, Input, PageTitle } from '@/components/ui';
import { useDocumentTitle } from '@/lib/useDocumentTitle';

export default function RegisterPage() {
  useDocumentTitle('Créer un compte');
  const { register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') ?? '/compte';
  const [f, setF] = useState({ name: '', phone: '', email: '', password: '' });
  const [accept, setAccept] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const parsed = registerRequestSchema.safeParse({
      ...f,
      email: f.email || null,
      password: f.password || undefined,
      acceptTerms: accept,
    });
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((i) => [i.path.join('.'), i.message])));
      return;
    }
    setErrors({});
    setBusy(true);
    setFormError(null);
    try {
      await register(parsed.data);
      void navigate(redirect.startsWith('/') ? redirect : '/compte', { replace: true });
    } catch (e) {
      if (e instanceof ApiError) {
        setErrors(e.fieldErrors());
        setFormError(e.message);
      } else setFormError('Inscription impossible.');
    } finally {
      setBusy(false);
    }
  };

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setF({ ...f, [k]: e.target.value });

  return (
    <div className="mx-auto max-w-md">
      <PageTitle title="Créer un compte" />
      <Card className="space-y-4">
        <Field label="Nom complet" error={errors['name']}>
          <Input value={f.name} onChange={set('name')} autoComplete="name" />
        </Field>
        <Field label="Téléphone" error={errors['phone']}>
          <Input
            value={f.phone}
            onChange={set('phone')}
            inputMode="tel"
            placeholder="+225 07 00 00 00 00"
            autoComplete="tel"
          />
        </Field>
        <Field label="E-mail (facultatif)" error={errors['email']}>
          <Input type="email" value={f.email} onChange={set('email')} autoComplete="email" />
        </Field>
        <Field label="Mot de passe" error={errors['password']} hint="8 caractères minimum">
          <Input type="password" value={f.password} onChange={set('password')} autoComplete="new-password" />
        </Field>
        <label className="flex gap-2 text-sm">
          <input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} />
          <span>
            J’accepte les{' '}
            <Link className="underline" to="/legal/cgu">
              CGU
            </Link>{' '}
            et la{' '}
            <Link className="underline" to="/legal/confidentialite">
              politique de confidentialité
            </Link>
            .
          </span>
        </label>
        {errors['acceptTerms'] && (
          <p role="alert" className="text-xs text-red-700">
            {errors['acceptTerms']}
          </p>
        )}
        {formError && (
          <p role="alert" className="text-sm text-red-700">
            {formError}
          </p>
        )}
        <Button className="w-full" disabled={busy} onClick={() => void submit()}>
          Créer mon compte
        </Button>
        <p className="text-sm">
          Déjà inscrit ?{' '}
          <Link className="font-semibold text-brand-700 underline" to="/connexion">
            Se connecter
          </Link>
        </p>
      </Card>
    </div>
  );
}
