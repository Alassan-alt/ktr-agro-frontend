import { createMemoryRouter, type RouteObject } from 'react-router';
import AccountLayout from '@/layouts/AccountLayout';
import RootLayout from '@/layouts/RootLayout';
import AboutPage from '@/pages/AboutPage';
import AccountPage from '@/pages/AccountPage';
import AddressesPage from '@/pages/AddressesPage';
import CartPage from '@/pages/CartPage';
import CataloguePage from '@/pages/CataloguePage';
import CheckoutPage from '@/pages/CheckoutPage';
import ContactPage from '@/pages/ContactPage';
import FaqPage from '@/pages/FaqPage';
import HomePage from '@/pages/HomePage';
import KitBuilderPage from '@/pages/KitBuilderPage';
import KitDetailPage from '@/pages/KitDetailPage';
import LegalPage from '@/pages/LegalPage';
import LoginPage from '@/pages/LoginPage';
import NotFoundPage from '@/pages/NotFoundPage';
import NotificationsPage from '@/pages/NotificationsPage';
import OrderDetailPage from '@/pages/OrderDetailPage';
import OrdersPage from '@/pages/OrdersPage';
import PaymentPage from '@/pages/PaymentPage';
import PaymentStatusPage from '@/pages/PaymentStatusPage';
import PaymentsHistoryPage from '@/pages/PaymentsHistoryPage';
import ProductDetailPage from '@/pages/ProductDetailPage';
import RegisterPage from '@/pages/RegisterPage';
import TicketsPage from '@/pages/TicketsPage';

/**
 * Table des routes du site : mêmes URLs que l'ancienne arborescence app/ de Next.
 * L'espace /compte est protégé (côté interface) par AccountLayout → AuthGuard.
 */
export const routes: RouteObject[] = [
  {
    path: '/',
    Component: RootLayout,
    children: [
      { index: true, Component: HomePage },
      { path: 'a-propos', Component: AboutPage },
      { path: 'catalogue', Component: CataloguePage },
      { path: 'produits/:id', Component: ProductDetailPage },
      { path: 'kits/:id', Component: KitDetailPage },
      { path: 'constructeur-de-kit', Component: KitBuilderPage },
      { path: 'panier', Component: CartPage },
      { path: 'checkout', Component: CheckoutPage },
      { path: 'paiement', Component: PaymentPage },
      { path: 'paiement/:id', Component: PaymentStatusPage },
      { path: 'connexion', Component: LoginPage },
      { path: 'inscription', Component: RegisterPage },
      { path: 'faq', Component: FaqPage },
      { path: 'contact', Component: ContactPage },
      { path: 'legal/:slug', Component: LegalPage },
      {
        path: 'compte',
        Component: AccountLayout,
        children: [
          { index: true, Component: AccountPage },
          { path: 'adresses', Component: AddressesPage },
          { path: 'commandes', Component: OrdersPage },
          { path: 'commandes/:id', Component: OrderDetailPage },
          { path: 'paiements', Component: PaymentsHistoryPage },
          { path: 'notifications', Component: NotificationsPage },
          { path: 'reclamations', Component: TicketsPage },
        ],
      },
      { path: '*', Component: NotFoundPage },
    ],
  },
];

/** Routeur en mémoire pour les tests (pas de window.location). */
export const createTestRouter = (initialEntries: string[]) => createMemoryRouter(routes, { initialEntries });
