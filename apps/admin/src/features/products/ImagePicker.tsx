import { useEffect, useRef, useState, type DragEvent } from 'react';
import { PROVISIONAL_IMAGE_LIMITS } from '@/api/products';
import { KButton } from './ui';
import type { ImageDraft } from './schema';

const { acceptedMimeTypes, maxCount, maxBytes } = PROVISIONAL_IMAGE_LIMITS;

let seq = 0;
const nextId = () => `img-${Date.now()}-${++seq}`;
const mb = (bytes: number) =>
  `${(bytes / (1024 * 1024)).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Mo`;

const makePreview = (file: File) => {
  try {
    return URL.createObjectURL(file);
  } catch {
    return '';
  }
};

/** Brouillon d'image à partir d'une image déjà enregistrée. */
export const draftFromExisting = (img: { url: string; alt: string }, index: number): ImageDraft => ({
  id: `existing-${index}-${img.url.slice(-16)}`,
  source: { kind: 'existing', url: img.url, alt: img.alt },
  previewUrl: img.url,
  name: img.alt || `Image ${index + 1}`,
});

/**
 * Sélection de plusieurs images : parcourir ou glisser-déposer, aperçus, retrait,
 * choix de l'image principale (la première) et réordonnancement.
 * Seuls des contrôles de base sont faits ici (type MIME ; nombre et poids = limites PROVISOIRES à valider).
 */
export function ImagePicker({
  value,
  onChange,
  disabled,
}: {
  value: ImageDraft[];
  onChange: (next: ImageDraft[]) => void;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [notices, setNotices] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const created = useRef(new Set<string>());

  // Libère les URL d'aperçu créées par ce composant quand il disparaît.
  useEffect(() => {
    const urls = created.current;
    return () => urls.forEach((u) => u && URL.revokeObjectURL?.(u));
  }, []);

  const addFiles = (files: File[]) => {
    const problems: string[] = [];
    const accepted: ImageDraft[] = [];
    for (const file of files) {
      if (!acceptedMimeTypes.includes(file.type)) {
        problems.push(`« ${file.name} » : format non accepté (JPEG, PNG ou WebP).`);
        continue;
      }
      if (file.size > maxBytes) {
        problems.push(`« ${file.name} » : plus de ${mb(maxBytes)} (limite provisoire).`);
        continue;
      }
      if (value.length + accepted.length >= maxCount) {
        problems.push(`« ${file.name} » ignorée : maximum ${maxCount} images (limite provisoire).`);
        continue;
      }
      const previewUrl = makePreview(file);
      created.current.add(previewUrl);
      accepted.push({ id: nextId(), source: { kind: 'new', file, alt: '' }, previewUrl, name: file.name });
    }
    setNotices(problems);
    if (accepted.length) onChange([...value, ...accepted]);
  };

  const move = (from: number, to: number) => {
    if (to < 0 || to >= value.length) return;
    const next = [...value];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item!);
    onChange(next);
  };

  const remove = (index: number) => {
    const target = value[index];
    if (target && created.current.has(target.previewUrl)) {
      URL.revokeObjectURL?.(target.previewUrl);
      created.current.delete(target.previewUrl);
    }
    onChange(value.filter((_, i) => i !== index));
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (!disabled) addFiles(Array.from(e.dataTransfer.files));
  };

  return (
    <div className="flex flex-col gap-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        data-testid="image-dropzone"
        className={`flex flex-col items-center gap-2 rounded-xl border-2 border-dashed px-4 py-6 text-center ${dragging ? 'border-primary bg-surface-container-low' : 'border-outline-variant'}`}
      >
        <p className="font-body text-body-md text-on-surface">Glissez-déposez des images ici, ou</p>
        <KButton variant="secondary" disabled={disabled} onClick={() => inputRef.current?.click()}>
          Parcourir les fichiers
        </KButton>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={acceptedMimeTypes.join(',')}
          aria-label="Ajouter des images"
          className="sr-only"
          disabled={disabled}
          onChange={(e) => {
            addFiles(Array.from(e.target.files ?? []));
            e.target.value = '';
          }}
        />
        <p className="font-body text-label-md text-on-surface-variant">
          JPEG, PNG ou WebP · {maxCount} images max · {mb(maxBytes)} max par image{' '}
          <span className="text-accent">(limites provisoires, à valider avec le backend)</span>
        </p>
      </div>

      {notices.length > 0 && (
        <ul role="alert" className="list-disc pl-5 font-body text-label-md text-error">
          {notices.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      )}

      {value.length > 0 && (
        <ul aria-label="Images du produit" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {value.map((img, i) => (
            <li
              key={img.id}
              data-testid="image-item"
              className="flex flex-col gap-2 rounded-lg border border-outline-variant p-2"
            >
              <div className="relative aspect-square overflow-hidden rounded-lg bg-surface-container-high">
                {img.previewUrl ? (
                  <img src={img.previewUrl} alt={img.name} className="h-full w-full object-cover" />
                ) : (
                  <span className="flex h-full items-center justify-center px-1 text-center font-body text-label-md text-on-surface-variant">
                    {img.name}
                  </span>
                )}
                {i === 0 && (
                  <span className="absolute left-1 top-1 rounded-full bg-primary px-2 py-0.5 font-label text-label-md text-on-primary">
                    Principale
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-label text-label-md">
                {i !== 0 && (
                  <KButton
                    variant="link"
                    disabled={disabled}
                    onClick={() => move(i, 0)}
                    aria-label={`Définir l’image ${i + 1} comme principale`}
                  >
                    Principale
                  </KButton>
                )}
                <KButton
                  variant="link"
                  disabled={disabled || i === 0}
                  onClick={() => move(i, i - 1)}
                  aria-label={`Déplacer l’image ${i + 1} vers la gauche`}
                >
                  ←
                </KButton>
                <KButton
                  variant="link"
                  disabled={disabled || i === value.length - 1}
                  onClick={() => move(i, i + 1)}
                  aria-label={`Déplacer l’image ${i + 1} vers la droite`}
                >
                  →
                </KButton>
                <KButton
                  variant="link"
                  disabled={disabled}
                  onClick={() => remove(i)}
                  aria-label={`Retirer l’image ${i + 1}`}
                  className="ml-auto text-error!"
                >
                  Retirer
                </KButton>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
