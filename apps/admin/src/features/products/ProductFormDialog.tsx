import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import type { Product } from '@ktr/shared';
import type { ProductCategory, ProductWriteInput } from '@/api/products';
import { ImagePicker, draftFromExisting } from './ImagePicker';
import { productFormSchema, type ProductFormValues } from './schema';
import { Dialog, FormField, KButton, controlClass } from './ui';

const emptyToUndefined = (v: unknown) => (v === '' || v == null ? undefined : Number(v));

const defaultsFor = (product: Product | null): ProductFormValues => ({
  sku: product?.sku ?? '',
  name: product?.name ?? '',
  categoryId: product?.categoryId ?? '',
  price: product?.price as number,
  description: product?.description ?? '',
  stockQuantity: product?.stockQuantity ?? undefined,
  active: product?.active ?? true,
  images: (product?.images ?? []).map(draftFromExisting),
});

/** Formulaire de création (product = null) ou de modification d'un produit : React Hook Form + Zod. */
export function ProductFormDialog({
  product,
  categories,
  categoriesError,
  onSubmit,
  onClose,
}: {
  product: Product | null;
  categories: ProductCategory[];
  categoriesError?: string | undefined;
  onSubmit: (input: ProductWriteInput) => Promise<void>;
  onClose: () => void;
}) {
  const editing = product !== null;
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: defaultsFor(product),
  });

  const submit = handleSubmit(async (values) => {
    const { images, ...fields } = values;
    const input: ProductWriteInput = {
      ...fields,
      images: images.map((d) => ({ ...d.source, alt: d.source.alt || fields.name })),
    };
    try {
      await onSubmit(input);
    } catch (e) {
      setError('root', { message: e instanceof Error ? e.message : 'Enregistrement impossible.' });
    }
  });

  return (
    <Dialog
      title={editing ? `Modifier « ${product.name} »` : 'Ajouter un produit'}
      onClose={onClose}
      size="lg"
    >
      <form onSubmit={(e) => void submit(e)} noValidate className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Référence" htmlFor="pf-sku" error={errors.sku?.message}>
            <input
              id="pf-sku"
              className={`${controlClass(!!errors.sku)} font-ref text-mono-sm`}
              {...register('sku')}
            />
          </FormField>
          <FormField label="Nom du produit" htmlFor="pf-name" error={errors.name?.message}>
            <input id="pf-name" className={controlClass(!!errors.name)} {...register('name')} />
          </FormField>
          <FormField
            label="Catégorie"
            htmlFor="pf-category"
            error={errors.categoryId?.message ?? categoriesError}
          >
            <select
              id="pf-category"
              className={controlClass(!!errors.categoryId)}
              {...register('categoryId')}
            >
              <option value="">Choisir une catégorie</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="Prix (FCFA)" htmlFor="pf-price" error={errors.price?.message}>
            <input
              id="pf-price"
              type="number"
              inputMode="numeric"
              min={0}
              className={`${controlClass(!!errors.price)} tabular-nums`}
              {...register('price', { setValueAs: emptyToUndefined })}
            />
          </FormField>
          <FormField
            label="Stock"
            htmlFor="pf-stock"
            error={errors.stockQuantity?.message}
            hint="Quantité en stock (facultatif)."
          >
            <input
              id="pf-stock"
              type="number"
              inputMode="numeric"
              min={0}
              className={`${controlClass(!!errors.stockQuantity)} tabular-nums`}
              {...register('stockQuantity', { setValueAs: emptyToUndefined })}
            />
          </FormField>
          <div className="flex items-end pb-2">
            <label className="flex items-center gap-2 font-label text-label-lg text-on-surface">
              <input type="checkbox" className="size-4 accent-primary" {...register('active')} />
              Publié (visible dans la boutique)
            </label>
          </div>
        </div>
        <FormField label="Description" htmlFor="pf-description" error={errors.description?.message}>
          <textarea
            id="pf-description"
            rows={3}
            className={controlClass(!!errors.description)}
            {...register('description')}
          />
        </FormField>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 font-label text-label-lg text-on-surface">Images</legend>
          <Controller
            control={control}
            name="images"
            render={({ field }) => (
              <ImagePicker value={field.value} onChange={field.onChange} disabled={isSubmitting} />
            )}
          />
          {errors.images?.message && (
            <p role="alert" className="font-body text-label-md text-error">
              {errors.images.message}
            </p>
          )}
        </fieldset>

        {errors.root?.message && (
          <p
            role="alert"
            className="rounded-lg bg-error-container px-3 py-2 font-body text-body-md text-on-error-container"
          >
            {errors.root.message}
          </p>
        )}

        <div className="flex justify-end gap-2 border-t border-outline-variant pt-4">
          <KButton variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Annuler
          </KButton>
          <KButton type="submit" disabled={isSubmitting}>
            {isSubmitting
              ? 'Enregistrement…'
              : editing
                ? 'Enregistrer les modifications'
                : 'Créer le produit'}
          </KButton>
        </div>
      </form>
    </Dialog>
  );
}
