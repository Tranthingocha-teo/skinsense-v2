import { getSupabaseAdminClient, readStorageJsonList } from "@/lib/supabase/storage-json";

// shortcut: same path as the admin products route; seed products are not in it, so they keep the
// client's shop name. Export the path from there if it ever moves.
const PRODUCTS_PATH = "products/products_registry.json";

/**
 * The shop that sells an order's first item, read from the product registry. The shop that
 * confirms the order is matched on this name, so it must come from the product, not from the app.
 */
export async function shopNameFromItems(items: unknown, fallback: string): Promise<string> {
  const firstId = Array.isArray(items) ? (items[0] as { id?: unknown } | undefined)?.id : undefined;
  if (typeof firstId !== "string" || !firstId) return fallback;
  try {
    const admin = getSupabaseAdminClient();
    if (!admin) return fallback;
    const list = await readStorageJsonList<{ id: string; shopName?: string }>(PRODUCTS_PATH, admin);
    return list.find((p) => p.id === firstId)?.shopName?.trim() || fallback;
  } catch {
    return fallback;
  }
}
