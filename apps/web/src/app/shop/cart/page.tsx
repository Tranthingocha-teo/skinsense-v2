"use client";

import Link from "next/link";
import { ArrowLeft, Minus, Plus, ShoppingBag, Store, Trash2, Truck } from "lucide-react";
import { toast } from "sonner";
import { SafeProductImage } from "@/components/safe-product-image";
import { useCart, useLiveCoverImages } from "@/lib/cart";

function formatMoney(amount: number) {
  return new Intl.NumberFormat("vi-VN").format(amount) + "\u00A0₫";
}

export default function CartPage() {
  const { items, ready, count, total, setQuantity, removeItem, clear } = useCart();
  const coverOf = useLiveCoverImages();
  const savings = items.reduce(
    (acc, i) => acc + Math.max(0, i.originalPriceVnd - i.priceVnd) * i.quantity,
    0,
  );

  return (
    <div className="shop-page-surface min-h-screen bg-background text-foreground antialiased">
      <header className="shop-header-glass sticky top-0 z-40 border-b border-border">
        <div className="mx-auto flex max-w-[1100px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link
            href="/shop"
            className="flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-semibold text-primary transition"
          >
            <ArrowLeft className="size-3.5" />
            <span>Tiếp tục mua sắm</span>
          </Link>
          <h1 className="font-display text-xl font-medium sm:text-2xl">
            Giỏ hàng
            {count > 0 && <span className="ml-2 font-sans text-sm text-muted-foreground">({count} sản phẩm)</span>}
          </h1>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1100px] px-4 py-6 sm:px-6">
        {!ready ? null : items.length === 0 ? (
          <div className="mx-auto max-w-md space-y-4 rounded-3xl border border-border bg-card p-8 text-center shadow-md">
            <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <ShoppingBag className="size-7" />
            </div>
            <h2 className="font-display text-xl font-medium">Giỏ hàng đang trống</h2>
            <p className="text-sm text-muted-foreground">
              Thêm sản phẩm hợp với da bạn từ cửa hàng để bắt đầu.
            </p>
            <Link
              href="/shop"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground"
            >
              <ShoppingBag className="size-4" />
              <span>Đến cửa hàng</span>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
            <section className="space-y-3">
              {items.map((item) => (
                <article
                  key={item.key}
                  className="shop-product-card flex gap-3 rounded-2xl border border-border bg-card p-3 sm:gap-4 sm:p-4"
                >
                  <div className="size-24 shrink-0 overflow-hidden rounded-xl border border-border bg-surface-2 sm:size-28">
                    <SafeProductImage
                      src={coverOf(item.productId, item.coverImage)}
                      alt={item.name}
                      brand={item.brand}
                      category={item.category}
                      seed={item.productId}
                      className="size-full object-cover"
                    />
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-primary">
                        <Store className="size-3 shrink-0" />
                        <span className="truncate">{item.shopName || item.brand}</span>
                      </div>
                      <h2 className="line-clamp-2 text-sm font-semibold leading-snug">{item.name}</h2>
                      {item.variantName && (
                        <p className="text-xs text-muted-foreground">Phân loại: {item.variantName}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-display text-base font-semibold text-primary">
                          {formatMoney(item.priceVnd)}
                        </div>
                        {item.originalPriceVnd > item.priceVnd && (
                          <div className="text-[11px] text-muted-foreground line-through">
                            {formatMoney(item.originalPriceVnd)}
                          </div>
                        )}
                      </div>

                      <div className="flex min-h-11 items-center rounded-xl border border-border bg-background">
                        <button
                          type="button"
                          aria-label="Giảm số lượng"
                          onClick={() => setQuantity(item.key, item.quantity - 1)}
                          className="flex min-h-11 min-w-11 items-center justify-center text-muted-foreground transition hover:text-foreground"
                        >
                          <Minus className="size-3.5" />
                        </button>
                        <span className="px-3 text-sm font-semibold tabular-nums">{item.quantity}</span>
                        <button
                          type="button"
                          aria-label="Tăng số lượng"
                          onClick={() => setQuantity(item.key, item.quantity + 1)}
                          disabled={item.quantity >= item.maxStock}
                          className="flex min-h-11 min-w-11 items-center justify-center text-muted-foreground transition hover:text-foreground disabled:opacity-40"
                        >
                          <Plus className="size-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        href={`/shop/checkout?productId=${item.productId}&variant=${item.variantIndex}&quantity=${item.quantity}`}
                        className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground"
                      >
                        <ShoppingBag className="size-3.5" />
                        <span>Thanh toán sản phẩm này</span>
                      </Link>
                      <button
                        type="button"
                        aria-label="Xóa khỏi giỏ hàng"
                        title="Xóa khỏi giỏ hàng"
                        onClick={() => {
                          removeItem(item.key);
                          toast.info("Đã xóa sản phẩm khỏi giỏ hàng.");
                        }}
                        className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-destructive/30 bg-background text-destructive transition hover:bg-destructive/10"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}

              <button
                type="button"
                onClick={() => {
                  clear();
                  toast.info("Đã xóa toàn bộ giỏ hàng.");
                }}
                className="min-h-11 rounded-xl border border-border bg-card px-4 text-xs font-semibold text-muted-foreground transition hover:text-foreground"
              >
                Xóa tất cả
              </button>
            </section>

            <aside className="h-fit space-y-3 rounded-2xl border border-border bg-card p-5 lg:sticky lg:top-24">
              <h2 className="font-display text-lg font-medium">Tóm tắt đơn hàng</h2>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Tạm tính ({count} sản phẩm)</span>
                <span className="font-semibold">{formatMoney(total)}</span>
              </div>
              {savings > 0 && (
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Bạn tiết kiệm</span>
                  <span className="font-semibold text-success">{formatMoney(savings)}</span>
                </div>
              )}
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <Truck className="size-4 text-success" />
                  Vận chuyển
                </span>
                <span className="font-semibold text-success">Miễn phí</span>
              </div>
              <div className="flex items-baseline justify-between border-t border-border pt-3">
                <span className="text-sm font-semibold">Tổng cộng</span>
                <span className="font-display text-2xl font-semibold text-primary">{formatMoney(total)}</span>
              </div>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}