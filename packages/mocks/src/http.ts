import type { FieldError, Pagination } from '@ktr/shared';

export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly errors: FieldError[] = [],
  ) {
    super(message);
  }
}

export interface HandlerResult {
  status?: number;
  message?: string;
  data: unknown;
  pagination?: Pagination;
}

export function paginate<T>(items: T[], page = 1, pageSize = 12): { items: T[]; pagination: Pagination } {
  const p = Math.max(1, Math.floor(page) || 1);
  const size = Math.min(100, Math.max(1, Math.floor(pageSize) || 12));
  const total = items.length;
  return {
    items: items.slice((p - 1) * size, p * size),
    pagination: { page: p, pageSize: size, total, totalPages: Math.ceil(total / size) },
  };
}

export interface Route<Ctx> {
  method: string;
  pattern: string;
  regex: RegExp;
  keys: string[];
  handler: (ctx: Ctx & { params: Record<string, string> }) => HandlerResult | Promise<HandlerResult>;
}

export function compilePattern(pattern: string): { regex: RegExp; keys: string[] } {
  const keys: string[] = [];
  const src = pattern.replace(/\//g, '\\/').replace(/:(\w+)/g, (_m, k: string) => {
    keys.push(k);
    return '([^\\/]+)';
  });
  return { regex: new RegExp(`^${src}\\/?$`), keys };
}
