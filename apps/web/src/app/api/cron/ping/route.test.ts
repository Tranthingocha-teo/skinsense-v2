// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

const select = vi.fn();
const from = vi.fn(() => ({ select }));
vi.mock("@supabase/supabase-js", () => ({ createClient: () => ({ from }) }));

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "test-anon-key");
});
afterEach(() => vi.unstubAllEnvs());

describe("GET /api/cron/ping", () => {
  it("answers ok after a head-only query that returns no rows", async () => {
    select.mockResolvedValue({ error: null });
    const res = await GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(from).toHaveBeenCalledWith("photos");
    expect(select).toHaveBeenCalledWith("id", { head: true, count: "exact" });
  });

  it("answers 500 without the database message when the query fails", async () => {
    select.mockResolvedValue({ error: { message: "database paused" } });
    const res = await GET();
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ ok: false });
  });
});
