// @vitest-environment node
import { NextResponse } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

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

beforeEach(() => {
  vi.resetAllMocks();
  requireRoleActor.mockResolvedValue({ ok: true, actor: { role: "admin" } });
});

describe("/api/admin/orders", () => {
  it("is for admins only", async () => {
    requireRoleActor.mockResolvedValue({ ok: false, response: NextResponse.json({}, { status: 403 }) });
    expect((await GET(new Request(url))).status).toBe(403);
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
});
