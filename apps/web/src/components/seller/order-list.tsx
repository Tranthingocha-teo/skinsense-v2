"use client";

import { useState } from "react";
import { Search, Eye, Send } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatVnd, validateOrderStatusTransition, type Order, type OrderStatus } from "@skinsense/domain";
import { SafeProductImage } from "@/components/safe-product-image";

const STATUS_TABS: { id: OrderStatus | "all"; label: string }[] = [
  { id: "all", label: "Tất cả đơn hàng" },
  { id: "pending", label: "Chờ xác nhận" },
  { id: "processing", label: "Đang xử lý / Đóng gói" },
  { id: "shipping", label: "Đang giao hàng" },
  { id: "completed", label: "Hoàn thành" },
  { id: "cancelled", label: "Đã hủy" },
];

export function OrderList({
  orders,
  onViewOrderDetail,
  onMoveOrder,
}: {
  orders: Order[];
  onViewOrderDetail?: (order: Order) => void;
  /** Saves a status step on the server; the parent reloads the orders afterwards. */
  onMoveOrder: (order: Order, next: OrderStatus) => void | Promise<void>;
}) {
  const [activeTab, setActiveTab] = useState<OrderStatus | "all">("all");
  const [search, setSearch] = useState("");

  const filtered = orders.filter((o) => {
    const matchesTab = activeTab === "all" || o.status === activeTab;
    const matchesSearch =
      o.id.toLowerCase().includes(search.toLowerCase()) ||
      o.customerName.toLowerCase().includes(search.toLowerCase()) ||
      o.productName.toLowerCase().includes(search.toLowerCase());
    return matchesTab && matchesSearch;
  });

  function moveOrder(order: Order, next: OrderStatus) {
    if (!validateOrderStatusTransition(order.status, next).allowed) return;
    void onMoveOrder(order, next);
  }

  return (
    <div className="space-y-4">
      {/* Tabs & Search */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b flex-1">
          {STATUS_TABS.map((tab) => (
            <Button
              key={tab.id}
              variant={activeTab === tab.id ? "default" : "ghost"}
              size="sm"
              onClick={() => setActiveTab(tab.id)}
              className={activeTab === tab.id ? "bg-emerald-600 text-white font-medium text-xs shrink-0" : "text-xs shrink-0 text-muted-foreground"}
            >
              {tab.label}
            </Button>
          ))}
        </div>

        <div className="relative w-full sm:w-64 shrink-0">
          <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Mã đơn hàng, tên khách..."
            className="pl-9 text-xs"
          />
        </div>
      </div>

      {/* Orders Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead>Mã Đơn & Ngày Đặt</TableHead>
              <TableHead>Khách Hàng</TableHead>
              <TableHead>Sản Phẩm Mua</TableHead>
              <TableHead className="text-right">Tổng Tiền (VND)</TableHead>
              <TableHead className="text-center">Thanh Toán</TableHead>
              <TableHead className="text-center">Trạng Thái</TableHead>
              <TableHead className="text-right">Thao Tác</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                  Không có đơn hàng nào trong danh mục này.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((order) => (
                <TableRow key={order.id}>
                  <TableCell className="font-medium">
                    <p className="font-semibold text-xs text-foreground">{order.id}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {new Date(order.createdAt).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}
                    </p>
                  </TableCell>
                  <TableCell>
                    <p className="font-medium text-xs text-foreground">{order.customerName}</p>
                    <p className="text-[11px] text-muted-foreground">{order.customerPhone}</p>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <SafeProductImage src={order.productImage} alt={order.productName} seed={order.productId} className="size-9 rounded object-cover border shrink-0" />
                      <div>
                        <p className="text-xs font-medium line-clamp-1">{order.productName}</p>
                        <p className="text-[11px] text-muted-foreground">x{order.quantity}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-semibold text-emerald-600 text-xs">
                    {formatVnd(order.totalVnd)}
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge variant="outline" className="text-[10px] uppercase">
                      {order.paymentMethod === "vietqr" ? "VietQR (Đã chuyển)" : "COD"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge
                      variant="outline"
                      className={
                        order.status === "completed"
                          ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-[11px]"
                          : order.status === "shipping"
                          ? "bg-blue-500/10 text-blue-600 border-blue-500/20 text-[11px]"
                          : order.status === "processing"
                          ? "bg-purple-500/10 text-purple-600 border-purple-500/20 text-[11px]"
                          : "bg-amber-500/10 text-amber-600 border-amber-500/20 text-[11px]"
                      }
                    >
                      {order.status === "pending"
                        ? "Chờ xác nhận"
                        : order.status === "processing"
                        ? "Đang chuẩn bị"
                        : order.status === "shipping"
                        ? "Đang giao"
                        : order.status === "completed"
                        ? "Hoàn thành"
                        : "Đã hủy"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {order.status === "pending" && (
                        <Button
                          size="sm"
                          onClick={() => moveOrder(order, "processing")}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-8 px-2.5"
                        >
                          Xác nhận
                        </Button>
                      )}
                      {order.status === "processing" && (
                        <Button
                          size="sm"
                          onClick={() => moveOrder(order, "shipping")}
                          className="bg-blue-600 hover:bg-blue-700 text-white text-xs h-8 px-2.5 gap-1"
                        >
                          <Send className="size-3" />
                          <span>Giao hàng</span>
                        </Button>
                      )}
                      {(order.status === "pending" || order.status === "processing") && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => moveOrder(order, "cancelled")}
                          className="text-xs h-8 px-2.5 text-amber-700 border-amber-600/30"
                        >
                          Hủy
                        </Button>
                      )}
                      {onViewOrderDetail && (
                        <Button variant="ghost" size="icon" className="h-8 size-8" onClick={() => onViewOrderDetail(order)}>
                          <Eye className="size-4 text-muted-foreground" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
