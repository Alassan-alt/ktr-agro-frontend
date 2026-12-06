import { createMemoryRouter, type RouteObject } from 'react-router';
import RootLayout from '@/layouts/RootLayout';
import DashboardPage from '@/pages/DashboardPage';
import DeliveriesPage from '@/pages/DeliveriesPage';
import KitsPage from '@/pages/KitsPage';
import LoginPage from '@/pages/LoginPage';
import NotFoundPage from '@/pages/NotFoundPage';
import OrdersPage from '@/pages/OrdersPage';
import PaymentsPage from '@/pages/PaymentsPage';
import ProductsPage from '@/pages/ProductsPage';
import StocksPage from '@/pages/StocksPage';
import TicketsPage from '@/pages/TicketsPage';
import UsersPage from '@/pages/UsersPage';

/**
 * Table des routes du back-office : mêmes URLs que l'ancienne arborescence app/ de Next.
 * La garde de session et le menu filtré par rôle sont dans Shell (via RootLayout).
 */
export const routes: RouteObject[] = [
  {
    path: '/',
    Component: RootLayout,
    children: [
      { index: true, Component: DashboardPage },
      { path: 'login', Component: LoginPage },
      { path: 'produits', Component: ProductsPage },
      { path: 'kits', Component: KitsPage },
      { path: 'commandes', Component: OrdersPage },
      { path: 'stocks', Component: StocksPage },
      { path: 'livraisons', Component: DeliveriesPage },
      { path: 'paiements', Component: PaymentsPage },
      { path: 'reclamations', Component: TicketsPage },
      { path: 'utilisateurs', Component: UsersPage },
      { path: '*', Component: NotFoundPage },
    ],
  },
];

/** Routeur en mémoire pour les tests (pas de window.location). */
export const createTestRouter = (initialEntries: string[]) => createMemoryRouter(routes, { initialEntries });
