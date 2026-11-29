import { beforeEach, describe, expect, it, vi } from "vitest";
import { loadShippingAddress, saveShippingAddress } from "./shipping-address";

const ANH = { name: "Anh", phone: "0900000001", address: "1 Le Duan" };

describe("saved shipping address", () => {
  // Node 26's own global localStorage is undefined without --localstorage-file and shadows jsdom's.
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
      get length() {
        return store.size;
      },
    });
  });

  it("is read back by the account that saved it, ignoring email case", () => {
    saveShippingAddress("a@example.com", ANH);
    expect(loadShippingAddress("A@Example.com")).toEqual(ANH);
  });

  it("is never shown to another account on the same device", () => {
    saveShippingAddress("a@example.com", ANH);
    expect(loadShippingAddress("b@example.com")).toBeNull();
  });

  it("is neither saved nor read for a visitor who is not signed in", () => {
    saveShippingAddress(null, ANH);
    expect(window.localStorage.length).toBe(0);
    expect(loadShippingAddress(null)).toBeNull();
  });

  it("ignores the old shared key and removes it", () => {
    window.localStorage.setItem("skinsense_shipping_address", JSON.stringify(ANH));
    expect(loadShippingAddress("b@example.com")).toBeNull();
    expect(window.localStorage.getItem("skinsense_shipping_address")).toBeNull();
  });

  it("returns null for damaged data", () => {
    window.localStorage.setItem("skinsense_shipping_address:a@example.com", "{oops");
    expect(loadShippingAddress("a@example.com")).toBeNull();
  });
});
