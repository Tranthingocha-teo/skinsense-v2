"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { OrderList } from "@/components/seller/order-list";
import { OrderDetailModal } from "@/components/seller/order-detail-modal";
import { SELLER_STEP_TO_SERVER, toSellerOrder, type ServerOrder } from "@/lib/seller-orders";
import { type Order, type OrderStatus } from "@skinsense/domain";

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      // The server returns only this shop's orders (scoped by the shop id of the signed-in account).
      const res = await fetch("/api/user/orders", { cache: "no-store" });
      const json = (await res.json()) as { ok?: boolean; orders?: ServerOrder[]; error?: string };
      if (!json.ok || !Array.isArray(json.orders)) throw new Error(json.error || "Không tải được đơn hàng.");
      setOrders(json.orders.map(toSellerOrder));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Không tải được đơn hàng.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleMoveOrder = async (order: Order, next: OrderStatus) => {
    const status = SELLER_STEP_TO_SERVER[next];
    if (!status) return;
    const res = await fetch("/api/user/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "update_status", orderCode: order.id, status }),
    });
    const json = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
    if (!res.ok || !json?.ok) {
      toast.error(json?.error || "Không cập nhật được đơn hàng.");
      return;
    }
    toast.success(`Đơn ${order.id} đã được cập nhật.`);
    await load();
  };

  const handleSelectOrder = (order: Order) => {
    setSelectedOrder(order);
    setDetailOpen(true);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Quản Lý Đơn Hàng</h1>
        <p className="text-sm text-muted-foreground pt-0.5">
          Theo dõi, xác nhận đơn hàng, cập nhật vận đơn và xử lý quy trình đóng gói giao hàng
        </p>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Đang tải đơn hàng...</p>
      ) : (
        <OrderList orders={orders} onViewOrderDetail={handleSelectOrder} onMoveOrder={handleMoveOrder} />
      )}

      <OrderDetailModal order={selectedOrder} open={detailOpen} onOpenChange={setDetailOpen} />
    </div>
  );
}
