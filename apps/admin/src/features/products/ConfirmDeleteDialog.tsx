import { useState } from 'react';
import type { Product } from '@ktr/shared';
import { Dialog, KButton } from './ui';

/** Confirmation obligatoire avant suppression d'un produit. */
export function ConfirmDeleteDialog({
  product,
  onConfirm,
  onClose,
}: {
  product: Product;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const confirm = async () => {
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Suppression impossible.');
      setBusy(false);
    }
  };
  return (
    <Dialog title="Supprimer ce produit ?" onClose={onClose}>
      <p className="font-body text-body-md text-on-surface">
        Vous allez supprimer <b>« {product.name} »</b> ({product.sku}). Cette action est définitive.
      </p>
      {error && (
        <p
          role="alert"
          className="mt-3 rounded-lg bg-error-container px-3 py-2 font-body text-body-md text-on-error-container"
        >
          {error}
        </p>
      )}
      <div className="mt-5 flex justify-end gap-2">
        <KButton variant="secondary" onClick={onClose} disabled={busy}>
          Annuler
        </KButton>
        <KButton variant="danger" onClick={() => void confirm()} disabled={busy}>
          {busy ? 'Suppression…' : 'Supprimer définitivement'}
        </KButton>
      </div>
    </Dialog>
  );
}
