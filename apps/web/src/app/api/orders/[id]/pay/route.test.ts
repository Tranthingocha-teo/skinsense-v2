// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET, OPTIONS, POST } from "./route";

const markAsPaidAsync = vi.fn();
vi.mock("@/lib/orders-store", () => ({ ordersStore: { markAsPaidAsync: (code: string) => markAsPaidAsync(code) } }));

const request = () => new Request("https://app.test/api/orders/x/pay", { method: "POST" });
const params = (id: string) => ({ params: Promise.resolve({ id }) });

beforeEach(() => {
  markAsPaidAsync.mockReset().mockResolvedValue({ ok: true, order: { orderCode: "SS-1" } });
});

describe("/api/orders/[id]/pay", () => {
  it("pays exactly the order in the URL, decoded and trimmed", async () => {
    const res = await POST(request(), params("%20SS-1%20"));
    expect(res.status).toBe(200);
    expect(markAsPaidAsync).toHaveBeenCalledWith("SS-1");
  });

  it("behaves the same for GET", async () => {
    expect((await GET(request(), params("SS-1"))).status).toBe(200);
    expect(markAsPaidAsync).toHaveBeenCalledWith("SS-1");
  });

  it.each([
    ["NOT_FOUND", 404],
    ["CANCELLED", 409],
  ])("maps %s to %i", async (code, status) => {
    markAsPaidAsync.mockResolvedValue({ ok: false, code, error: "x" });
    const res = await POST(request(), params("SS-1"));
    expect(res.status).toBe(status);
    expect(await res.json()).toEqual({ ok: false, error: "x" });
  });

  it("answers 500 when the store fails", async () => {
    markAsPaidAsync.mockRejectedValue(new Error("store down"));
    expect((await POST(request(), params("SS-1"))).status).toBe(500);
  });

  it("allows the cross-origin call from the scanning phone", async () => {
    expect((await OPTIONS()).headers.get("access-control-allow-origin")).toBe("*");
    expect((await POST(request(), params("SS-1"))).headers.get("access-control-allow-origin")).toBe("*");
  });
});
