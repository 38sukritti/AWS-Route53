const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");

export class ApiError extends Error {
  status: number;
  code: string;
  details?: Array<{ field: string; message: string }>;

  constructor(
    message: string,
    status: number,
    code = "API_ERROR",
    details?: Array<{ field: string; message: string }>
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

type UnauthorizedHandler = () => void;
let onUnauthorizedCallback: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  onUnauthorizedCallback = handler;
}

export function getApiUrl(path: string): string {
  if (!API_BASE_URL) {
    throw new ApiError(
      "NEXT_PUBLIC_API_URL is not configured. Check your environment settings.",
      500,
      "CONFIG_ERROR"
    );
  }
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { skipUnauthorizedCallback?: boolean } = {}
): Promise<T> {
  const { skipUnauthorizedCallback, headers, ...rest } = options;
  const url = getApiUrl(path);

  let response: Response;
  try {
    response = await fetch(url, {
      ...rest,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(headers || {}),
      },
    });
  } catch {
    throw new ApiError(
      "Unable to reach the Route 53 API server. Verify the backend is running.",
      0,
      "NETWORK_ERROR"
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  let data: unknown = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  } else {
    const text = await response.text();
    data = text ? { detail: text } : null;
  }

  if (!response.ok) {
    const errObj = (data && typeof data === "object" ? data : {}) as {
      detail?: string;
      code?: string;
      errors?: Array<{ field: string; message: string }>;
    };
    const message = errObj.detail || `Request failed with status ${response.status}`;

    if (response.status === 401 && !skipUnauthorizedCallback && onUnauthorizedCallback) {
      onUnauthorizedCallback();
    }

    throw new ApiError(message, response.status, errObj.code || "API_ERROR", errObj.errors);
  }

  return data as T;
}
