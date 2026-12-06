import { Outlet } from 'react-router';
import { Shell } from '@/components/Shell';

/** Gabarit du back-office (équivalent de app/layout.tsx de Next) : garde de session + navigation par rôle. */
export default function RootLayout() {
  return (
    <Shell>
      <Outlet />
    </Shell>
  );
}
