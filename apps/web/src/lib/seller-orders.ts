import { formatVnd, type Order, type OrderStatus } from "@skinsense/domain";

/** An order as /api/user/orders returns it for a shop (lib/orders-store.ts BackendOrder). */
export interface ServerOrder {
  id: string;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  shippingAddress: string;
  totalAmount: number;
  status: "pending" | "processing" | "delivering" | "delivered" | "cancelled";
  paymentMethod: "momo" | "cod" | "vietqr" | "card";
  paymentStatus: "unpaid" | "paid";
  shopName: string;
  carrier: string;
  items: Array<{ id: string; name: string; price: number; quantity: number; image?: string }>;
  createdAt: string;
}

const PLATFORM_FEE_RATE = 0.08; // same rate as /api/admin/orders

const STATUS_TO_SELLER: Record<ServerOrder["status"], OrderStatus> = {
  pending: "pending",
  processing: "processing",
  delivering: "shipping",
  delivered: "completed",
  cancelled: "cancelled",
};

/** The server status for each step a shop may take from the seller screen. */
export const SELLER_STEP_TO_SERVER: Partial<Record<OrderStatus, ServerOrder["status"]>> = {
  processing: "processing",
  shipping: "delivering",
  cancelled: "cancelled",
};

/** One row of the seller order list; `id` is the order code, which the update API takes. */
export function toSellerOrder(o: ServerOrder): Order {
  const first = o.items[0];
  const extra = o.items.length - 1;
  const fee = Math.round(o.totalAmount * PLATFORM_FEE_RATE);
  return {
    id: o.orderCode,
    shopId: o.shopName,
    shopName: o.shopName,
    productId: first?.id ?? "",
    productName: first ? (extra > 0 ? `${first.name} (+${extra} sản phẩm khác)` : first.name) : "Đơn hàng",
    productImage: first?.image ?? "",
    priceVnd: first?.price ?? o.totalAmount,
    quantity: o.items.reduce((sum, i) => sum + i.quantity, 0) || 1,
    totalVnd: o.totalAmount,
    totalFormatted: formatVnd(o.totalAmount),
    customerName: o.customerName,
    customerPhone: o.customerPhone,
    customerAddress: o.shippingAddress,
    paymentMethod: o.paymentMethod === "cod" ? "cod" : "vietqr",
    status: STATUS_TO_SELLER[o.status],
    shippingProvider: o.carrier,
    shopEarningsVnd: o.totalAmount - fee,
    platformFeeVnd: fee,
    createdAt: o.createdAt,
  };
}
