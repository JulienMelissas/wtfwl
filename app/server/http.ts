const TIMEOUT_MS = 5000;

/** Errors never include the URL, because provider URLs contain the API key. */
export async function getJson(url: URL | string, init?: RequestInit): Promise<any> {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}${await googleReason(response)}`);
  }
  return response.json();
}

/** Google's code for what went wrong, such as SERVICE_DISABLED. Nothing else from the body is safe to log. */
async function googleReason(response: Response): Promise<string> {
  const body: any = await response.json().catch(() => null);
  const details = body?.error?.details;
  const reason = Array.isArray(details) ? details.find((detail) => detail?.reason)?.reason : undefined;
  return typeof reason === "string" && /^[A-Z_]{1,63}$/.test(reason) ? ` ${reason}` : "";
}

export function text(value: unknown, field: string): string {
  if (typeof value !== "string" || value.trim() === "") throw new Error(`Missing ${field}`);
  return value;
}

export function number(value: unknown, field: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) throw new Error(`Missing ${field}`);
  return value;
}

export function list(value: unknown, field: string): any[] {
  if (!Array.isArray(value) || value.length === 0) throw new Error(`Missing ${field}`);
  return value;
}
