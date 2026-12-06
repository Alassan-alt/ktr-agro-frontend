'use client';

import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react';
import {
  ApiError,
  DELIVERY_STATUS_LABELS,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  type DeliveryStatus,
  type OrderStatus,
  type Pagination,
  type PaymentStatus,
} from '@ktr/shared';

const btn = {
  primary: 'bg-slate-900 text-white hover:bg-slate-700 disabled:opacity-40',
  secondary: 'bg-white text-slate-800 ring-1 ring-slate-300 hover:bg-slate-50 disabled:opacity-40',
  danger: 'bg-red-600 text-white hover:bg-red-700 disabled:opacity-40',
};

export function Button({
  variant = 'primary',
  className = '',
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof btn }) {
  return (
    <button
      {...p}
      className={`inline-flex min-h-9 items-center justify-center rounded-md px-3 py-1.5 text-sm font-medium ${btn[variant]} ${className}`}
    />
  );
}

const inputCls = 'block min-h-9 w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm';
export const Input = (p: InputHTMLAttributes<HTMLInputElement>) => (
  <input {...p} className={`${inputCls} ${p.className ?? ''}`} />
);
export const Select = (p: SelectHTMLAttributes<HTMLSelectElement>) => (
  <select {...p} className={`${inputCls} ${p.className ?? ''}`} />
);

export function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string | undefined;
  children: ReactNode;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium text-slate-700">{label}</span>
      {children}
      {error && (
        <span role="alert" className="mt-1 block text-xs text-red-700">
          {error}
        </span>
      )}
    </label>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200 ${className}`}>{children}</div>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        {subtitle && <p className="text-sm text-slate-600">{subtitle}</p>}
      </div>
      {actions}
    </div>
  );
}

export const Spinner = () => (
  <p role="status" className="py-6 text-sm text-slate-500">
    Chargement…
  </p>
);

export function ErrorBox({ error }: { error: unknown }) {
  return (
    <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-800 ring-1 ring-red-200">
      {error instanceof ApiError ? error.message : 'Une erreur est survenue.'}
    </p>
  );
}

const tone = {
  green: 'bg-green-100 text-green-800',
  amber: 'bg-amber-100 text-amber-800',
  red: 'bg-red-100 text-red-800',
  blue: 'bg-sky-100 text-sky-800',
  gray: 'bg-slate-100 text-slate-700',
};
export const Badge = ({ children, color = 'gray' }: { children: ReactNode; color?: keyof typeof tone }) => (
  <span
    className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${tone[color]}`}
  >
    {children}
  </span>
);
export const OrderBadge = ({ status }: { status: OrderStatus }) => (
  <Badge
    color={
      status === 'PAID' || status === 'COMPLETED'
        ? 'green'
        : status === 'CANCELLED' || status === 'DISPUTED'
          ? 'red'
          : status === 'PENDING_PAYMENT'
            ? 'amber'
            : 'blue'
    }
  >
    {ORDER_STATUS_LABELS[status]}
  </Badge>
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

export interface Column<T> {
  header: string;
  cell: (row: T) => ReactNode;
  className?: string;
}

export function DataTable<T extends { id?: string; productId?: string }>({
  columns,
  rows,
  pagination,
  onPage,
  empty = 'Aucun élément.',
}: {
  columns: Column<T>[];
  rows: T[];
  pagination?: Pagination | undefined;
  onPage?: (p: number) => void;
  empty?: string;
}) {
  return (
    <div className="overflow-x-auto rounded-lg bg-white shadow-sm ring-1 ring-slate-200">
      <table className="min-w-full text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            {columns.map((c) => (
              <th key={c.header} scope="col" className="px-3 py-2 font-medium">
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-3 py-6 text-center text-slate-500">
                {empty}
              </td>
            </tr>
          ) : (
            rows.map((r, i) => (
              <tr key={r.id ?? r.productId ?? i} className="hover:bg-slate-50">
                {columns.map((c) => (
                  <td key={c.header} className={`px-3 py-2 ${c.className ?? ''}`}>
                    {c.cell(r)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
      {pagination && onPage && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between border-t px-3 py-2 text-sm">
          <span>
            {pagination.total} résultat(s) · page {pagination.page}/{pagination.totalPages}
          </span>
          <span className="flex gap-2">
            <Button
              variant="secondary"
              disabled={pagination.page <= 1}
              onClick={() => onPage(pagination.page - 1)}
            >
              Précédent
            </Button>
            <Button
              variant="secondary"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => onPage(pagination.page + 1)}
            >
              Suivant
            </Button>
          </span>
        </div>
      )}
    </div>
  );
}
