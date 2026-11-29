// The checkout address remembered on this device, one entry per signed-in account: a single shared
// entry would show one person's name, phone and address to the next account that uses the browser.
export type ShippingAddress = { name: string; phone: string; address: string };

const SHARED_KEY = "skinsense_shipping_address";
const keyFor = (email: string) => `${SHARED_KEY}:${email.trim().toLowerCase()}`;

export function loadShippingAddress(email: string | null): ShippingAddress | null {
  try {
    window.localStorage.removeItem(SHARED_KEY);
    if (!email) return null;
    const raw = window.localStorage.getItem(keyFor(email));
    if (!raw) return null;
    const { name, phone, address } = JSON.parse(raw) as Partial<ShippingAddress>;
    return { name: String(name ?? ""), phone: String(phone ?? ""), address: String(address ?? "") };
  } catch {
    return null; // storage blocked or damaged: the form is simply not prefilled
  }
}

export function saveShippingAddress(email: string | null, value: ShippingAddress): void {
  if (!email) return;
  try {
    window.localStorage.setItem(keyFor(email), JSON.stringify(value));
  } catch {
    // storage blocked: the address is still used for this order
  }
}
