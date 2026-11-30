// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SUPER_ADMIN_EMAIL } from "./actor-role";
import { getAuthenticatedActor, requireRoleActor } from "./session-auth";

type User = { id: string; email: string; phone?: string; app_metadata?: object; user_metadata?: object };

let cookieUser: User | null = null;
const tokenGetUser = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getUser: async () => ({ data: { user: cookieUser } }) } }),
}));
vi.mock("@supabase/supabase-js", () => ({ createClient: () => ({ auth: { getUser: tokenGetUser } }) }));

const customer: User = { id: "u1", email: "Buyer@Example.test", user_metadata: { full_name: "Buyer", phone_number: "090 123-4567" } };

beforeEach(() => {
  cookieUser = null;
  tokenGetUser.mockReset();
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test-service-key");
});
afterEach(() => vi.unstubAllEnvs());

describe("getAuthenticatedActor", () => {
  it("returns null when nobody is signed in", async () => {
    expect(await getAuthenticatedActor()).toBeNull();
  });

  it("normalises the email and the phone number", async () => {
    cookieUser = customer;
    expect(await getAuthenticatedActor()).toMatchObject({ userId: "u1", email: "buyer@example.test", phone: "0901234567", role: "customer" });
  });

  it("ignores a role the user wrote into their own user_metadata", async () => {
    cookieUser = { ...customer, user_metadata: { role: "admin", status: "active" } };
    expect((await getAuthenticatedActor())?.role).toBe("customer");
  });

  it("refuses a suspended account", async () => {
    cookieUser = { ...customer, app_metadata: { role: "shop", status: "suspended" } };
    expect(await getAuthenticatedActor()).toBeNull();
  });

  it("never locks out the super admin", async () => {
    cookieUser = { id: "a1", email: SUPER_ADMIN_EMAIL, app_metadata: { status: "suspended" } };
    expect((await getAuthenticatedActor())?.role).toBe("admin");
  });

  it("takes the shop's tenancy from app_metadata, not the renameable shop_name", async () => {
    cookieUser = {
      ...customer,
      app_metadata: { role: "shop", status: "active", shop_id: "my_shop" },
      user_metadata: { shop_name: "CeraVe Official" },
    };
    expect(await getAuthenticatedActor()).toMatchObject({ role: "shop", shopId: "my_shop", shopName: "CeraVe Official" });
  });

  it("accepts a Bearer token when there is no cookie session", async () => {
    tokenGetUser.mockResolvedValue({ data: { user: customer } });
    const request = new Request("https://app.test/api", { headers: { authorization: "Bearer abc" } });
    expect((await getAuthenticatedActor(request))?.userId).toBe("u1");
    expect(tokenGetUser).toHaveBeenCalledWith("abc");
  });

  it("returns null when the token lookup throws", async () => {
    tokenGetUser.mockRejectedValue(new Error("network"));
    const request = new Request("https://app.test/api", { headers: { authorization: "Bearer abc" } });
    expect(await getAuthenticatedActor(request)).toBeNull();
  });
});

describe("requireRoleActor", () => {
  it("answers 401 to an anonymous caller", async () => {
    const result = await requireRoleActor(undefined, ["admin"]);
    expect(result.ok ? 200 : result.response.status).toBe(401);
  });

  it("answers 403 to a role that is not allowed", async () => {
    cookieUser = customer;
    const result = await requireRoleActor(undefined, ["admin"]);
    expect(result.ok ? 200 : result.response.status).toBe(403);
  });

  it("returns the actor for an allowed role", async () => {
    cookieUser = customer;
    const result = await requireRoleActor(undefined, ["customer"]);
    expect(result.ok && result.actor.userId).toBe("u1");
  });
});
