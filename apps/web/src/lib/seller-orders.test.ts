import { describe, expect, it } from "vitest";
import { SELLER_STEP_TO_SERVER, toSellerOrder, type ServerOrder } from "./seller-orders";

const order: ServerOrder = {
  id: "ORD-1",
  orderCode: "SS-123456",
  customerName: "Minh",
  customerPhone: "0900000000",
  shippingAddress: "Q1 HCM",
  totalAmount: 500000,
  status: "delivering",
  paymentMethod: "momo",
  paymentStatus: "paid",
  shopName: "Hana Clinic Store",
  carrier: "Giao nhanh",
  items: [
    { id: "p1", name: "Serum A", price: 200000, quantity: 2, image: "a.png" },
    { id: "p2", name: "Kem B", price: 100000, quantity: 1 },
  ],
  createdAt: "2026-12-29T00:00:00.000Z",
};

describe("toSellerOrder", () => {
  it("keys the row by order code and sums the items", () => {
    const row = toSellerOrder(order);
    expect(row.id).toBe("SS-123456");
    expect(row.productName).toBe("Serum A (+1 sản phẩm khác)");
    expect(row.quantity).toBe(3);
    expect(row.totalVnd).toBe(500000);
    expect(row.customerAddress).toBe("Q1 HCM");
  });

  it("maps server statuses to the seller screen and splits the 8% fee", () => {
    expect(toSellerOrder(order).status).toBe("shipping");
    expect(toSellerOrder({ ...order, status: "delivered" }).status).toBe("completed");
    const row = toSellerOrder(order);
    expect(row.platformFeeVnd).toBe(40000);
    expect(row.shopEarningsVnd).toBe(460000);
  });

  it("survives an order with no items", () => {
    expect(toSellerOrder({ ...order, items: [] }).quantity).toBe(1);
  });

  it("sends only the steps a shop may take", () => {
    expect(SELLER_STEP_TO_SERVER.processing).toBe("processing");
    expect(SELLER_STEP_TO_SERVER.shipping).toBe("delivering");
    expect(SELLER_STEP_TO_SERVER.completed).toBeUndefined();
  });
});
