import {
  formatVnd,
  generateVietQrPayload,
  getProductById,
  type Order,
  type PaymentMethod,
  type Product,
  type Shop,
} from '@skinsense/domain';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import {
  AlertTriangle,
  BadgeCheck,
  CheckCircle2,
  ChevronLeft,
  Copy,
  CreditCard,
  MapPin,
  MessageSquare,
  Minus,
  Phone,
  Package,
  Plus,
  QrCode,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Truck,
  User,
  X,
} from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BuyerOrdersModal } from '@/components/buyer-orders';
import { ShopChatModal } from '@/components/shop-chat-modal';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import {
  createOrder,
  getStoreProductById,
  loadProductShopVendors,
  type ProductShopVendor,
  type StoreProduct,
} from '@/lib/marketplace';
import { apiJson, getAccessToken } from '@/lib/api';
import { InitialsAvatar, ProductImage, QrImage } from '@/components/artwork';

export function MarketProductShops({ productId }: { productId: string }) {
  const router = useRouter();
  const { top, bottom } = useSafeAreaInsets();

  const [product, setProduct] = useState<StoreProduct | Product | undefined>(
    getProductById(productId),
  );
  const [vendors, setVendors] = useState<ProductShopVendor[]>([]);
  const [selectedVendor, setSelectedVendor] = useState<ProductShopVendor | null>(null);
  const [loading, setLoading] = useState(true);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'official' | 'cheap' | 'fast'>('all');
  const [viewingShopModal, setViewingShopModal] = useState<Shop | null>(null);

  // Form states
  const [quantity, setQuantity] = useState(1);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [note, setNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [submitting, setSubmitting] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);
  const [showOrdersModal, setShowOrdersModal] = useState(false);
  const [showChatModal, setShowChatModal] = useState(false);
  const [tempOrderMemo] = useState(
    () => `SS${productId.slice(0, 6).toUpperCase()}${Date.now().toString().slice(-4)}`,
  );

  useEffect(() => {
    async function init() {
      const [p, vendorList] = await Promise.all([
        getStoreProductById(productId),
        loadProductShopVendors(productId),
      ]);
      if (p) {
        setProduct(p);
      }
      setVendors(vendorList);
      if (vendorList.length > 0) {
        // Default to first official shop, or first available shop
        const official = vendorList.find((v) => v.shop.isOfficial) || vendorList[0];
        setSelectedVendor(official);
      }
      setLoading(false);
    }
    void init();
  }, [productId]);

  // Filtered & Sorted Vendors like Shopee
  const filteredVendors = useMemo(() => {
    let list = [...vendors];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (v) =>
          v.shop.shopName.toLowerCase().includes(q) ||
          v.shop.address.toLowerCase().includes(q) ||
          v.shop.ownerName.toLowerCase().includes(q),
      );
    }

    if (filterType === 'official') {
      list = list.filter((v) => v.shop.isOfficial);
    } else if (filterType === 'cheap') {
      list.sort((a, b) => a.priceVnd - b.priceVnd);
    } else if (filterType === 'fast') {
      list.sort((a, b) => (a.deliveryTime.includes('24h') ? -1 : 1));
    }

    return list;
  }, [vendors, searchQuery, filterType]);

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator size="large" color="#4ade80" />
      </View>
    );
  }

  if (!product) {
    return (
      <View className="flex-1 items-center justify-center p-6 bg-background">
        <Icon as={AlertTriangle} size={40} className="text-warning mb-3" />
        <Text className="text-center text-lg font-medium">Không tìm thấy sản phẩm</Text>
        <Pressable
          role="button"
          onPress={() => router.back()}
          className="mt-4 rounded-control bg-primary px-5 py-2.5"
        >
          <Text className="font-medium text-primary-foreground">Quay lại</Text>
        </Pressable>
      </View>
    );
  }

  const activeUnitPrice = selectedVendor ? selectedVendor.priceVnd : product.priceVnd;
  const totalAmount = activeUnitPrice * quantity;
  const qrPayload = generateVietQrPayload({
    amount: totalAmount,
    memo: tempOrderMemo,
  });

  async function handleConfirmOrder() {
    if (!product) return;
    if (!customerName.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập họ và tên người nhận hàng');
      return;
    }
    if (!customerPhone.trim() || customerPhone.trim().length < 9) {
      Alert.alert('Số điện thoại không hợp lệ', 'Vui lòng nhập số điện thoại liên hệ chính xác');
      return;
    }
    if (!customerAddress.trim()) {
      Alert.alert('Thiếu địa chỉ', 'Vui lòng nhập địa chỉ nhận hàng chi tiết');
      return;
    }

    setSubmitting(true);
    try {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      const chosenShop = selectedVendor?.shop;
      const remoteCode =
        paymentMethod === 'vietqr'
          ? tempOrderMemo
          : `SS-${Math.floor(100000 + Math.random() * 900000)}`;
      const token = await getAccessToken().catch(() => null);
      if (!token) {
        Alert.alert('Cần đăng nhập', 'Vui lòng đăng nhập để đặt hàng. Đơn chưa được gửi tới shop.');
        return;
      }
      const res = await apiJson<{ ok?: boolean; error?: string }>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          orderCode: remoteCode,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          shippingAddress: customerAddress.trim(),
          totalAmount,
          paymentMethod,
          shopName: chosenShop?.shopName || 'SkinSense Official',
          brand: product.brand,
          items: [
            {
              id: product.id,
              name: product.name,
              price: activeUnitPrice,
              quantity,
              image: product.imageUrl ?? '',
            },
          ],
        }),
      });
      if (!res.ok) {
        Alert.alert(
          res.status === 401 ? 'Cần đăng nhập' : 'Lỗi đặt hàng',
          res.data?.error || 'Không thể lưu đơn hàng lên hệ thống. Vui lòng thử lại.',
        );
        return;
      }


      const newOrder = await createOrder({
        shopId: chosenShop?.id,
        shopName: chosenShop?.shopName,
        productId: product.id,
        productName: product.name,
        productImage: product.imageUrl ?? '',
        priceVnd: activeUnitPrice,
        quantity,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerAddress: customerAddress.trim(),
        note: note.trim() || undefined,
        paymentMethod,
      });

      setPlacedOrder(
        token
          ? { ...newOrder, id: remoteCode, trackingCode: remoteCode }
          : newOrder,
      );
    } catch {
      Alert.alert('Lỗi', 'Không thể hoàn tất đơn hàng. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: top, paddingBottom: bottom }}>
      {/* Header */}
      <View className="flex-row items-center justify-between border-b border-border/40 px-4 py-3 bg-background">
        <Pressable
          role="button"
          accessibilityLabel="Quay lại"
          onPress={() => router.back()}
          className="size-9 items-center justify-center rounded-pill border border-border/40 bg-surface-1 active:scale-[0.98] active:bg-surface-2"
        >
          <Icon as={ChevronLeft} size={20} className="text-foreground" />
        </Pressable>
        <View className="items-center">
          <Text className="font-display text-[17px] font-semibold text-foreground tracking-tight">
            Đặt Mua Chính Hãng SkinSense
          </Text>
          <Text className="text-[11.5px] text-muted-foreground">
            Boutique phân phối chính ngạch & Hệ thống đối tác
          </Text>
        </View>
        <View className="flex-row items-center gap-1.5">
          <Pressable
            role="button"
            accessibilityLabel="Chat với Shop"
            onPress={() => setShowChatModal(true)}
            className="flex-row items-center gap-1 rounded-pill bg-surface-2 px-2.5 py-1.5 border border-border/60"
          >
            <Icon as={MessageSquare} size={13} className="text-primary" />
            <Text className="text-[11px] font-semibold text-foreground">Hỏi Shop</Text>
          </Pressable>
          <Pressable
            role="button"
            accessibilityLabel="Đơn mua của tôi"
            onPress={() => setShowOrdersModal(true)}
            className="flex-row items-center gap-1 rounded-pill bg-surface-2 px-2.5 py-1.5 active:scale-[0.98] active:bg-surface-3 border border-border/60"
          >
            <Icon as={Package} size={14} className="text-primary" />
            <Text className="text-[11px] font-semibold text-foreground">Đơn mua</Text>
          </Pressable>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 16, paddingBottom: 120, gap: 16 }}
      >
        {/* Product Summary Card */}
        <View className="rounded-card border border-border/80 bg-card p-4 gap-3.5">
          <View className="flex-row gap-3.5">
            <ProductImage uri={product.imageUrl} name={product.name} brand={product.brand} category={product.category} seed={product.id} className="size-20 rounded-control border border-border/60" />
            <View className="flex-1 justify-center gap-1">
              <View className="flex-row items-center gap-1.5">
                <Text className="text-[11px] font-semibold text-primary uppercase tracking-[0.12em]">
                  {product.brand}
                </Text>
                <Icon as={BadgeCheck} size={13} className="text-primary" />
              </View>
              <Text className="text-[15px] font-medium text-foreground leading-5" numberOfLines={2}>
                {product.name}
              </Text>
              <View className="flex-row items-baseline gap-2 pt-0.5">
                <Text className="font-display text-[18px] font-bold text-primary">
                  {formatVnd(activeUnitPrice)}
                </Text>
                {selectedVendor && selectedVendor.priceVnd < product.priceVnd && (
                  <Text className="text-[12.5px] text-muted-foreground line-through">
                    {formatVnd(product.priceVnd)}
                  </Text>
                )}
              </View>
            </View>
          </View>

          {/* Guarantee Badges */}
          <View className="flex-row flex-wrap gap-2 pt-2.5 border-t border-border/50">
            <View className="flex-row items-center gap-1.5 bg-success/10 border border-success/20 px-2.5 py-1 rounded-pill">
              <Icon as={ShieldCheck} size={12} className="text-success" />
              <Text className="text-[11px] font-semibold text-success">100% Chính Hãng</Text>
            </View>
            <View className="flex-row items-center gap-1.5 bg-primary/10 border border-primary/20 px-2.5 py-1 rounded-pill">
              <Icon as={Truck} size={12} className="text-primary" />
              <Text className="text-[11px] font-semibold text-primary">Giao nhanh</Text>
            </View>
            <View className="flex-row items-center gap-1.5 bg-surface-2 border border-border/40 px-2.5 py-1 rounded-pill">
              <Icon as={CheckCircle2} size={12} className="text-muted-foreground" />
              <Text className="text-[11px] text-muted-foreground">Dược sĩ đồng hành</Text>
            </View>
          </View>
        </View>

        {/* =========================================================================
            MULTI-VENDOR SHOP SELECTION (CHUẨN SHOPEE)
            ========================================================================= */}
        <View className="rounded-card border border-border bg-card p-4 gap-3.5">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <View className="size-7 items-center justify-center rounded-pill bg-primary/10">
                <Icon as={Store} size={15} className="text-primary" />
              </View>
              <View>
                <Text className="text-[15px] font-semibold text-foreground">
                  Gian Hàng Đang Bán ({filteredVendors.length})
                </Text>
                <Text className="text-[11.5px] text-muted-foreground">
                  Chọn shop có giá tốt nhất hoặc gần bạn
                </Text>
              </View>
            </View>
            {selectedVendor && (
              <View className="rounded-pill bg-primary/10 px-2.5 py-0.5">
                <Text className="text-[11px] font-semibold text-primary">
                  Đã chọn: {selectedVendor.shop.shopName.split(' ')[0]}
                </Text>
              </View>
            )}
          </View>

          {/* Search Shops Input */}
          <View className="min-h-11 flex-row items-center gap-2 rounded-control border border-border bg-surface-1 px-3 py-1.5">
            <Icon as={Search} size={15} className="text-muted-foreground" />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Tìm kiếm shop, khu vực kho (Hà Nội, HCM)..."
              placeholderTextColor="#596B65"
              className="flex-1 py-1 text-[13.5px] text-foreground"
            />
            {searchQuery.length > 0 && (
              <Pressable role="button" onPress={() => setSearchQuery('')}>
                <Icon as={X} size={14} className="text-muted-foreground" />
              </Pressable>
            )}
          </View>

          {/* Filter Chips */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            <Pressable
              role="button"
              onPress={() => setFilterType('all')}
              className={`rounded-pill px-3 py-1.5 border ${
                filterType === 'all'
                  ? 'bg-primary border-primary'
                  : 'bg-surface-2 border-border'
              }`}
            >
              <Text
                className={`text-[12px] font-medium ${
                  filterType === 'all' ? 'text-primary-foreground font-semibold' : 'text-foreground'
                }`}
              >
                Tất cả Shop ({vendors.length})
              </Text>
            </Pressable>

            <Pressable
              role="button"
              onPress={() => setFilterType('official')}
              className={`flex-row items-center gap-1 rounded-pill px-3 py-1.5 border ${
                filterType === 'official'
                  ? 'bg-primary border-primary'
                  : 'bg-surface-2 border-border'
              }`}
            >
              <Icon
                as={BadgeCheck}
                size={12}
                className={filterType === 'official' ? 'text-primary-foreground' : 'text-primary'}
              />
              <Text
                className={`text-[12px] font-medium ${
                  filterType === 'official' ? 'text-primary-foreground font-semibold' : 'text-foreground'
                }`}
              >
                Chính Hãng Mall
              </Text>
            </Pressable>

            <Pressable
              role="button"
              onPress={() => setFilterType('cheap')}
              className={`rounded-pill px-3 py-1.5 border ${
                filterType === 'cheap'
                  ? 'bg-primary border-primary'
                  : 'bg-surface-2 border-border'
              }`}
            >
              <Text
                className={`text-[12px] font-medium ${
                  filterType === 'cheap' ? 'text-primary-foreground font-semibold' : 'text-foreground'
                }`}
              >
                Giá Rẻ Nhất
              </Text>
            </Pressable>

            <Pressable
              role="button"
              onPress={() => setFilterType('fast')}
              className={`rounded-pill px-3 py-1.5 border ${
                filterType === 'fast'
                  ? 'bg-primary border-primary'
                  : 'bg-surface-2 border-border'
              }`}
            >
              <Text
                className={`text-[12px] font-medium ${
                  filterType === 'fast' ? 'text-primary-foreground font-semibold' : 'text-foreground'
                }`}
              >
                Giao Nhanh 24h
              </Text>
            </Pressable>
          </ScrollView>

          {/* Vendors Cards List */}
          <View className="gap-3 pt-1">
            {filteredVendors.length === 0 ? (
              <View className="items-center py-6 gap-2">
                <Text className="text-sm text-muted-foreground">Không tìm thấy gian hàng phù hợp</Text>
                <Pressable
                  role="button"
                  onPress={() => {
                    setSearchQuery('');
                    setFilterType('all');
                  }}
                >
                  <Text className="text-xs text-primary font-medium">Đặt lại bộ lọc</Text>
                </Pressable>
              </View>
            ) : (
              filteredVendors.map((vendor) => {
                const isSelected = selectedVendor?.shop.id === vendor.shop.id;
                return (
                  <View
                    key={vendor.listingId}
                    className={`rounded-control border p-3.5 gap-2.5 ${
                      isSelected
                        ? 'border-primary/50 bg-primary/10 shadow-sm'
                        : 'border-border/70 bg-surface-1'
                    }`}
                  >
                    {/* Shop Info Row */}
                    <View className="flex-row items-center justify-between">
                      <View className="flex-row items-center gap-2.5 flex-1 pr-2">
                        <InitialsAvatar uri={vendor.shop.avatarUrl} name={vendor.shop.shopName} seed={vendor.shop.id} size={40} />
                        <View className="flex-1">
                          <View className="flex-row items-center gap-1.5 flex-wrap">
                            <Text className="text-[13.5px] font-bold text-foreground" numberOfLines={1}>
                              {vendor.shop.shopName}
                            </Text>
                            {vendor.shop.isOfficial ? (
                              <View className="rounded-pill bg-primary/15 border border-primary/25 px-2 py-0.5">
                                <Text className="text-[9.5px] font-bold text-primary uppercase tracking-wider">
                                  Boutique Mall
                                </Text>
                              </View>
                            ) : (
                              <View className="rounded-pill bg-blue-500/15 border border-blue-500/25 px-2 py-0.5">
                                <Text className="text-[9.5px] font-bold text-blue-400 uppercase tracking-wider">
                                  Shop Yêu Thích
                                </Text>
                              </View>
                            )}
                          </View>
                          <View className="flex-row items-center gap-2 mt-0.5">
                            <View className="flex-row items-center gap-0.5">
                              <Icon as={Star} size={11} className="text-amber-400 fill-amber-400" />
                              <Text className="text-[11.5px] font-semibold text-foreground">
                                {vendor.shop.rating}
                              </Text>
                            </View>
                            <Text className="text-[11px] text-muted-foreground">
                              ({vendor.shop.reviewCount} đánh giá)
                            </Text>
                          </View>
                        </View>
                      </View>

                      {/* Shop Price */}
                      <View className="items-end">
                        <Text className="font-display text-[16px] font-bold text-primary">
                          {vendor.priceFormatted}
                        </Text>
                        <Text className="text-[10.5px] text-muted-foreground">
                          Kho: {vendor.shop.address.includes('Hà Nội') ? 'Hà Nội' : 'TP.HCM'}
                        </Text>
                      </View>
                    </View>

                    {/* Delivery & Stock badges */}
                    <View className="flex-row items-center justify-between pt-1 border-t border-border/50">
                      <View className="flex-row items-center gap-1.5">
                        <Icon as={Truck} size={12} className="text-primary" />
                        <Text className="text-[11.5px] text-muted-foreground">
                          {vendor.deliveryTime}
                        </Text>
                      </View>
                      <Text className="text-[11px] text-muted-foreground">
                        Sẵn hàng: <Text className="font-semibold text-foreground">{vendor.stock}</Text>
                      </Text>
                    </View>

                    {/* Action Buttons: Xem Shop & Chọn Mua */}
                    <View className="flex-row items-center gap-2 pt-1">
                      <Pressable
                        role="button"
                        onPress={() => {
                          void Haptics.selectionAsync().catch(() => {});
                          setViewingShopModal(vendor.shop);
                        }}
                        className="flex-1 h-9 flex-row items-center justify-center gap-1.5 rounded-control border border-border/80 bg-card active:scale-[0.98] active:bg-surface-2"
                      >
                        <Icon as={Store} size={13} className="text-foreground" />
                        <Text className="text-[12px] font-medium text-foreground">
                          Xem Shop
                        </Text>
                      </Pressable>

                      <Pressable
                        role="button"
                        onPress={() => {
                          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                          setSelectedVendor(vendor);
                        }}
                        className={`flex-[1.5] h-9 flex-row items-center justify-center gap-1.5 rounded-control active:scale-[0.98] ${
                          isSelected
                            ? 'bg-success text-success-foreground'
                            : 'bg-primary text-primary-foreground'
                        }`}
                      >
                        <Icon
                          as={isSelected ? CheckCircle2 : ShoppingBag}
                          size={14}
                          className="text-white"
                        />
                        <Text className="text-[13px] font-semibold text-white">
                          {isSelected ? 'Đã Chọn Shop Này' : 'Chọn Mua Từ Shop'}
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                );
              })
            )}
          </View>
        </View>

        {/* =========================================================================
            ORDER FORM FOR SELECTED SHOP
            ========================================================================= */}
        <View className="rounded-card border border-border bg-card p-4 gap-3">
          <View className="flex-row items-center justify-between pb-2 border-b border-border">
            <View>
              <Text className="text-[15px] font-semibold text-foreground">
                Thông tin nhận hàng
              </Text>
              {selectedVendor && (
                <Text className="text-[12px] text-primary font-medium">
                  Mua trực tiếp từ: {selectedVendor.shop.shopName}
                </Text>
              )}
            </View>

            {/* Quantity Selector */}
            <View className="flex-row items-center gap-2 bg-surface-2 rounded-control px-2 py-1 border border-border">
              <Pressable
                role="button"
                accessibilityLabel="Giảm số lượng"
                onPress={() => setQuantity((q) => Math.max(1, q - 1))}
                className="size-11 items-center justify-center rounded-pill bg-card active:opacity-70"
              >
                <Icon as={Minus} size={14} className="text-foreground" />
              </Pressable>
              <Text className="text-[14px] font-bold text-foreground w-5 text-center">
                {quantity}
              </Text>
              <Pressable
                role="button"
                accessibilityLabel="Tăng số lượng"
                onPress={() => setQuantity((q) => q + 1)}
                className="size-11 items-center justify-center rounded-pill bg-card active:opacity-70"
              >
                <Icon as={Plus} size={14} className="text-foreground" />
              </Pressable>
            </View>
          </View>

          <View className="gap-1.5">
            <Text className="text-[12.5px] font-medium text-muted-foreground">
              Số lượng mua
            </Text>
            <View className="flex-row items-center justify-between bg-surface-1 px-3 py-2 rounded-control border border-border">
              <Text className="text-[13px] text-muted-foreground">Đơn giá áp dụng của Shop:</Text>
              <Text className="text-[14px] font-bold text-primary">
                {formatVnd(activeUnitPrice)} / hộp
              </Text>
            </View>
          </View>

          <View className="gap-1.5">
            <Text className="text-[12.5px] font-medium text-muted-foreground">
              Họ và tên người nhận <Text className="text-destructive">*</Text>
            </Text>
            <TextInput
              value={customerName}
              onChangeText={setCustomerName}
              placeholder="Ví dụ: Trần Thị Ngọc Hà"
              placeholderTextColor="#596B65"
              className="h-11 rounded-control border border-border bg-surface-1 px-3 text-[14px] text-foreground"
            />
          </View>

          <View className="gap-1.5">
            <Text className="text-[12.5px] font-medium text-muted-foreground">
              Số điện thoại liên hệ <Text className="text-destructive">*</Text>
            </Text>
            <TextInput
              value={customerPhone}
              onChangeText={setCustomerPhone}
              placeholder="Ví dụ: 0912345678"
              placeholderTextColor="#596B65"
              keyboardType="phone-pad"
              className="h-11 rounded-control border border-border bg-surface-1 px-3 text-[14px] text-foreground"
            />
          </View>

          <View className="gap-1.5">
            <Text className="text-[12.5px] font-medium text-muted-foreground">
              Địa chỉ giao hàng chi tiết <Text className="text-destructive">*</Text>
            </Text>
            <TextInput
              value={customerAddress}
              onChangeText={setCustomerAddress}
              placeholder="Số nhà, tên đường, phường/xã, quận/huyện, tỉnh/thành"
              placeholderTextColor="#596B65"
              multiline
              numberOfLines={2}
              className="min-h-[72px] rounded-control border border-border bg-surface-1 px-3 py-2 text-[14px] text-foreground"
            />
          </View>

          <View className="gap-1.5">
            <Text className="text-[12.5px] font-medium text-muted-foreground">
              Ghi chú cho gian hàng (tuỳ chọn)
            </Text>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="Thời gian nhận hàng hoặc lưu ý về tình trạng da..."
              placeholderTextColor="#596B65"
              className="h-11 rounded-control border border-border bg-surface-1 px-3 text-[14px] text-foreground"
            />
          </View>
        </View>

        {/* Payment Methods */}
        <View className="rounded-card border border-border bg-card p-4 gap-3">
          <Text className="font-display text-[18px] font-medium text-foreground">
            Phương thức thanh toán
          </Text>

          {/* COD Option */}
          <Pressable
            role="radio"
            aria-checked={paymentMethod === 'cod'}
            onPress={() => {
              void Haptics.selectionAsync().catch(() => {});
              setPaymentMethod('cod');
            }}
            className={`min-h-[68px] flex-row items-center justify-between rounded-control border p-3 ${
              paymentMethod === 'cod'
                ? 'border-primary bg-primary/10'
                : 'border-border bg-surface-1'
            }`}
          >
            <View className="flex-row items-center gap-3">
              <View className="size-9 items-center justify-center rounded-pill bg-success/20">
                <Icon as={CreditCard} size={18} className="text-success" />
              </View>
              <View>
                <Text className="text-[14px] font-medium text-foreground">
                  Thanh toán khi nhận hàng (COD)
                </Text>
                <Text className="text-[12px] text-muted-foreground">
                  Kiểm tra hàng chính hãng trước khi thanh toán cho shipper
                </Text>
              </View>
            </View>
            <View
              className={`size-5 rounded-pill border items-center justify-center ${
                paymentMethod === 'cod' ? 'border-primary bg-primary' : 'border-muted-foreground'
              }`}
            >
              {paymentMethod === 'cod' && (
                <View className="size-2 rounded-pill bg-primary-foreground" />
              )}
            </View>
          </Pressable>

          {/* VietQR Option */}
          <Pressable
            role="radio"
            aria-checked={paymentMethod === 'vietqr'}
            onPress={() => {
              void Haptics.selectionAsync().catch(() => {});
              setPaymentMethod('vietqr');
            }}
            className={`min-h-[68px] flex-row items-center justify-between rounded-control border p-3 ${
              paymentMethod === 'vietqr'
                ? 'border-primary bg-primary/10'
                : 'border-border bg-surface-1'
            }`}
          >
            <View className="flex-row items-center gap-3">
              <View className="size-9 items-center justify-center rounded-pill bg-primary/20">
                <Icon as={QrCode} size={18} className="text-primary" />
              </View>
              <View>
                <Text className="text-[14px] font-medium text-foreground">
                  Chuyển khoản VietQR tức thì (24/7)
                </Text>
                <Text className="text-[12px] text-muted-foreground">
                  Miễn phí giao dịch qua app mọi ngân hàng Việt Nam
                </Text>
              </View>
            </View>
            <View
              className={`size-5 rounded-pill border items-center justify-center ${
                paymentMethod === 'vietqr' ? 'border-primary bg-primary' : 'border-muted-foreground'
              }`}
            >
              {paymentMethod === 'vietqr' && (
                <View className="size-2 rounded-pill bg-primary-foreground" />
              )}
            </View>
          </Pressable>

          {/* VietQR Preview Box */}
          {paymentMethod === 'vietqr' && (
            <View className="mt-2 items-center rounded-control border border-primary/30 bg-primary/5 p-4 gap-2">
              <Text className="text-[12px] font-semibold text-primary uppercase tracking-wider">
                Mã VietQR tự động theo số tiền đơn hàng
              </Text>
              <QrImage value={qrPayload} size={192} label="Mã VietQR" />
              <Text className="text-[12px] text-muted-foreground text-center">
                Mở ứng dụng ngân hàng quét mã QR trên hoặc chuyển khoản sau khi tạo đơn
              </Text>
            </View>
          )}
        </View>

        {/* Order Summary & Confirm */}
        <View className="rounded-card border border-border bg-card p-4 gap-3.5">
          <Text className="font-display text-[18px] font-medium text-foreground">
            Tóm tắt đơn hàng
          </Text>
          <View className="flex-row justify-between">
            <Text className="text-[13px] text-muted-foreground">
              Tiền hàng ({quantity} sản phẩm):
            </Text>
            <Text className="text-[13px] font-medium text-foreground">
              {formatVnd(totalAmount)}
            </Text>
          </View>
          <View className="flex-row justify-between">
            <Text className="text-[13px] text-muted-foreground">Gian hàng:</Text>
            <Text className="max-w-[62%] text-right text-[13px] font-semibold text-foreground">
              {selectedVendor?.shop.shopName || 'SkinSense Boutique'}
            </Text>
          </View>
          <View className="flex-row justify-between">
            <Text className="text-[13px] text-muted-foreground">Vận chuyển:</Text>
            <Text className="text-[13px] font-medium text-success">Miễn phí</Text>
          </View>
          <View className="flex-row justify-between">
            <Text className="text-[13px] text-muted-foreground">Thanh toán:</Text>
            <Text className="text-right text-[13px] font-medium text-foreground">
              {paymentMethod === 'vietqr' ? 'Chuyển khoản VietQR' : 'Tiền mặt khi nhận (COD)'}
            </Text>
          </View>
          <View className="flex-row justify-between items-baseline pt-2 border-t border-border/50">
            <Text className="text-[14px] font-medium text-foreground">Tổng thanh toán</Text>
            <Text className="font-display text-[24px] font-medium text-foreground tracking-tight">
              {formatVnd(totalAmount)}
            </Text>
          </View>

          <Pressable
            role="button"
            onPress={handleConfirmOrder}
            disabled={submitting}
            className="mt-2 min-h-12 flex-row items-center justify-center gap-2 rounded-control bg-primary px-4 active:scale-[0.98] disabled:opacity-50"
          >
            {submitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Icon as={ShoppingBag} size={18} className="text-primary-foreground" />
                <Text className="text-[15px] font-semibold text-primary-foreground">
                  Xác nhận đặt hàng
                </Text>
              </>
            )}
          </Pressable>
        </View>
      </ScrollView>

      {/* =========================================================================
          MODAL: VIEW SHOP PROFILE (XEM GIAN HÀNG)
          ========================================================================= */}
      <Modal
        visible={viewingShopModal !== null}
        animationType="slide"
        transparent
        onRequestClose={() => setViewingShopModal(null)}
      >
        <View className="flex-1 justify-end bg-[#26332F]/60">
          <View className="rounded-t-[28px] border-t border-border bg-card p-6 gap-4">
            <View className="flex-row items-center justify-between pb-2 border-b border-border">
              <View className="flex-row items-center gap-2">
                <Icon as={Store} size={18} className="text-primary" />
                <Text className="text-[17px] font-bold text-foreground">
                  Hồ Sơ Gian Hàng Đối Tác
                </Text>
              </View>
              <Pressable
                role="button"
                onPress={() => setViewingShopModal(null)}
                className="size-8 items-center justify-center rounded-pill bg-surface-2"
              >
                <Icon as={X} size={16} className="text-muted-foreground" />
              </Pressable>
            </View>

            {viewingShopModal && (
              <View className="gap-3.5">
                <View className="flex-row items-center gap-3">
                  <InitialsAvatar uri={viewingShopModal.avatarUrl} name={viewingShopModal.shopName} seed={viewingShopModal.id} size={56} />
                  <View className="flex-1">
                    <View className="flex-row items-center gap-1.5 flex-wrap">
                      <Text className="text-[16px] font-bold text-foreground">
                        {viewingShopModal.shopName}
                      </Text>
                      {viewingShopModal.isOfficial && (
                        <View className="rounded-pill bg-destructive/15 px-2 py-0.5">
                          <Text className="text-[10px] font-bold text-destructive uppercase">
                            SkinSense Mall
                          </Text>
                        </View>
                      )}
                    </View>
                    <View className="flex-row items-center gap-1.5 mt-0.5">
                      <Icon as={Star} size={12} className="text-amber-500 fill-amber-500" />
                      <Text className="text-[13px] font-semibold text-foreground">
                        {viewingShopModal.rating}
                      </Text>
                      <Text className="text-[12px] text-muted-foreground">
                        ({viewingShopModal.reviewCount} đánh giá từ khách hàng)
                      </Text>
                    </View>
                  </View>
                </View>

                <View className="gap-2 rounded-control bg-surface-1 p-3 border border-border">
                  <View className="flex-row items-center gap-2">
                    <Icon as={User} size={14} className="text-muted-foreground" />
                    <Text className="text-[13px] text-foreground">
                      Chủ shop: <Text className="font-semibold">{viewingShopModal.ownerName}</Text>
                    </Text>
                  </View>
                  <View className="flex-row items-center gap-2">
                    <Icon as={Phone} size={14} className="text-muted-foreground" />
                    <Text className="text-[13px] text-foreground">
                      Hotline hỗ trợ: <Text className="font-semibold">{viewingShopModal.phone}</Text>
                    </Text>
                  </View>
                  <View className="flex-row items-start gap-2">
                    <Icon as={MapPin} size={14} className="text-muted-foreground mt-0.5" />
                    <Text className="text-[13px] text-foreground flex-1">
                      Địa chỉ kho: <Text className="font-semibold">{viewingShopModal.address}</Text>
                    </Text>
                  </View>
                </View>

                {/* Product Presentation from this Shop */}
                {(() => {
                  const matchedVendor = vendors.find((v) => v.shop.id === viewingShopModal.id);
                  const listingDesc =
                    matchedVendor?.richDescription ||
                    `• Cam kết nguồn gốc: 100% phân phối chính hãng bởi ${viewingShopModal.shopName}, đầy đủ tem chống giả và hóa đơn xuất xứ.\n• Công dụng chuyên khoa: Chăm sóc phục hồi da, làm dịu ửng đỏ và kiểm soát dầu mụn theo tiêu chuẩn dược mỹ phẩm an toàn.\n• Hướng dẫn sử dụng: Làm sạch da mặt, thoa lượng vừa đủ vào buổi sáng và tối. Kết hợp kem chống nắng khi ra ngoài.\n• Chính sách đổi trả: Miễn phí đổi trả trong vòng 15 ngày nếu có lỗi từ nhà sản xuất.`;

                  return (
                    <View className="gap-2.5 rounded-control border border-border bg-surface-1 p-3.5">
                      <View className="flex-row items-center justify-between">
                        <Text className="text-[12px] font-semibold text-primary uppercase">
                          Sản phẩm tại gian hàng này
                        </Text>
                        <Text className="text-[15px] font-extrabold text-primary">
                          {matchedVendor ? matchedVendor.priceFormatted : formatVnd(activeUnitPrice)}
                        </Text>
                      </View>
                      <Text className="text-[14px] font-medium text-foreground">
                        {product.name}
                      </Text>

                      <View className="pt-2 border-t border-border/60 gap-1.5">
                        <Text className="text-[12.5px] font-semibold text-foreground">
                          Bài viết giới thiệu & mô tả sản phẩm của Shop:
                        </Text>
                        <Text className="text-[12px] text-muted-foreground leading-5">
                          {listingDesc}
                        </Text>
                      </View>
                    </View>
                  );
                })()}

                <View className="flex-row items-center justify-around rounded-control bg-success/10 p-3">
                  <View className="items-center">
                    <Text className="text-[12px] text-success font-medium">Cam kết</Text>
                    <Text className="text-[13px] font-bold text-success">100% Chính Hãng</Text>
                  </View>
                  <View className="w-[1px] h-6 bg-success/30" />
                  <View className="items-center">
                    <Text className="text-[12px] text-success font-medium">Tỷ lệ phản hồi</Text>
                    <Text className="text-[13px] font-bold text-success">99% Trong 15p</Text>
                  </View>
                </View>

                <Pressable
                  role="button"
                  onPress={() => {
                    const matchedVendor = vendors.find((v) => v.shop.id === viewingShopModal.id);
                    if (matchedVendor) {
                      setSelectedVendor(matchedVendor);
                    }
                    if (!customerName) setCustomerName('Trần Thị Ngọc Hà');
                    if (!customerPhone) setCustomerPhone('0988776655');
                    if (!customerAddress) setCustomerAddress('72 Phạm Hùng, Cầu Giấy, Hà Nội');
                    setViewingShopModal(null);
                  }}
                  className="h-11 flex-row items-center justify-center gap-2 rounded-control bg-primary active:opacity-90 mt-1"
                >
                  <Icon as={ShoppingBag} size={16} className="text-primary-foreground" />
                  <Text className="text-[14px] font-semibold text-primary-foreground">
                    Mua Ngay / Đặt Hàng Từ Shop Này
                  </Text>
                </Pressable>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* =========================================================================
          MODAL: ORDER SUCCESS WITH VIETQR
          ========================================================================= */}
      <Modal visible={placedOrder !== null} animationType="slide" transparent>
        <View className="flex-1 justify-center bg-[#26332F]/70 p-5">
          <View className="rounded-card border border-border bg-card p-6 gap-4">
            <View className="items-center gap-2">
              <View className="size-14 items-center justify-center rounded-pill bg-success/20">
                <Icon as={CheckCircle2} size={32} className="text-success" />
              </View>
              <Text className="text-[18px] font-bold text-foreground text-center">
                Đặt Hàng Thành Công!
              </Text>
              <Text className="text-[13px] text-muted-foreground text-center">
                Mã đơn hàng: <Text className="font-mono font-bold text-primary">{placedOrder?.id}</Text>
              </Text>
              <View className="rounded-pill bg-primary/10 px-3 py-1">
                <Text className="text-[12px] font-semibold text-primary">
                  Cung cấp bởi: {placedOrder?.shopName}
                </Text>
              </View>
            </View>

            {placedOrder?.paymentMethod === 'vietqr' && (
              <View className="items-center rounded-control bg-surface-1 p-4 border border-border gap-2">
                <Text className="text-[12px] font-semibold text-primary uppercase">
                  Quét mã VietQR để hoàn tất thanh toán
                </Text>
                <QrImage value={qrPayload} size={192} label="Mã VietQR" />
                <Text className="text-[14px] font-bold text-foreground">
                  {formatVnd(placedOrder.totalVnd)}
                </Text>
                <Text className="text-[11.5px] text-muted-foreground text-center">
                  Nội dung CK: <Text className="font-mono text-primary">{tempOrderMemo}</Text>
                </Text>
              </View>
            )}

            <View className="gap-2 pt-2">
              <Pressable
                role="button"
                accessibilityLabel="Xem Đơn Mua Của Tôi"
                onPress={() => {
                  setPlacedOrder(null);
                  setShowOrdersModal(true);
                }}
                className="h-11 flex-row items-center justify-center gap-2 rounded-control bg-primary active:opacity-90"
              >
                <Icon as={ShoppingBag} size={16} className="text-primary-foreground" />
                <Text className="text-[14px] font-medium text-primary-foreground">
                  Xem Đơn Mua Của Tôi
                </Text>
              </Pressable>

              <Pressable
                role="button"
                accessibilityLabel="Tiếp tục mua sắm"
                onPress={() => {
                  setPlacedOrder(null);
                  router.back();
                }}
                className="h-11 items-center justify-center rounded-control border border-border bg-surface-1 active:opacity-75"
              >
                <Text className="text-[14px] font-medium text-foreground">
                  Tiếp Tục Mua Sắm
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Shopee Buyer Orders Modal */}
      <BuyerOrdersModal
        visible={showOrdersModal}
        onClose={() => setShowOrdersModal(false)}
      />

      {/* Native Customer <-> Shop Chat */}
      <ShopChatModal
        visible={showChatModal}
        onClose={() => setShowChatModal(false)}
        shopId={selectedVendor?.shop.id || 'skinsense_mall'}
        shopName={selectedVendor?.shop.shopName || 'SkinSense Official'}
      />
    </View>
  );
}
