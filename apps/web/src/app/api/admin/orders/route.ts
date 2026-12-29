import { NextResponse } from "next/server";
import { requireRoleActor } from "@/lib/session-auth";
import { ordersStore, type OrderStatus } from "@/lib/orders-store";

export const dynamic = "force-dynamic";
export const revalidate = 0;

/** Platform commission on an order. */
const COMMISSION_RATE = 0.08;

export interface AdminOrderItem {
  id: string;
  orderCode: string;
  customerName: string;
  shopName: string;
  totalAmount: number;
  commission: number;
  status: OrderStatus;
  paymentStatus: "unpaid" | "paid";
  paymentMethod: string;
  createdAt: string;
}

// The console used to read its own sample file (admin/admin_orders_registry.json, four made-up
// orders) instead of the orders customers place, so the admin never saw a real order and a status
// change there touched nothing. The console now reads the one orders store. It cannot change an
// order: confirming and shipping belongs to the shop that sells it (POST /api/user/orders).
export async function GET(request: Request) {
  const auth = await requireRoleActor(request, ["admin"]);
  if (!auth.ok) return auth.response;

  try {
    const orders: AdminOrderItem[] = (await ordersStore.getAllAsync())
      .map((o) => ({
        id: o.id,
        orderCode: o.orderCode,
        customerName: o.customerName,
        shopName: o.shopName,
        totalAmount: o.totalAmount,
        commission: Math.round(o.totalAmount * COMMISSION_RATE),
        status: o.status,
        paymentStatus: o.paymentStatus,
        paymentMethod: o.paymentMethod,
        createdAt: o.createdAt,
      }))
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    return NextResponse.json({ ok: true, orders });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err instanceof Error ? err.message : "Không tải được đơn hàng." }, { status: 503 });
  }
}
