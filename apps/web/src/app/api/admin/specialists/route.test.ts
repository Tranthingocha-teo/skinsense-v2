// @vitest-environment node
import { NextResponse } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApprovalError } from "@/lib/admin-approvals";
import { GET, PATCH } from "./route";

const requireRoleActor = vi.fn();
const getSupabaseAdminClient = vi.fn();
const readStorageJsonList = vi.fn();
const listAllUsers = vi.fn();
const applyAccountDecision = vi.fn();

vi.mock("@/lib/session-auth", () => ({ requireRoleActor: (...args: unknown[]) => requireRoleActor(...args) }));
vi.mock("@/lib/supabase/storage-json", () => ({
  getSupabaseAdminClient: () => getSupabaseAdminClient(),
  readStorageJsonList: () => readStorageJsonList(),
}));
vi.mock("@/lib/admin-approvals", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/admin-approvals")>()),
  listAllUsers: () => listAllUsers(),
  applyAccountDecision: (...args: unknown[]) => applyAccountDecision(...args),
}));

const url = "https://app.test/api/admin/specialists";
const patch = (body: object) => PATCH(new Request(url, { method: "PATCH", body: JSON.stringify(body) }));

beforeEach(() => {
  vi.resetAllMocks();
  requireRoleActor.mockResolvedValue({ ok: true, actor: { role: "admin", fullName: "Admin" } });
  getSupabaseAdminClient.mockReturnValue({});
  readStorageJsonList.mockResolvedValue([]);
  listAllUsers.mockResolvedValue([]);
});

describe("GET /api/admin/specialists", () => {
  it("is for admins only", async () => {
    requireRoleActor.mockResolvedValue({ ok: false, response: NextResponse.json({}, { status: 403 }) });
    expect((await GET(new Request(url))).status).toBe(403);
    expect(listAllUsers).not.toHaveBeenCalled();
  });

  it("lists doctors and pending applicants, pending first, and skips everyone else", async () => {
    readStorageJsonList.mockResolvedValue([{ id: "applicant", status: "pending", hospital: "Clinic" }]);
    listAllUsers.mockResolvedValue([
      { id: "doctor", email: "d@x.test", app_metadata: { role: "specialist", status: "active" } },
      { id: "applicant", email: "a@x.test", app_metadata: {} },
      { id: "buyer", email: "b@x.test", app_metadata: { role: "customer" }, user_metadata: { role: "specialist" } },
    ]);
    const { specialists } = await (await GET(new Request(url))).json();
    expect(specialists.map((s: { id: string; status: string }) => [s.id, s.status])).toEqual([
      ["applicant", "pending"],
      ["doctor", "active"],
    ]);
    expect(specialists[0].hospital).toBe("Clinic");
  });

  it("answers 500 when the service key is missing", async () => {
    getSupabaseAdminClient.mockReturnValue(null);
    expect((await GET(new Request(url))).status).toBe(500);
  });
});

describe("PATCH /api/admin/specialists", () => {
  it("validates the user and the action", async () => {
    expect((await patch({ action: "approve" })).status).toBe(400);
    expect((await patch({ userId: "u1", action: "promote" })).status).toBe(400);
    expect(applyAccountDecision).not.toHaveBeenCalled();
  });

  it.each([
    ["approve", "active"],
    ["reject", "rejected"],
  ])("%s sets the status %s on a specialist account", async (action, status) => {
    applyAccountDecision.mockResolvedValue({ id: "u1", status });
    expect((await (await patch({ userId: "u1", action })).json()).status).toBe(status);
    expect(applyAccountDecision).toHaveBeenCalledWith({}, "u1", { status, expectRole: "specialist", approvedBy: "Admin" });
  });

  it("passes on the status of an approval error", async () => {
    applyAccountDecision.mockRejectedValue(new ApprovalError("not found", 404));
    expect((await patch({ userId: "u1", action: "approve" })).status).toBe(404);
  });
});
