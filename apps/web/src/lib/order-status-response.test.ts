// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { orderStatusResponse } from "./order-status-response";

const findByCodeAsync = vi.fn();
vi.mock("@/lib/orders-store", () => ({ ordersStore: { findByCodeAsync: (code: string) => findByCodeAsync(code) } }));

const order = {
  orderCode: "SS-1",
  status: "processing",
  paymentStatus: "paid",
  totalAmount: 395000,
  shopName: "Shop A",
  paidAt: "2026-01-01T00:00:00.000Z",
  customerName: "Private Name",
  customerPhone: "0900000000",
  shippingAddress: "Private street",
};

beforeEach(() => {
  findByCodeAsync.mockReset();
});

describe("orderStatusResponse", () => {
  it("reports payment of the requested order without leaking the buyer's details", async () => {
    findByCodeAsync.mockResolvedValue(order);
    const res = await orderStatusResponse("  SS-1  ");
    expect(findByCodeAsync).toHaveBeenCalledWith("SS-1");
    const body = await res.json();
    expect(body).toMatchObject({ ok: true, orderCode: "SS-1", paid: true, totalAmount: 395000, shopName: "Shop A" });
    expect(JSON.stringify(body)).not.toMatch(/Private|0900000000/);
  });

  it("answers paid: false for an unpaid order", async () => {
    findByCodeAsync.mockResolvedValue({ ...order, paymentStatus: "unpaid", paidAt: undefined });
    expect((await (await orderStatusResponse("SS-1")).json()).paid).toBe(false);
  });

  it("answers 200 paid: false for an unknown code so the checkout poll keeps running", async () => {
    findByCodeAsync.mockResolvedValue(undefined);
    const res = await orderStatusResponse("SS-404");
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: false, paid: false, orderCode: "SS-404" });
  });

  it("does not look anything up for a blank code", async () => {
    const res = await orderStatusResponse("   ");
    expect(findByCodeAsync).not.toHaveBeenCalled();
    expect((await res.json()).paid).toBe(false);
  });

  it("is never cached", async () => {
    findByCodeAsync.mockResolvedValue(order);
    expect((await orderStatusResponse("SS-1")).headers.get("cache-control")).toContain("no-store");
  });
});
