// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET, OPTIONS, POST } from "./route";

const markAsPaidAsync = vi.fn();
vi.mock("@/lib/orders-store", () => ({ ordersStore: { markAsPaidAsync: (code: string) => markAsPaidAsync(code) } }));

const url = "https://app.test/api/orders/pay";
const post = (body: string, query = "") => POST(new Request(url + query, { method: "POST", body }));

beforeEach(() => {
  markAsPaidAsync.mockReset().mockResolvedValue({ ok: true, order: { orderCode: "SS-1" } });
});

describe("/api/orders/pay", () => {
  it("refuses a request without an order code and pays nothing", async () => {
    expect((await post("{}")).status).toBe(400);
    expect((await GET(new Request(url))).status).toBe(400);
    expect(markAsPaidAsync).not.toHaveBeenCalled();
  });

  it("pays the code from the JSON body", async () => {
    const res = await post(JSON.stringify({ orderCode: " SS-1 " }));
    expect(res.status).toBe(200);
    expect(markAsPaidAsync).toHaveBeenCalledWith("SS-1");
  });

  it("falls back to the query string when the body is not JSON", async () => {
    await post("not json", "?code=SS-2");
    expect(markAsPaidAsync).toHaveBeenCalledWith("SS-2");
  });

  it("accepts orderCode in the query of a GET", async () => {
    await GET(new Request(url + "?orderCode=SS-3"));
    expect(markAsPaidAsync).toHaveBeenCalledWith("SS-3");
  });

  it.each([
    ["NOT_FOUND", 404],
    ["CANCELLED", 409],
  ])("maps %s to %i", async (code, status) => {
    markAsPaidAsync.mockResolvedValue({ ok: false, code, error: "x" });
    expect((await GET(new Request(url + "?code=SS-1"))).status).toBe(status);
  });

  it("answers 500 without the internal error message when the store fails", async () => {
    markAsPaidAsync.mockRejectedValue(new Error("secret path /var/db"));
    const res = await GET(new Request(url + "?code=SS-1"));
    expect(res.status).toBe(500);
    expect(await res.text()).not.toContain("secret path");
  });

  it("answers the CORS preflight of the phone that scanned the QR", async () => {
    const res = await OPTIONS();
    expect(res.status).toBe(204);
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
  });
});
