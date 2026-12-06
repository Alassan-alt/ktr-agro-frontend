import { useState } from 'react';
import { useAddressMutations, useAddresses } from '@ktr/app-core';
import { ABIDJAN_COMMUNES, addressInputSchema } from '@ktr/shared';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Field,
  Input,
  PageTitle,
  Select,
  Spinner,
} from '@/components/ui';
import { useDocumentTitle } from '@/lib/useDocumentTitle';

const empty = {
  label: '',
  recipientName: '',
  phone: '',
  commune: 'Cocody',
  quarter: '',
  street: '',
  details: '',
};

export default function AddressesPage() {
  useDocumentTitle('Mes adresses');
  const { data, isLoading, error } = useAddresses();
  const m = useAddressMutations();
  const [form, setForm] = useState(empty);
  const [open, setOpen] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  if (isLoading) return <Spinner />;
  if (error) return <ErrorState error={error} />;

  const save = async () => {
    const parsed = addressInputSchema.safeParse({ ...form, details: form.details || null });
    if (!parsed.success)
      return setErrors(Object.fromEntries(parsed.error.issues.map((i) => [i.path.join('.'), i.message])));
    setErrors({});
    await m.create.mutateAsync(parsed.data);
    setForm(empty);
    setOpen(false);
  };
  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [k]: e.target.value });

  return (
    <>
      <PageTitle
        title="Mes adresses"
        actions={<Button onClick={() => setOpen(!open)}>{open ? 'Fermer' : '+ Ajouter'}</Button>}
      />
      {open && (
        <Card className="mb-4 grid gap-3 sm:grid-cols-2">
          <Field label="Nom" error={errors['label']}>
            <Input value={form.label} onChange={set('label')} />
          </Field>
          <Field label="Destinataire" error={errors['recipientName']}>
            <Input value={form.recipientName} onChange={set('recipientName')} />
          </Field>
          <Field label="Téléphone" error={errors['phone']}>
            <Input value={form.phone} onChange={set('phone')} inputMode="tel" />
          </Field>
          <Field label="Commune" error={errors['commune']}>
            <Select value={form.commune} onChange={set('commune')}>
              {ABIDJAN_COMMUNES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
          </Field>
          <Field label="Quartier" error={errors['quarter']}>
            <Input value={form.quarter} onChange={set('quarter')} />
          </Field>
          <Field label="Rue / repère" error={errors['street']}>
            <Input value={form.street} onChange={set('street')} />
          </Field>
          <div className="sm:col-span-2">
            <Button onClick={() => void save()} disabled={m.create.isPending}>
              Enregistrer
            </Button>
          </div>
        </Card>
      )}
      {data && data.items.length > 0 ? (
        <ul className="space-y-3">
          {data.items.map((a) => (
            <li
              key={a.id}
              className="flex flex-wrap items-start justify-between gap-3 rounded-xl bg-white p-4 shadow-sm ring-1 ring-black/5"
            >
              <div className="text-sm">
                <p className="font-semibold">
                  {a.label} {a.isDefault && <Badge color="green">Par défaut</Badge>}
                </p>
                <p>
                  {a.recipientName} · {a.phone}
                </p>
                <p className="text-neutral-600">
                  {a.street}, {a.quarter}, {a.commune}
                </p>
                {a.details && <p className="text-neutral-500">{a.details}</p>}
              </div>
              <div className="flex gap-2">
                {!a.isDefault && (
                  <Button
                    variant="secondary"
                    onClick={() => m.update.mutate({ id: a.id, body: { isDefault: true } })}
                  >
                    Par défaut
                  </Button>
                )}
                <Button variant="danger" onClick={() => m.remove.mutate(a.id)}>
                  Supprimer
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="Aucune adresse" message="Ajoutez une adresse de livraison à Abidjan." />
      )}
    </>
  );
}
