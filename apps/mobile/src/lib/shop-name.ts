// /api/auth/me fills this in when a shop has no name of its own, while the server stores products under
// the account's real name; matching on the placeholder hid every product of such a shop.
const PLACEHOLDER_SHOP_NAME = 'Cửa Hàng Dược Mỹ Phẩm SkinSense';

type NamedUser = { shopDetails?: { shopName?: string; ownerName?: string }; shopName?: string; fullName?: string };

export function shopNameOf(user: NamedUser | null | undefined): string {
  const candidates = [user?.shopDetails?.shopName, user?.shopName, user?.fullName, user?.shopDetails?.ownerName].map((n) => n?.trim() ?? '');
  return candidates.find((n) => n && n !== PLACEHOLDER_SHOP_NAME) || candidates.find(Boolean) || '';
}
