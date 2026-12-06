import { useState } from 'react';
import { useAddressMutations } from '@ktr/app-core';
import { ABIDJAN_COMMUNES, addressInputSchema } from '@ktr/shared';
import { Button, Card, ErrorText, Field, H2 } from '@/ui';

const empty = { label: '', recipientName: '', phone: '', commune: 'Cocody', quarter: '', street: '' };

export function AddressForm({ onDone, isFirst }: { onDone?: () => void; isFirst?: boolean }) {
  const m = useAddressMutations();
  const [f, setF] = useState(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (k: keyof typeof empty) => (t: string) => setF({ ...f, [k]: t });
  const save = async () => {
    const parsed = addressInputSchema.safeParse({ ...f, details: null, isDefault: !!isFirst });
    if (!parsed.success)
      return setErrors(Object.fromEntries(parsed.error.issues.map((i) => [i.path.join('.'), i.message])));
    setErrors({});
    await m.create.mutateAsync(parsed.data);
    setF(empty);
    onDone?.();
  };
  return (
    <Card>
      <H2>Nouvelle adresse (Abidjan)</H2>
      <Field label="Nom de l’adresse" value={f.label} onChangeText={set('label')} error={errors['label']} />
      <Field
        label="Destinataire"
        value={f.recipientName}
        onChangeText={set('recipientName')}
        error={errors['recipientName']}
      />
      <Field
        label="Téléphone"
        value={f.phone}
        onChangeText={set('phone')}
        keyboardType="phone-pad"
        error={errors['phone']}
      />
      <Field
        label={`Commune (${ABIDJAN_COMMUNES.slice(0, 4).join(', ')}…)`}
        value={f.commune}
        onChangeText={set('commune')}
        error={errors['commune']}
      />
      <Field label="Quartier" value={f.quarter} onChangeText={set('quarter')} error={errors['quarter']} />
      <Field label="Rue / repère" value={f.street} onChangeText={set('street')} error={errors['street']} />
      <ErrorText error={m.create.error} />
      <Button title="Enregistrer" onPress={() => void save()} loading={m.create.isPending} />
    </Card>
  );
}
