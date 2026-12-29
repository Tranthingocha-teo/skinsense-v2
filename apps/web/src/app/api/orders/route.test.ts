// @vitest-environment node
import { NextResponse } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "./route";

const requireRoleActor = vi.fn();
const resolveOrderItems = vi.fn();
const store = { findByCodeAsync: vi.fn(), getAllAsync: vi.fn(), createIfAbsentAsync: vi.fn() };

vi.mock("@/lib/order-shop", () => ({ resolveOrderItems: (...args: unknown[]) => resolveOrderItems(...args) }));
vi.mock("@/lib/session-auth", () => ({ requireRoleActor: (...args: unknown[]) => requireRoleActor(...args) }));
vi.mock("@/lib/orders-store", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/orders-store")>()),
  ordersStore: {
    findByCodeAsync: (code: string) => store.findByCodeAsync(code),
    getAllAsync: () => store.getAllAsync(),
    createIfAbsentAsync: (order: unknown) => store.createIfAbsentAsync(order),
  },
}));

const actor = { userId: "u1", role: "customer", fullName: "Buyer", phone: "0900000000" };
const mine = { orderCode: "SS-1", customerId: "u1", shopName: "Shop" };
const theirs = { orderCode: "SS-2", customerId: "u2", shopName: "Shop" };
const get = (query = "") => GET(new Request("https://app.test/api/orders" + query));
const post = (body: object) => POST(new Request("https://app.test/api/orders", { method: "POST", body: JSON.stringify(body) }));

beforeEach(() => {
  vi.resetAllMocks();
  requireRoleActor.mockResolvedValue({ ok: true, actor });
  store.createIfAbsentAsync.mockImplementation(async (order: object) => order);
  resolveOrderItems.mockImplementation(async (items: unknown, fallback: string) => ({ shopName: fallback, items }));
});

describe("GET /api/orders", () => {
  it("returns the auth failure as it is", async () => {
    requireRoleActor.mockResolvedValue({ ok: false, response: NextResponse.json({}, { status: 401 }) });
    expect((await get()).status).toBe(401);
    expect(store.getAllAsync).not.toHaveBeenCalled();
  });

  it("lists only the caller's own orders", async () => {
    store.getAllAsync.mockResolvedValue([mine, theirs]);
    expect((await (await get()).json()).orders).toEqual([mine]);
  });

  it("refuses another buyer's order by code", async () => {
    store.findByCodeAsync.mockResolvedValue(theirs);
    expect((await get("?code=SS-2")).status).toBe(403);
  });

  it("answers 404 for an unknown code", async () => {
    store.findByCodeAsync.mockResolvedValue(undefined);
    expect((await get("?code=SS-9")).status).toBe(404);
  });
});

describe("POST /api/orders", () => {
  const body = { orderCode: "SS-3", totalAmount: 150000 };

  it("creates an unpaid order bound to the signed-in buyer, whatever the body claims", async () => {
    const res = await post({ ...body, customerId: "someone-else", paymentStatus: "paid", status: "delivered" });
    expect(res.status).toBe(200);
    expect(store.createIfAbsentAsync).toHaveBeenCalledWith(
      expect.objectContaining({ customerId: "u1", paymentStatus: "unpaid", status: "pending", customerName: "Buyer" }),
    );
  });

  it("requires an order code and a total", async () => {
    expect((await post({ totalAmount: 1 })).status).toBe(400);
    expect((await post({ orderCode: "SS-3" })).status).toBe(400);
  });

  it.each([-150000, "abc", "Infinity"])("refuses the total %s", async (totalAmount) => {
    expect((await post({ ...body, totalAmount })).status).toBe(400);
    expect(store.createIfAbsentAsync).not.toHaveBeenCalled();
  });

  it("refuses an unknown payment method", async () => {
    expect((await post({ ...body, paymentMethod: "barter" })).status).toBe(400);
  });

  it("does not overwrite an existing order code", async () => {
    store.createIfAbsentAsync.mockResolvedValue(null);
    expect((await post(body)).status).toBe(409);
  });
});

describe("POST /api/orders shop name", () => {
  it("files the order under the shop that sells the product, not the name the app sent", async () => {
    resolveOrderItems.mockResolvedValue({ shopName: "Hana Clinic Store", items: [{ id: "p1", image: "https://cdn.shop/p1.jpg" }] });
    await post({ orderCode: "SS-9", totalAmount: 100000, shopName: "SkinSense Official", items: [{ id: "p1" }] });
    expect(resolveOrderItems).toHaveBeenCalledWith([{ id: "p1" }], "SkinSense Official");
    const saved = store.createIfAbsentAsync.mock.calls[0][0];
    expect(saved.shopName).toBe("Hana Clinic Store");
    expect(saved.items[0].image).toBe("https://cdn.shop/p1.jpg");
  });
});
