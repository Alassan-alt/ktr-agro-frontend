import { useState } from 'react';
import { useAuth, useNotificationPreferences } from '@ktr/app-core';
import { ApiError, ROLE_LABELS, type NotificationPreferences } from '@ktr/shared';
import { Button, Card, Field, Input, PageTitle, Spinner } from '@/components/ui';
import { useDocumentTitle } from '@/lib/useDocumentTitle';

export default function AccountPage() {
  useDocumentTitle('Mon profil');
  const { user, updateProfile } = useAuth();
  const prefs = useNotificationPreferences();
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [msg, setMsg] = useState<string | null>(null);
  if (!user) return <Spinner />;

  const save = async () => {
    try {
      await updateProfile({ name, email: email || null });
      setMsg('Profil enregistré.');
    } catch (e) {
      setMsg(e instanceof ApiError ? e.message : 'Enregistrement impossible.');
    }
  };

  return (
    <>
      <PageTitle title="Mon profil" subtitle={ROLE_LABELS[user.role]} />
      <div className="space-y-6">
        <Card className="space-y-4">
          <Field label="Nom">
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field
            label="Téléphone"
            hint="Le changement de numéro nécessitera une vérification (OTP) — à valider."
          >
            <Input value={user.phone ?? ''} disabled readOnly />
          </Field>
          <Field label="E-mail">
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Button onClick={() => void save()}>Enregistrer</Button>
          {msg && (
            <p role="status" className="text-sm text-neutral-700">
              {msg}
            </p>
          )}
        </Card>
        <Card>
          <h2 className="mb-3 text-lg font-semibold">Préférences de notification</h2>
          {prefs.query.data ? (
            <PrefsForm value={prefs.query.data} onChange={(b) => prefs.update.mutate(b)} />
          ) : (
            <Spinner />
          )}
        </Card>
      </div>
    </>
  );
}

function PrefsForm({
  value,
  onChange,
}: {
  value: NotificationPreferences;
  onChange: (b: Partial<NotificationPreferences>) => void;
}) {
  return (
    <div className="space-y-2 text-sm">
      {(['sms', 'email', 'push'] as const).map((k) => (
        <label key={k} className="flex items-center gap-3">
          <input type="checkbox" checked={value[k]} onChange={(e) => onChange({ [k]: e.target.checked })} />
          {k === 'sms' ? 'SMS' : k === 'email' ? 'E-mail' : 'Notifications push (application mobile)'}
        </label>
      ))}
      <p className="text-xs text-neutral-500">
        Les canaux réellement disponibles sont à valider avec KTR AGRO.
      </p>
    </div>
  );
}
