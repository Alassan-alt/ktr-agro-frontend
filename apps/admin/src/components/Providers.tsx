'use client';

import type { ReactNode } from 'react';
import { AppProvider, createBrowserStorage } from '@ktr/app-core';
import { appConfig } from '@/lib/config';

const storage = createBrowserStorage();

export function Providers({ children }: { children: ReactNode }) {
  return (
    <AppProvider config={appConfig} storage={storage} withCart={false}>
      {children}
    </AppProvider>
  );
}
