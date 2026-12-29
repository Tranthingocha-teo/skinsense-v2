import { ownImageUrl } from "@skinsense/domain";
import { getSupabaseAdminClient, readStorageJsonList } from "@/lib/supabase/storage-json";

// shortcut: same path as the admin products route; seed products are not in it, so they keep
// what the app sent. Export the path from there if it ever moves.
const PRODUCTS_PATH = "products/products_registry.json";

interface RegistryProduct {
  id: string;
  shopName?: string;
  coverImage?: string;
  images?: string[];
}

type OrderItem = { id?: unknown; image?: unknown; [key: string]: unknown };

async function registryById(): Promise<Map<string, RegistryProduct>> {
  try {
    const admin = getSupabaseAdminClient();
    if (!admin) return new Map();
    const list = await readStorageJsonList<RegistryProduct>(PRODUCTS_PATH, admin);
    return new Map(list.map((p) => [p.id, p]));
  } catch {
    return new Map();
  }
}

/** Each item keeps its own photo; an empty or stock one is replaced by the product's real photo. */
function withRealImages<T extends OrderItem>(items: T[], products: Map<string, RegistryProduct>): T[] {
  return items.map((it) => {
    if (ownImageUrl(typeof it.image === "string" ? it.image : "")) return it;
    const p = typeof it.id === "string" ? products.get(it.id) : undefined;
    const real = ownImageUrl(p?.coverImage) ?? ownImageUrl(p?.images?.[0]);
    return real ? { ...it, image: real } : it;
  });
}

/**
 * The shop that sells an order's first item and the items with their real photos, both read from
 * the product registry. The shop that confirms the order is matched on this name, so it must come
 * from the product, not from the app.
 */
export async function resolveOrderItems(
  items: unknown,
  fallbackShop: string,
): Promise<{ shopName: string; items: unknown[] }> {
  const list = Array.isArray(items) ? (items as OrderItem[]) : [];
  const products = await registryById();
  const firstId = list[0]?.id;
  const shopName = (typeof firstId === "string" && products.get(firstId)?.shopName?.trim()) || fallbackShop;
  return { shopName, items: withRealImages(list, products) };
}

/** Old orders hold whatever photo the app sent at the time; show the product's real one. */
export async function fillItemImages<T extends OrderItem>(items: T[]): Promise<T[]> {
  if (!items.some((it) => !ownImageUrl(typeof it.image === "string" ? it.image : ""))) return items;
  return withRealImages(items, await registryById());
}
