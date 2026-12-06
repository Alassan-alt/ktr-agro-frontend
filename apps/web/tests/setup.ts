import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

/**
 * jsdom fournit son propre AbortSignal, que le `Request` natif de Node refuse : React Router (data router)
 * l'utilise à chaque navigation. On retire donc le signal jsdom des `Request` créés pendant les tests
 * (sans effet sur la navigation elle-même ; contournement connu, limité aux tests).
 */
const NodeRequest = globalThis.Request;
globalThis.Request = class extends NodeRequest {
  constructor(input: RequestInfo | URL, init?: RequestInit) {
    if (init?.signal) {
      const { signal: _signal, ...rest } = init;
      super(input, rest);
    } else {
      super(input, init);
    }
  }
};

// jsdom n'implémente pas window.scrollTo (appelé par <ScrollRestoration />).
window.scrollTo = () => {};

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  window.sessionStorage.clear();
});
