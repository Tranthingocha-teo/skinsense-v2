import { beforeEach, describe, expect, it, vi } from "vitest";
import { addTag, deletePhoto, loadHistory, loadPhotoDetail, saveNote } from "./history";

const from = vi.fn();
const bucket = { createSignedUrls: vi.fn(), createSignedUrl: vi.fn(), remove: vi.fn() };
vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({ from, storage: { from: () => bucket } }) }));

// A query builder: every method chains, and awaiting it yields `result`.
function query(result: object) {
  const calls: [string, unknown[]][] = [];
  const builder: unknown = new Proxy(
    {},
    {
      get: (_, method: string) =>
        method === "then"
          ? (resolve: (value: object) => void) => resolve(result)
          : (...args: unknown[]) => (calls.push([method, args]), builder),
    },
  );
  from.mockReturnValueOnce(builder);
  return calls;
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe("loadHistory", () => {
  it("asks for no signed URLs when there are no photos", async () => {
    query({ data: [], error: null });
    expect(await loadHistory()).toEqual([]);
    expect(bucket.createSignedUrls).not.toHaveBeenCalled();
  });

  it("maps the spot count, tags and signed URL of each photo", async () => {
    query({
      data: [
        { id: "p1", taken_at: "t1", storage_path: "u/1.jpg", note: "n", spots: [{ count: 3 }], photo_tags: [{ label: "acne" }] },
        { id: "p2", taken_at: "t2", storage_path: "u/2.jpg", note: null, spots: [], photo_tags: [] },
      ],
      error: null,
    });
    bucket.createSignedUrls.mockResolvedValue({ data: [{ signedUrl: "https://s/1" }, { signedUrl: null }], error: null });
    expect(await loadHistory()).toEqual([
      { id: "p1", taken_at: "t1", note: "n", spotCount: 3, tags: ["acne"], url: "https://s/1" },
      { id: "p2", taken_at: "t2", note: null, spotCount: 0, tags: [], url: undefined },
    ]);
    expect(bucket.createSignedUrls).toHaveBeenCalledWith(["u/1.jpg", "u/2.jpg"], 600);
  });

  it("throws the database error", async () => {
    query({ data: null, error: { message: "denied" } });
    await expect(loadHistory()).rejects.toThrow("denied");
  });
});

describe("loadPhotoDetail", () => {
  it("combines the photo, its spot count, readings and signed URL", async () => {
    query({ data: { id: "p1", storage_path: "u/1.jpg", note: null, photo_tags: [{ id: "t1", label: "acne" }] }, error: null });
    query({ count: 2, error: null });
    query({ data: [{ zone: "nose", redness: 1 }], error: null });
    bucket.createSignedUrl.mockResolvedValue({ data: { signedUrl: "https://s/1" }, error: null });
    expect(await loadPhotoDetail("p1")).toMatchObject({
      spotCount: 2,
      tags: [{ id: "t1", label: "acne" }],
      readings: [{ zone: "nose", redness: 1 }],
      url: "https://s/1",
    });
  });
});

describe("notes and tags", () => {
  it.each([
    ["  hello  ", "hello"],
    ["   ", null],
  ])("stores the note %j as %j", async (typed, stored) => {
    const calls = query({ error: null });
    await saveNote("p1", typed);
    expect(calls[0]).toEqual(["update", [{ note: stored }]]);
  });

  it("stores a trimmed tag", async () => {
    const calls = query({ data: { id: "t1", label: "acne" }, error: null });
    await addTag("p1", " acne ");
    expect(calls[0]).toEqual(["insert", [{ photo_id: "p1", label: "acne" }]]);
  });
});

describe("deletePhoto", () => {
  const photo = { id: "p1", storage_path: "u/1.jpg" };

  it("keeps the row when the stored image cannot be removed", async () => {
    bucket.remove.mockResolvedValue({ error: { message: "storage down" } });
    await expect(deletePhoto(photo)).rejects.toThrow("storage down");
    expect(from).not.toHaveBeenCalled();
  });

  it("removes the image, then the row", async () => {
    bucket.remove.mockResolvedValue({ error: null });
    const calls = query({ error: null });
    await deletePhoto(photo);
    expect(bucket.remove).toHaveBeenCalledWith(["u/1.jpg"]);
    expect(calls).toEqual([["delete", []], ["eq", ["id", "p1"]]]);
  });
});
