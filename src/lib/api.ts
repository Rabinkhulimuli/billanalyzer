export type ApiError = {
  code: string;
  message: string;
  details?: unknown;
  request_id?: string | null;
};

export type ApiResponse<T> = {
  data: T;
  meta: Record<string, unknown>;
};

type ErrorEnvelope = { error: ApiError };

export class ApiRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
  ) {
    super(message);
    this.name = "ApiRequestError";
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    credentials: "same-origin",
    headers: {
      ...(init?.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });

  const text = await res.text();
  const json = text ? (JSON.parse(text) as unknown) : null;

  if (!res.ok) {
    const err = (json as ErrorEnvelope | null)?.error;
    throw new ApiRequestError(
      err?.message || `Request failed (${res.status})`,
      res.status,
      err?.code,
    );
  }
  return json as T;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "POST", body: body === undefined ? undefined : JSON.stringify(body) }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "PATCH", body: body === undefined ? undefined : JSON.stringify(body) }),
  delete: <T>(path: string) => request<T>(path, { method: "DELETE" }),
  upload: <T>(path: string, form: FormData) =>
    request<T>(path, { method: "POST", body: form }),
};

export function fmtMoney(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === "") return "-";
  return String(value);
}

export function fmtDate(value: string | null | undefined) {
  if (!value) return "-";
  return value;
}

export function shortId(id?: string | null) {
  if (!id) return "-";
  return id.slice(0, 8);
}
