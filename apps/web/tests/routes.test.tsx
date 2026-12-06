import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderRoute } from './renderRoute';

describe('routes du site (smoke)', () => {
  it('accueil : héros, catalogue chargé depuis les mocks, titre par défaut', async () => {
    renderRoute('/');
    expect(
      await screen.findByRole('heading', { level: 1, name: /Vos courses du mois, en un kit/ }),
    ).toBeInTheDocument();
    for (const link of screen.getAllByRole('link', { name: /Composer mon kit/ })) {
      expect(link).toHaveAttribute('href', '/constructeur-de-kit');
    }
    expect(await screen.findByRole('heading', { name: 'Catégories' })).toBeInTheDocument();
    expect(document.title).toBe('KTR AGRO — Produits et kits du quotidien');
  });

  it('catalogue : titre, onglets Produits/Kits et au moins un produit', async () => {
    renderRoute('/catalogue');
    expect(await screen.findByRole('heading', { level: 1, name: 'Catalogue' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Produits' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Kits' })).toBeInTheDocument();
    await waitFor(
      () => expect(document.querySelectorAll('a[href^="/produits/"]').length).toBeGreaterThan(0),
      {
        timeout: 4000,
      },
    );
    expect(document.title).toBe('Catalogue · KTR AGRO');
  });

  it('constructeur de kit : règle riz + huile affichée', async () => {
    renderRoute('/constructeur-de-kit');
    expect(await screen.findByRole('heading', { level: 1, name: 'Composer mon kit' })).toBeInTheDocument();
    expect((await screen.findAllByText('obligatoire')).length).toBe(2);
    expect(document.title).toBe('Composer mon kit · KTR AGRO');
  });

  it('page légale : slug connu → contenu, slug inconnu → 404', async () => {
    const ok = renderRoute('/legal/cgv');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Conditions générales de vente' }),
    ).toBeInTheDocument();
    ok.unmount();
    renderRoute('/legal/inexistant');
    expect(await screen.findByRole('heading', { level: 1, name: 'Page introuvable' })).toBeInTheDocument();
  });

  it('URL inconnue : page 404', async () => {
    renderRoute('/cette/page/nexiste/pas');
    expect(await screen.findByRole('heading', { level: 1, name: 'Page introuvable' })).toBeInTheDocument();
  });

  it('/compte sans session : redirection vers /connexion?redirect=…', async () => {
    const { router } = renderRoute('/compte/commandes');
    await waitFor(() => expect(router.state.location.pathname).toBe('/connexion'));
    expect(router.state.location.search).toBe('?redirect=%2Fcompte%2Fcommandes');
    expect(await screen.findByRole('heading', { level: 1, name: 'Connexion' })).toBeInTheDocument();
  });
});
