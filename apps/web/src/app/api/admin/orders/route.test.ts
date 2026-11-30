// @vitest-environment node
import { NextResponse } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET, PATCH } from "./route";

const requireRoleActor = vi.fn();
const getAllAsync = vi.fn();
const updateStatusSafeAsync = vi.fn();

vi.mock("@/lib/session-auth", () => ({ requireRoleActor: (...args: unknown[]) => requireRoleActor(...args) }));
vi.mock("@/lib/orders-store", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/orders-store")>()),
  ordersStore: {
    getAllAsync: () => getAllAsync(),
    updateStatusSafeAsync: (code: string, status: string) => updateStatusSafeAsync(code, status),
  },
}));

const url = "https://app.test/api/admin/orders";
const patch = (body: object) => PATCH(new Request(url, { method: "PATCH", body: JSON.stringify(body) }));

beforeEach(() => {
  vi.resetAllMocks();
  requireRoleActor.mockResolvedValue({ ok: true, actor: { role: "admin" } });
});

describe("/api/admin/orders", () => {
  it("is for admins only", async () => {
    requireRoleActor.mockResolvedValue({ ok: false, response: NextResponse.json({}, { status: 403 }) });
    expect((await GET(new Request(url))).status).toBe(403);
    expect((await patch({ orderCode: "SS-1", status: "processing" })).status).toBe(403);
    expect(requireRoleActor).toHaveBeenCalledWith(expect.any(Request), ["admin"]);
    expect(getAllAsync).not.toHaveBeenCalled();
    expect(updateStatusSafeAsync).not.toHaveBeenCalled();
  });

  it("lists orders newest first with the 8% commission and no buyer address", async () => {
    getAllAsync.mockResolvedValue([
      { orderCode: "OLD", totalAmount: 100000, createdAt: "2026-01-01", shippingAddress: "Private street" },
      { orderCode: "NEW", totalAmount: 99999, createdAt: "2026-02-01" },
    ]);
    const { orders } = await (await GET(new Request(url))).json();
    expect(orders.map((o: { orderCode: string; commission: number }) => [o.orderCode, o.commission])).toEqual([
      ["NEW", 8000],
      ["OLD", 8000],
    ]);
    expect(JSON.stringify(orders)).not.toContain("Private street");
  });

  it("answers 503 when the orders cannot be read", async () => {
    getAllAsync.mockRejectedValue(new Error("store down"));
    expect((await GET(new Request(url))).status).toBe(503);
  });

  it("validates the code and the status before touching the store", async () => {
    expect((await patch({ status: "processing" })).status).toBe(400);
    expect((await patch({ orderCode: "SS-1", status: "teleported" })).status).toBe(400);
    expect(updateStatusSafeAsync).not.toHaveBeenCalled();
  });

  it.each([
    ["NOT_FOUND", 404],
    ["INVALID_STATUS", 400],
    ["INVALID_TRANSITION", 409],
    ["PAYMENT_REQUIRED", 409],
  ])("maps %s to %i", async (code, status) => {
    updateStatusSafeAsync.mockResolvedValue({ ok: false, code, error: "x" });
    expect((await patch({ orderCode: "SS-1", status: "processing" })).status).toBe(status);
  });

  it("returns the updated order", async () => {
    updateStatusSafeAsync.mockResolvedValue({ ok: true, order: { orderCode: "SS-1", status: "processing" } });
    const res = await patch({ orderCode: "SS-1", status: "processing" });
    expect(await res.json()).toMatchObject({ ok: true, order: { status: "processing" } });
    expect(updateStatusSafeAsync).toHaveBeenCalledWith("SS-1", "processing");
  });
});
