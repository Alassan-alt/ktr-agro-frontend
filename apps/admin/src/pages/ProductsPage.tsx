import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useApi, useCategories } from '@ktr/app-core';
import { formatXof, productUpsertSchema, type Product } from '@ktr/shared';
import {
  Badge,
  Button,
  Card,
  DataTable,
  ErrorBox,
  Field,
  Input,
  PageHeader,
  Select,
  Spinner,
} from '@/components/ui';
import { SectionGuard } from '@/components/Shell';
import { useDocumentTitle } from '@/lib/useDocumentTitle';

export default function ProductsPage() {
  useDocumentTitle('Produits');
  return (
    <SectionGuard section="products">
      <Products />
    </SectionGuard>
  );
}

function Products() {
  const api = useApi();
  const qc = useQueryClient();
  const categories = useCategories();
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ sku: '', name: '', categoryId: '', price: '', stockQuantity: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const list = useQuery({
    queryKey: ['admin', 'products', page, q],
    queryFn: () => api.admin.products({ page, pageSize: 10, q }),
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin', 'products'] });
  const create = useMutation({
    mutationFn: (b: Parameters<typeof api.admin.createProduct>[0]) => api.admin.createProduct(b),
    onSuccess: refresh,
  });
  const remove = useMutation({ mutationFn: (id: string) => api.admin.deleteProduct(id), onSuccess: refresh });
  const toggle = useMutation({
    mutationFn: (p: Product) => api.admin.updateProduct(p.id, { active: !p.active }),
    onSuccess: refresh,
  });

  const submit = async () => {
    const parsed = productUpsertSchema.safeParse({
      sku: form.sku,
      name: form.name,
      categoryId: form.categoryId,
      price: Number(form.price),
      stockQuantity: form.stockQuantity ? Number(form.stockQuantity) : undefined,
    });
    if (!parsed.success)
      return setErrors(Object.fromEntries(parsed.error.issues.map((i) => [i.path.join('.'), i.message])));
    setErrors({});
    await create.mutateAsync(parsed.data);
    setForm({ sku: '', name: '', categoryId: '', price: '', stockQuantity: '' });
    setOpen(false);
  };

  return (
    <>
      <PageHeader
        title="Produits"
        subtitle="Catalogue, prix, variantes et visibilité (édition complète : à construire)"
        actions={<Button onClick={() => setOpen(!open)}>{open ? 'Fermer' : '+ Nouveau produit'}</Button>}
      />
      {open && (
        <Card className="mb-4 grid gap-3 sm:grid-cols-5">
          <Field label="SKU" error={errors['sku']}>
            <Input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} />
          </Field>
          <Field label="Nom" error={errors['name']}>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="Catégorie" error={errors['categoryId']}>
            <Select
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
            >
              <option value="">—</option>
              {categories.data?.items.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Prix (XOF)" error={errors['price']}>
            <Input
              type="number"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
            />
          </Field>
          <Field label="Stock initial">
            <Input
              type="number"
              value={form.stockQuantity}
              onChange={(e) => setForm({ ...form, stockQuantity: e.target.value })}
            />
          </Field>
          <div className="sm:col-span-5">
            <Button onClick={() => void submit()} disabled={create.isPending}>
              Créer
            </Button>
            {create.error && <ErrorBox error={create.error} />}
          </div>
        </Card>
      )}
      <div className="mb-3 max-w-xs">
        <Input
          type="search"
          placeholder="Rechercher (nom, SKU)"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
        />
      </div>
      {list.isLoading ? (
        <Spinner />
      ) : list.error ? (
        <ErrorBox error={list.error} />
      ) : (
        <DataTable
          rows={list.data?.items ?? []}
          pagination={list.data?.pagination}
          onPage={setPage}
          columns={[
            { header: 'SKU', cell: (p) => p.sku },
            { header: 'Nom', cell: (p) => <b>{p.name}</b> },
            { header: 'Catégorie', cell: (p) => p.categoryName },
            { header: 'Prix', cell: (p) => formatXof(p.price), className: 'tabular-nums' },
            { header: 'Stock', cell: (p) => p.stockQuantity ?? '—' },
            {
              header: 'Statut',
              cell: (p) => (p.active ? <Badge color="green">Actif</Badge> : <Badge>Inactif</Badge>),
            },
            {
              header: 'Actions',
              cell: (p) => (
                <span className="flex gap-2">
                  <Button variant="secondary" onClick={() => toggle.mutate(p)}>
                    {p.active ? 'Désactiver' : 'Activer'}
                  </Button>
                  <Button
                    variant="danger"
                    onClick={() => {
                      if (confirm(`Supprimer « ${p.name} » ?`)) remove.mutate(p.id);
                    }}
                  >
                    Supprimer
                  </Button>
                </span>
              ),
            },
          ]}
        />
      )}
    </>
  );
}
