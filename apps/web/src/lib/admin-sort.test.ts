import { describe, expect, it } from "vitest";
import { sortAdminRecords } from "./admin-sort";

describe("sortAdminRecords", () => {
  it("orders by status: pending, rejected, active, suspended, then unknown", () => {
    const rows = ["suspended", "mystery", "active", "pending", "rejected"].map((status) => ({ status }));
    expect(sortAdminRecords(rows).map((r) => r.status)).toEqual(["pending", "rejected", "active", "suspended", "mystery"]);
  });

  it("puts the newest first within a status, falling back to createdAt", () => {
    const rows = [
      { id: "old", status: "pending", submittedAt: "2026-01-01T00:00:00Z" },
      { id: "undated", status: "pending" },
      { id: "new", status: "pending", createdAt: "2026-03-01T00:00:00Z" },
      { id: "middle", status: "pending", submittedAt: "2026-02-01T00:00:00Z", createdAt: "2026-04-01T00:00:00Z" },
    ];
    expect(sortAdminRecords(rows).map((r) => r.id)).toEqual(["new", "middle", "old", "undated"]);
  });

  it("does not reorder the array it was given", () => {
    const rows = [{ status: "active" }, { status: "pending" }];
    sortAdminRecords(rows);
    expect(rows.map((r) => r.status)).toEqual(["active", "pending"]);
  });
});
