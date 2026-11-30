import { beforeEach, describe, expect, it, vi } from "vitest";
import { loadTrends, signedPhotoUrls } from "./trends";

const results: Record<string, { data: unknown; error: { message: string } | null }> = {};
const filters: [string, string, unknown[]][] = [];
const createSignedUrls = vi.fn();

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    storage: { from: () => ({ createSignedUrls }) },
    // A query builder: every method chains, and awaiting it yields the table's result.
    from: (table: string) => {
      const builder: unknown = new Proxy(
        {},
        {
          get: (_, method: string) =>
            method === "then"
              ? (resolve: (value: unknown) => void) => resolve(results[table])
              : (...args: unknown[]) => (filters.push([table, method, args]), builder),
        },
      );
      return builder;
    },
  }),
}));

beforeEach(() => {
  filters.length = 0;
  createSignedUrls.mockReset();
  results.photos = { data: [{ id: "p1" }, { id: "p2" }], error: null };
  results.routine_entries = { data: [{ night: "2026-03-02" }], error: null };
  results.zone_readings = { data: [{ photo_id: "p1" }], error: null };
  results.spots = { data: [], error: null };
});

describe("loadTrends", () => {
  it("filters photos from local midnight of the first day and routine nights from the day itself", async () => {
    await loadTrends("2026-03-01");
    expect(filters).toContainEqual(["photos", "gte", ["taken_at", new Date(2026, 2, 1).toISOString()]]);
    expect(filters).toContainEqual(["routine_entries", "gte", ["night", "2026-03-01"]]);
  });

  it("loads readings and spots only for the photos in range", async () => {
    const data = await loadTrends("2026-03-01");
    expect(filters).toContainEqual(["zone_readings", "in", ["photo_id", ["p1", "p2"]]]);
    expect(filters).toContainEqual(["spots", "in", ["photo_id", ["p1", "p2"]]]);
    expect(data).toMatchObject({ readings: [{ photo_id: "p1" }], spots: [], entries: [{ night: "2026-03-02" }] });
  });

  it.each(["photos", "routine_entries", "zone_readings", "spots"])("throws when reading %s fails", async (table) => {
    results[table] = { data: null, error: { message: `${table} failed` } };
    await expect(loadTrends("2026-03-01")).rejects.toThrow(`${table} failed`);
  });
});

describe("signedPhotoUrls", () => {
  it("returns the URLs in order, valid for ten minutes", async () => {
    createSignedUrls.mockResolvedValue({ data: [{ signedUrl: "a" }, { signedUrl: "b" }], error: null });
    expect(await signedPhotoUrls(["1", "2"])).toEqual(["a", "b"]);
    expect(createSignedUrls).toHaveBeenCalledWith(["1", "2"], 600);
  });

  it("throws the storage error", async () => {
    createSignedUrls.mockResolvedValue({ data: null, error: { message: "expired" } });
    await expect(signedPhotoUrls(["1"])).rejects.toThrow("expired");
  });
});
