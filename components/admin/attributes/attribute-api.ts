/** Client helpers + shared types for the admin «ویژگی‌های محصول» screens. */

export type AdminAttributeValue = {
  id: string;
  attributeId: string;
  name: string;
  hex: string | null;
  sortOrder: number;
  productCount: number;
};

export type AdminAttribute = {
  id: string;
  name: string;
  code: string | null;
  isSystem: boolean;
  isColor: boolean;
  isSelectable: boolean;
  isFilterable: boolean;
  sortOrder: number;
  productCount: number;
  values: AdminAttributeValue[];
};

export type ApiResult<T = unknown> = {
  success: boolean;
  message?: string;
  field?: string;
  data?: T;
};

export async function attributeApi<T = unknown>(
  url: string,
  method: "GET" | "POST" | "PATCH" | "PUT" | "DELETE" = "GET",
  body?: unknown,
): Promise<ApiResult<T>> {
  try {
    const res = await fetch(url, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const json = (await res.json().catch(() => null)) as ApiResult<T> | null;
    if (!json) return { success: false, message: "پاسخ نامعتبر از سرور" };
    return json;
  } catch {
    return { success: false, message: "خطای ارتباط با سرور" };
  }
}

/** Split «S، M, L» / one-per-line input into clean, unique names. */
export function splitValueNames(input: string): string[] {
  const names: string[] = [];
  for (const part of input.split(/[,،\n]+/)) {
    const name = part.replace(/\s+/g, " ").trim();
    if (name && !names.some((n) => n.toLowerCase() === name.toLowerCase())) names.push(name);
  }
  return names;
}

export const HEX_INPUT_RE = /^#[0-9a-f]{6}$/i;

/** Accepts «a06f39», «#A06F39» or «#a6f» and returns «#A06F39», else null. */
export function normalizeHex(input: string): string | null {
  let v = input.trim().replace(/^#?/, "#");
  if (/^#[0-9a-f]{3}$/i.test(v)) v = "#" + [...v.slice(1)].map((c) => c + c).join("");
  return HEX_INPUT_RE.test(v) ? v.toUpperCase() : null;
}

/** Move an item inside an array (returns a new array). */
export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item as T);
  return next;
}
