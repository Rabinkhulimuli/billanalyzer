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

export const API_UNAUTHORIZED_EVENT = "app:api-unauthorized";

function getApiError(value: unknown): { message?: string; code?: string } | null {
  if (typeof value !== "object" || value === null || !("error" in value)) return null;
  const error = value.error;
  if (typeof error !== "object" || error === null) return null;

  const record = error as Record<string, unknown>;
  return {
    message: typeof record.message === "string" ? record.message : undefined,
    code: typeof record.code === "string" ? record.code : undefined,
  };
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      ...init,
      credentials: "same-origin",
      headers: {
        ...(init?.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
        ...(init?.headers ?? {}),
      },
      cache: "no-store",
    });
  } catch (cause) {
    if (cause instanceof TypeError) {
      throw new ApiRequestError("The server is temporarily unavailable. Please try again.", 0);
    }
    throw cause;
  }

  const text = await res.text();
  let json: unknown = null;
  let invalidJson = false;
  if (text) {
    try {
      json = JSON.parse(text) as unknown;
    } catch (cause) {
      if (!(cause instanceof SyntaxError)) throw cause;
      invalidJson = true;
    }
  }

  if (!res.ok) {
    if (res.status === 401 && typeof window !== "undefined") {
      window.dispatchEvent(new Event(API_UNAUTHORIZED_EVENT));
    }
    const err = getApiError(json);
    throw new ApiRequestError(
      res.status >= 500
        ? "The server is temporarily unavailable. Please try again."
        : err?.message || (
          res.status === 401
            ? "Your session has expired. Please sign in again."
            : `Request failed (${res.status})`
        ),
      res.status,
      err?.code,
    );
  }
  if (invalidJson) {
    throw new ApiRequestError("The server returned an invalid response. Please try again.", res.status);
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
