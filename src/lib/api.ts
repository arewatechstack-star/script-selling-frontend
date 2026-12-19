/**
 * Thin client for the existing Sayen-Script API.
 * Base URL can be overridden with VITE_API_BASE_URL.
 */
export const API_BASE_URL =
  (import.meta.env["VITE_API_BASE_URL"] as string | undefined) ??
  "https://project-hub-server-xntc.onrender.com/api/v1";

export const TOKEN_KEY = "projecthub.token";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

type RequestOptions = {
  method?: string;
  body?: unknown;
  auth?: boolean;
  signal?: AbortSignal;
};

export async function api<T = unknown>(
  path: string,
  { method = "GET", body, auth = true, signal }: RequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;
  if (body !== undefined && !isForm) headers["Content-Type"] = "application/json";
  if (auth) {
    const token = getToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }

  const init: RequestInit = { method, headers };
  if (signal) init.signal = signal;
  if (body !== undefined) {
    init.body = isForm ? (body as FormData) : JSON.stringify(body);
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, init);
  } catch {
    throw new ApiError("Could not reach the server. Please try again.", 0);
  }

  if (res.status === 204) return undefined as T;

  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!res.ok) {
    const record = (data ?? {}) as Record<string, unknown>;
    const message =
      (typeof record["message"] === "string" && record["message"]) ||
      (typeof record["error"] === "string" && record["error"]) ||
      `Request failed (${res.status})`;
    throw new ApiError(message, res.status);
  }

  return data as T;
}

/* ---------- Types (mirroring the API schema, tolerant of extra fields) ---------- */

export type User = {
  _id: string;
  name?: string;
  email?: string;
  isActive?: boolean;
  role?: "admin" | "user";
};

export type Collection = {
  _id: string;
  name: string;
};

export type Project = {
  _id: string;
  title: string;
  driveUrl?: string;
  price?: number;
  isAvailable?: boolean;
  departmentCollections?: (string | Collection)[];
  collections?: (string | Collection)[];
};

export type ProjectRequest = {
  _id: string;
  project?: string;
  email?: string;
  phone?: string;
  message?: string;
  status?: "pending" | "in_progress" | "resolved" | "expired";
  expectedBy?: string;
  adminNotified?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type Payment = {
  _id: string;
  user?: string | User;
  email?: string;
  amount?: number;
  currency?: string;
  reference: string;
  accessCode?: string | null;
  authorizationUrl?: string | null;
  channel?: string | null;
  status?: "pending" | "success" | "failed" | "abandoned";
  metadata?: Record<string, unknown> | null;
  provider?: string;
  rawResponse?: Record<string, unknown> | null;
  createdAt?: string;
};

/* ---------- Endpoints ---------- */

export const auth = {
  login: (email: string, password: string) =>
    api<{ success: boolean; token: string; user: User }>("/auth/login", {
      method: "POST",
      auth: false,
      body: { email, password },
    }),
  register: (input: { name: string; email: string; password: string; phone?: string }) =>
    api<User | { user: User }>("/users", { method: "POST", auth: false, body: input }),
  me: () => api<User | { user: User }>("/users/me"),
};

export const projectsApi = {
  list: () => api<{ projects: Project[] } | Project[]>("/projects"),
  get: (id: string) => api<Project | { project: Project }>(`/projects/${id}`),
  create: (form: FormData) => api<Project>("/projects", { method: "POST", body: form }),
  update: (id: string, form: FormData) =>
    api<Project>(`/projects/${id}`, { method: "PATCH", body: form }),
  remove: (id: string) => api<void>(`/projects/${id}`, { method: "DELETE" }),
};

export const projectRequestsApi = {
  create: (id: string, input: { email: string; phone: string; message?: string }) =>
    api<{ success: boolean; request: ProjectRequest; message?: string }>(
      `/projects/${id}/request`,
      { method: "POST", auth: false, body: input },
    ),
};

export const collectionsApi = {
  list: () => api<{ collections: Collection[] } | Collection[]>("/collections"),
  create: (name: string) => api<Collection>("/collections", { method: "POST", body: { name } }),
  update: (id: string, name: string) =>
    api<Collection>(`/collections/${id}`, { method: "PATCH", body: { name } }),
  remove: (id: string) => api<void>(`/collections/${id}`, { method: "DELETE" }),
};

export const usersApi = {
  list: (page = 1, limit = 50) =>
    api<{ users: User[]; total?: number; page?: number; limit?: number } | User[]>(
      `/users?page=${page}&limit=${limit}`,
    ),
  get: (id: string) => api<User | { user: User }>(`/users/${id}`),
  update: (id: string, patch: Partial<User> & { password?: string }) =>
    api<User>(`/users/${id}`, { method: "PATCH", body: patch }),
  remove: (id: string) => api<void>(`/users/${id}`, { method: "DELETE" }),
};

export const paymentsApi = {
  list: () => api<{ success: boolean; payments: Payment[] } | Payment[]>("/payments"),
  initialize: (input: {
    email: string;
    amount: number;
    currency?: string;
    callback_url?: string;
    channels?: string[];
    metadata?: Record<string, unknown>;
  }) =>
    api<{
      success: boolean;
      payment: Payment;
      authorizationUrl: string;
      message?: string;
    }>("/payments/initialize", { method: "POST", body: input }),
  verify: (reference: string) =>
    api<{
      success: boolean;
      payment: Payment;
      providerData?: Record<string, unknown>;
      message?: string;
    }>(`/payments/verify/${reference}`),
};

/* ---------- Helpers ---------- */

export function unwrap<T>(data: unknown, key: string): T[] {
  if (Array.isArray(data)) return data as T[];
  const record = (data ?? {}) as Record<string, unknown>;
  const value = record[key];
  return Array.isArray(value) ? (value as T[]) : [];
}

export function unwrapOne<T>(data: unknown, key: string): T | null {
  if (!data) return null;
  const record = data as Record<string, unknown>;
  if (record[key] && typeof record[key] === "object") return record[key] as T;
  return data as T;
}

export function collectionId(c: string | Collection): string {
  return typeof c === "string" ? c : c._id;
}

export function collectionLabel(c: string | Collection, all: Collection[] = []): string {
  if (typeof c !== "string") return c.name;
  return all.find((x) => x._id === c)?.name ?? c;
}

export const DEFAULT_PRICE = 2500;

export function projectPrice(project: Project): number {
  return typeof project.price === "number" && project.price > 0 ? project.price : DEFAULT_PRICE;
}

export function formatNaira(amount: number): string {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function paidProjectIds(payments: Payment[]): Set<string> {
  const ids = new Set<string>();
  for (const p of payments) {
    if (p.status !== "success") continue;
    const meta = (p.metadata ?? {}) as Record<string, unknown>;
    const id = meta["projectId"] ?? meta["project"] ?? meta["project_id"];
    if (typeof id === "string") ids.add(id);
  }
  return ids;
}
