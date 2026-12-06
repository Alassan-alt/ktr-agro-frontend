'use client';

import Link from 'next/link';
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react';
import {
  ApiError,
  DELIVERY_STATUS_LABELS,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  formatXof,
  type DeliveryStatus,
  type OrderStatus,
  type PaymentStatus,
  type Pagination as PaginationInfo,
  type Product,
} from '@ktr/shared';

export const CATEGORY_ICONS: Record<string, string> = {
  riz: '🌾',
  huile: '🫒',
  sucre: '🍬',
  'pates-farines': '🍝',
  conserves: '🥫',
  'lait-cafe': '☕',
  condiments: '🧂',
  kit: '🧺',
};

const btn = {
  primary: 'bg-brand-600 text-white hover:bg-brand-700 disabled:bg-brand-200',
  secondary: 'bg-white text-brand-700 ring-1 ring-brand-200 hover:bg-brand-50 disabled:opacity-50',
  danger: 'bg-red-600 text-white hover:bg-red-700 disabled:opacity-50',
  ghost: 'text-brand-700 hover:bg-brand-50',
};

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof btn }) {
  return (
    <button
      {...props}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed ${btn[variant]} ${className}`}
    />
  );
}

export function ButtonLink({
  href,
  variant = 'primary',
  children,
}: {
  href: string;
  variant?: keyof typeof btn;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`inline-flex min-h-11 items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold transition ${btn[variant]}`}
    >
      {children}
    </Link>
  );
}

export function Field({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string | undefined;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium text-neutral-800">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-neutral-500">{hint}</span>}
      {error && (
        <span role="alert" className="mt-1 block text-xs text-red-700">
          {error}
        </span>
      )}
    </label>
  );
}

const inputCls =
  'block min-h-11 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-brand-600';
export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${inputCls} ${props.className ?? ''}`} />;
}
export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`${inputCls} ${props.className ?? ''}`} />;
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl bg-white p-5 shadow-sm ring-1 ring-black/5 ${className}`}>{children}</div>
  );
}

export function PageTitle({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold text-brand-900 sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-neutral-600">{subtitle}</p>}
      </div>
      {actions}
    </div>
  );
}

export function Spinner({ label = 'Chargement…' }: { label?: string }) {
  return (
    <div role="status" className="flex items-center gap-2 py-8 text-neutral-500">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" />
      {label}
    </div>
  );
}

export function EmptyState({
  title,
  message,
  action,
}: {
  title: string;
  message?: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-dashed border-neutral-300 bg-white/60 p-8 text-center">
      <p className="font-semibold text-neutral-800">{title}</p>
      {message && <p className="mt-1 text-sm text-neutral-600">{message}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const message = error instanceof ApiError ? error.message : 'Une erreur est survenue.';
  return (
    <div role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800 ring-1 ring-red-200">
      {message}
      {onRetry && (
        <button onClick={onRetry} className="ml-3 font-semibold underline">
          Réessayer
        </button>
      )}
    </div>
  );
}

const tone = {
  green: 'bg-green-100 text-green-800',
  amber: 'bg-amber-100 text-amber-800',
  red: 'bg-red-100 text-red-800',
  blue: 'bg-sky-100 text-sky-800',
  gray: 'bg-neutral-100 text-neutral-700',
};
export function Badge({ children, color = 'gray' }: { children: ReactNode; color?: keyof typeof tone }) {
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${tone[color]}`}>
      {children}
    </span>
  );
}

const orderTone: Record<OrderStatus, keyof typeof tone> = {
  DRAFT: 'gray',
  PENDING_PAYMENT: 'amber',
  PARTIALLY_PAID: 'blue',
  PAID: 'green',
  PREPARING: 'blue',
  READY_TO_SHIP: 'blue',
  COMPLETED: 'green',
  CANCELLED: 'red',
  DISPUTED: 'red',
};
export const OrderBadge = ({ status }: { status: OrderStatus }) => (
  <Badge color={orderTone[status]}>{ORDER_STATUS_LABELS[status]}</Badge>
);
export const DeliveryBadge = ({ status }: { status: DeliveryStatus }) => (
  <Badge
    color={status === 'DELIVERED' ? 'green' : status === 'FAILED' || status === 'RETURNED' ? 'red' : 'gray'}
  >
    {DELIVERY_STATUS_LABELS[status]}
  </Badge>
);
export const PaymentBadge = ({ status }: { status: PaymentStatus }) => (
  <Badge
    color={
      status === 'CONFIRMED'
        ? 'green'
        : status === 'FAILED' || status === 'EXPIRED' || status === 'CANCELLED'
          ? 'red'
          : 'amber'
    }
  >
    {PAYMENT_STATUS_LABELS[status]}
  </Badge>
);

export function Price({ amount, className = '' }: { amount: number; className?: string }) {
  return <span className={`font-semibold tabular-nums ${className}`}>{formatXof(amount)}</span>;
}

export function Pager({ pagination, onPage }: { pagination: PaginationInfo; onPage: (p: number) => void }) {
  if (pagination.totalPages <= 1) return null;
  return (
    <nav aria-label="Pagination" className="mt-6 flex items-center justify-center gap-3 text-sm">
      <Button variant="secondary" disabled={pagination.page <= 1} onClick={() => onPage(pagination.page - 1)}>
        Précédent
      </Button>
      <span>
        Page {pagination.page} / {pagination.totalPages}
      </span>
      <Button
        variant="secondary"
        disabled={pagination.page >= pagination.totalPages}
        onClick={() => onPage(pagination.page + 1)}
      >
        Suivant
      </Button>
    </nav>
  );
}

export function ProductThumb({ slug, size = 'md' }: { slug: string; size?: 'md' | 'lg' }) {
  return (
    <div
      aria-hidden
      className={`flex items-center justify-center rounded-lg bg-gradient-to-br from-brand-50 to-sand-100 ${size === 'lg' ? 'h-64 text-7xl' : 'h-36 text-5xl'}`}
    >
      {CATEGORY_ICONS[slug] ?? '🛒'}
    </div>
  );
}

export function ProductCard({ product }: { product: Product }) {
  const from =
    product.variants.length > 0
      ? Math.min(...product.variants.map((v) => v.price))
      : (product.promoPrice ?? product.price);
  return (
    <Link
      href={`/produits/${product.id}`}
      className="group block rounded-xl bg-white p-3 shadow-sm ring-1 ring-black/5 transition hover:shadow-md"
    >
      <ProductThumb slug={product.categorySlug} />
      <div className="mt-3 space-y-1">
        <p className="text-xs uppercase tracking-wide text-brand-700">{product.categoryName}</p>
        <h3 className="line-clamp-2 min-h-10 font-semibold group-hover:text-brand-700">{product.name}</h3>
        <div className="flex items-center justify-between">
          <span className="text-sm">
            {product.variants.length > 0 && <span className="text-neutral-500">dès </span>}
            <Price amount={from} />
          </span>
          {!product.inStock && <Badge color="red">Rupture</Badge>}
        </div>
      </div>
    </Link>
  );
}

export function useFieldErrors(error: unknown): Record<string, string> {
  return error instanceof ApiError ? error.fieldErrors() : {};
}
