import { CURRENCY } from './constants';

/** Montant entier en francs CFA (XOF n'a pas de centimes). */
export type Xof = number;

const nf = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });

/** Formate un montant XOF : « 12 500 FCFA ». Espaces insécables remplacés par des espaces simples. */
export function formatXof(amount: Xof): string {
  const rounded = Math.round(amount);
  return `${nf.format(rounded).replace(/[\u202f\u00a0]/g, ' ')} F CFA`;
}

export function currencyCode(): typeof CURRENCY {
  return CURRENCY;
}

/** Date lisible en français (Africa/Abidjan = UTC+0). */
export function formatDateFr(iso: string, withTime = false): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'medium',
    ...(withTime ? { timeStyle: 'short' as const } : {}),
    timeZone: 'Africa/Abidjan',
  }).format(d);
}
