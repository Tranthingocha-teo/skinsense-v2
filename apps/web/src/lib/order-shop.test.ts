// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const read = vi.fn();
vi.mock("@/lib/supabase/storage-json", () => ({
  getSupabaseAdminClient: () => ({}),
  readStorageJsonList: (...args: unknown[]) => read(...args),
}));

import { fillItemImages, resolveOrderItems } from "./order-shop";

const registry = [{ id: "p1", shopName: "Hana Clinic Store", coverImage: "https://abc.supabase.co/p1.jpg" }];

beforeEach(() => {
  read.mockReset();
  read.mockResolvedValue(registry);
});

describe("resolveOrderItems", () => {
  it("takes the shop and the real photo from the product", async () => {
    const out = await resolveOrderItems([{ id: "p1", image: "https://images.unsplash.com/x.jpg" }], "SkinSense Official");
    expect(out.shopName).toBe("Hana Clinic Store");
    expect(out.items).toEqual([{ id: "p1", image: "https://abc.supabase.co/p1.jpg" }]);
  });

  it("keeps the app's values for an unknown product or a storage error", async () => {
    expect((await resolveOrderItems([{ id: "zz", image: "" }], "Mine")).shopName).toBe("Mine");
    read.mockImplementation(async () => {
      throw new Error("down");
    });
    expect((await resolveOrderItems([{ id: "p1" }], "Mine")).shopName).toBe("Mine");
  });
});

describe("fillItemImages", () => {
  it("fills only the items that have no photo of their own", async () => {
    const items = [{ id: "p1", image: "" }, { id: "p1", image: "https://own.cdn/a.jpg" }];
    expect((await fillItemImages(items)).map((i) => i.image)).toEqual(["https://abc.supabase.co/p1.jpg", "https://own.cdn/a.jpg"]);
    expect(read).toHaveBeenCalledTimes(1);
  });
});
