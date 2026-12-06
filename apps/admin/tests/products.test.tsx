import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderRoute } from './renderRoute';

const png = (name: string) => new File(['x'], name, { type: 'image/png' });
const webp = (name: string) => new File(['x'], name, { type: 'image/webp' });
const jpeg = (name: string) => new File(['x'], name, { type: 'image/jpeg' });
const addImages = (...files: File[]) =>
  fireEvent.change(screen.getByLabelText('Ajouter des images'), { target: { files } });

/** Connexion admin (mocks) puis ouverture de l'écran Produits. */
async function openProducts() {
  const ctx = renderRoute('/login');
  fireEvent.change(await screen.findByLabelText('E-mail professionnel'), {
    target: { value: 'admin@ktr-agro.test' },
  });
  fireEvent.change(screen.getByLabelText('Mot de passe'), { target: { value: 'admin1234' } });
  fireEvent.click(screen.getByRole('button', { name: 'Se connecter' }));
  await screen.findByRole('heading', { level: 1, name: 'Tableau de bord' }, { timeout: 4000 });
  await ctx.router.navigate('/produits');
  await screen.findByRole('heading', { level: 1, name: 'Gestion des produits' });
  await screen.findAllByRole('button', { name: /^Modifier / }, { timeout: 4000 });
  return ctx;
}

const fill = (label: string | RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

async function fillValidProduct(sku: string, name: string, price: string) {
  const dialog = await screen.findByRole('dialog');
  const category = within(dialog).getByLabelText('Catégorie') as HTMLSelectElement;
  await waitFor(() => expect(category.options.length).toBeGreaterThan(1));
  fill('Référence', sku);
  fill('Nom du produit', name);
  fireEvent.change(category, { target: { value: category.options[1]!.value } });
  fill('Prix (FCFA)', price);
  fill('Stock', '12');
  return dialog;
}

describe('écran Produits du back-office (mocks)', () => {
  it('affiche le tableau (référence, produit, catégorie, prix, stock, statut, actions)', async () => {
    await openProducts();
    for (const h of ['Référence', 'Produit', 'Catégorie', 'Prix (FCFA)', 'Stock', 'Statut', 'Actions'])
      expect(screen.getByRole('columnheader', { name: h })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Catalogue produits \(\d+\)/ })).toBeInTheDocument();
    expect(document.title).toBe('Produits · Back-office KTR AGRO');
  });

  it('création : validation, plusieurs images (aperçus, principale, ordre, retrait) puis ajout au catalogue', async () => {
    await openProducts();
    fireEvent.click(screen.getByRole('button', { name: /Ajouter un produit/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Ajouter un produit' });

    // Formulaire vide : erreurs Zod en français, rien n'est enregistré.
    fireEvent.click(within(dialog).getByRole('button', { name: 'Créer le produit' }));
    expect(
      await within(dialog).findByText('La référence doit contenir au moins 2 caractères.'),
    ).toBeInTheDocument();
    expect(within(dialog).getByText('Choisissez une catégorie.')).toBeInTheDocument();
    expect(within(dialog).getByText('Indiquez un prix en FCFA.')).toBeInTheDocument();

    await fillValidProduct('KTR-TEST-1', 'Produit de test', '4500');

    // Plusieurs images d'un coup + un fichier refusé (format).
    addImages(
      png('a.png'),
      webp('b.webp'),
      jpeg('c.jpg'),
      new File(['x'], 'doc.pdf', { type: 'application/pdf' }),
    );
    expect(await within(dialog).findAllByTestId('image-item')).toHaveLength(3);
    expect(within(dialog).getByText(/doc\.pdf.*format non accepté/)).toBeInTheDocument();
    expect(within(dialog).getAllByText('Principale').length).toBeGreaterThan(0);
    expect(
      within(dialog)
        .getAllByRole('img')
        .map((i) => i.getAttribute('alt')),
    ).toEqual(['a.png', 'b.webp', 'c.jpg']);

    // Image 3 → principale ; puis retrait de l'image 2.
    fireEvent.click(within(dialog).getByRole('button', { name: 'Définir l’image 3 comme principale' }));
    expect(
      within(dialog)
        .getAllByRole('img')
        .map((i) => i.getAttribute('alt')),
    ).toEqual(['c.jpg', 'a.png', 'b.webp']);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Retirer l’image 2' }));
    expect(within(dialog).getAllByTestId('image-item')).toHaveLength(2);

    fireEvent.click(within(dialog).getByRole('button', { name: 'Créer le produit' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(await screen.findByText('Produit « Produit de test » créé.')).toBeInTheDocument();

    // Le produit apparaît dans la liste avec son image principale (c.jpg) en miniature.
    const row = (await screen.findByText('KTR-TEST-1')).closest('tr')!;
    expect(within(row).getByText('Produit de test')).toBeInTheDocument();
    expect(within(row).getByText(/4 500 FCFA/)).toBeInTheDocument();
    const thumb = within(row).getByRole('img');
    expect(thumb.getAttribute('src')).toMatch(/^data:/);
  });

  it('refuse les images au-delà de la limite provisoire (8)', async () => {
    await openProducts();
    fireEvent.click(screen.getByRole('button', { name: /Ajouter un produit/ }));
    const dialog = await screen.findByRole('dialog');
    addImages(...Array.from({ length: 10 }, (_, i) => png(`p${i}.png`)));
    expect(await within(dialog).findAllByTestId('image-item')).toHaveLength(8);
    expect(within(dialog).getAllByText(/maximum 8 images/).length).toBeGreaterThan(0);
  });

  it('modification : champs préremplis, changement du nom/prix et ajout d’une image', async () => {
    await openProducts();
    const firstEdit = (await screen.findAllByRole('button', { name: /^Modifier / }))[0]!;
    const productName = firstEdit.getAttribute('aria-label')!.replace('Modifier ', '');
    fireEvent.click(firstEdit);
    const dialog = await screen.findByRole('dialog', { name: `Modifier « ${productName} »` });
    expect(within(dialog).getByLabelText('Nom du produit')).toHaveValue(productName);

    fill('Nom du produit', 'Nom modifié');
    fill('Prix (FCFA)', '9900');
    addImages(png('nouvelle.png'), webp('deux.webp'));
    expect(await within(dialog).findAllByTestId('image-item')).toHaveLength(2);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Enregistrer les modifications' }));

    expect(await screen.findByText('Produit « Nom modifié » mis à jour.')).toBeInTheDocument();
    const row = (await screen.findByText('Nom modifié')).closest('tr')!;
    expect(within(row).getByText(/9 900 FCFA/)).toBeInTheDocument();
    expect(within(row).getByRole('img').getAttribute('src')).toMatch(/^data:/);
  });

  it('suppression : demande de confirmation, annulation possible, puis suppression', async () => {
    await openProducts();
    const del = (await screen.findAllByRole('button', { name: /^Supprimer / }))[0]!;
    const name = del.getAttribute('aria-label')!.replace('Supprimer ', '');
    const countBefore = Number(
      /\((\d+)\)/.exec(screen.getByRole('heading', { name: /Catalogue produits/ }).textContent!)![1],
    );

    fireEvent.click(del);
    let dialog = await screen.findByRole('dialog', { name: 'Supprimer ce produit ?' });
    expect(within(dialog).getByText(new RegExp(name))).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Annuler' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText(name)).toBeInTheDocument();

    fireEvent.click(del);
    dialog = await screen.findByRole('dialog', { name: 'Supprimer ce produit ?' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Supprimer définitivement' }));
    expect(await screen.findByText(`Produit « ${name} » supprimé.`)).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: /Catalogue produits/ })).toHaveTextContent(
        `(${countBefore - 1})`,
      ),
    );
  });

  it('recherche sans résultat : état vide avec réinitialisation', async () => {
    await openProducts();
    fireEvent.change(screen.getByLabelText('Rechercher un produit'), {
      target: { value: 'zzzz-introuvable' },
    });
    expect(await screen.findByText('Aucun produit ne correspond à votre recherche.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Réinitialiser les filtres' }));
    expect((await screen.findAllByRole('button', { name: /^Modifier / })).length).toBeGreaterThan(0);
  });
});
