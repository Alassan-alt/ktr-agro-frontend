import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderRoute } from './renderRoute';

describe('routes du back-office (smoke)', () => {
  it('/login : formulaire de connexion réservé au personnel', async () => {
    renderRoute('/login');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Back-office KTR AGRO' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('E-mail professionnel')).toBeInTheDocument();
    expect(screen.getByLabelText('Mot de passe')).toBeInTheDocument();
  });

  it('page protégée sans session : redirection vers /login', async () => {
    const { router } = renderRoute('/produits');
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
  });

  it('connexion admin (mocks) → tableau de bord avec menu par rôle', async () => {
    const { router } = renderRoute('/login');
    fireEvent.change(await screen.findByLabelText('E-mail professionnel'), {
      target: { value: 'admin@ktr-agro.test' },
    });
    fireEvent.change(screen.getByLabelText('Mot de passe'), { target: { value: 'admin1234' } });
    fireEvent.click(screen.getByRole('button', { name: 'Se connecter' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Tableau de bord' }, { timeout: 4000 }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
    expect(screen.getByRole('navigation', { name: 'Administration' })).toBeInTheDocument();
    expect(document.title).toBe('Tableau de bord · Back-office KTR AGRO');
  });
});
