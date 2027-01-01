const TIMEOUT_MS = 5000;

/** Errors never include the URL, because provider URLs contain the API key. */
export async function getJson(url: URL | string, init?: RequestInit): Promise<any> {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) {
    await response.body?.cancel();
    throw new Error(`HTTP ${response.status}`);
  }
  return response.json();
}

export function text(value: unknown, field: string): string {
  if (typeof value !== "string" || value.trim() === "") throw new Error(`Missing ${field}`);
  return value;
}

export function number(value: unknown, field: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) throw new Error(`Missing ${field}`);
  return value;
}

/** Leaves out items that can't be parsed, and throws if that's all of them. */
export function list<T>(value: unknown, field: string, parse: (item: any) => T): T[] {
  const items = (Array.isArray(value) ? value : []).flatMap((item) => {
    try {
      return [parse(item)];
    } catch {
      return [];
    }
  });
  if (!items.length) throw new Error(`Missing ${field}`);
  return items;
}
