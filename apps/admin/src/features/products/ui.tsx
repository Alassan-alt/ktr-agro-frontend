import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';

/** Petits composants au style du design system KTR AGRO, propres à l'écran Produits. */

const BTN = {
  primary: 'bg-primary text-on-primary hover:bg-primary-container disabled:opacity-50',
  secondary:
    'bg-surface-container-lowest text-primary border border-outline-variant hover:bg-surface-container-low disabled:opacity-50',
  danger: 'bg-error text-white hover:opacity-90 disabled:opacity-50',
  link: 'text-primary hover:underline disabled:opacity-50 px-0 min-h-0',
} as const;

export function KButton({
  variant = 'primary',
  className = '',
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof BTN }) {
  return (
    <button
      type={type}
      {...props}
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-4 py-2 font-body text-label-md transition duration-150 ease-out disabled:cursor-not-allowed ${BTN[variant]} ${className}`}
    />
  );
}

const CONTROL =
  'block w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3.5 py-2 font-body text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:outline-none';
export const controlClass = (invalid?: boolean) => `${CONTROL} ${invalid ? 'border-error' : ''}`;

export function FormField({
  label,
  htmlFor,
  error,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string | undefined;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={htmlFor} className="font-label text-label-lg text-on-surface">
        {label}
      </label>
      {children}
      {hint && !error && <p className="font-body text-label-md text-on-surface-variant">{hint}</p>}
      {error && (
        <p role="alert" className="font-body text-label-md text-error">
          {error}
        </p>
      )}
    </div>
  );
}

export function StatusPill({
  tone,
  children,
}: {
  tone: 'success' | 'error' | 'neutral';
  children: ReactNode;
}) {
  const cls = {
    success: 'bg-success-container text-on-success-container',
    error: 'bg-error-container text-on-error-container',
    neutral: 'bg-neutral-status-container text-on-neutral-status-container',
  }[tone];
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 font-label text-label-md ${cls}`}>
      {children}
    </span>
  );
}

/** Boîte de dialogue modale accessible (Échap et clic sur le fond pour fermer). */
export function Dialog({
  title,
  onClose,
  children,
  size = 'md',
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  size?: 'md' | 'lg';
}) {
  const titleId = useId();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    ref.current?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div
      className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-black/40 p-4 sm:items-center"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`my-4 w-full rounded-xl bg-surface-container-lowest p-6 shadow-lg outline-none ${size === 'lg' ? 'max-w-3xl' : 'max-w-md'}`}
      >
        <h2 id={titleId} className="mb-4 font-headline text-title-lg text-on-surface">
          {title}
        </h2>
        {children}
      </div>
    </div>
  );
}
