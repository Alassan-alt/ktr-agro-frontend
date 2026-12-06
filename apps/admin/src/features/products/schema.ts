import { z } from 'zod';
import { productUpsertSchema } from '@ktr/shared';
import { PROVISIONAL_IMAGE_LIMITS, type ProductImageInput } from '@/api/products';

/** Image du formulaire : la source (existante ou nouveau fichier) + de quoi l'afficher. */
export interface ImageDraft {
  id: string;
  source: ProductImageInput;
  previewUrl: string;
  name: string;
}

/**
 * Schéma du formulaire = schéma partagé `productUpsertSchema` (mêmes champs, mêmes règles de base)
 * avec des messages en français, un champ `active` toujours présent et la liste d'images.
 * Aucune règle métier supplémentaire n'est ajoutée ici.
 */
export const productFormSchema = productUpsertSchema.extend({
  sku: z.string().trim().min(2, 'La référence doit contenir au moins 2 caractères.'),
  name: z.string().trim().min(2, 'Le nom doit contenir au moins 2 caractères.'),
  categoryId: z.string().min(1, 'Choisissez une catégorie.'),
  price: z
    .number({ error: 'Indiquez un prix en FCFA.' })
    .int('Le prix doit être un nombre entier de FCFA.')
    .nonnegative('Le prix ne peut pas être négatif.'),
  description: z.string().optional(),
  stockQuantity: z
    .number({ error: 'Indiquez un nombre entier.' })
    .int('Le stock doit être un nombre entier.')
    .nonnegative('Le stock ne peut pas être négatif.')
    .optional(),
  active: z.boolean(),
  images: z
    .array(z.custom<ImageDraft>((v) => typeof v === 'object' && v !== null))
    .max(
      PROVISIONAL_IMAGE_LIMITS.maxCount,
      `Maximum ${PROVISIONAL_IMAGE_LIMITS.maxCount} images (limite provisoire).`,
    ),
});

export type ProductFormValues = z.infer<typeof productFormSchema>;
