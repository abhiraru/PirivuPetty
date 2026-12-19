import { describe, expect, it } from "vitest";
import { assertRole, ForbiddenError, ROLE_HOME } from "./permissions";

describe("assertRole", () => {
  it("allows a permitted role", () => {
    const u = { id: "1", name: "A", role: "ADMIN" as const };
    expect(assertRole(u, "ADMIN")).toBe(u);
    const p = { id: "2", name: "P", role: "PRESIDENT" as const };
    expect(assertRole(p, "PRESIDENT")).toBe(p);
  });

  it("blocks other roles including PRESIDENT on write roles, and anonymous users", () => {
    const c = { id: "1", name: "C", role: "COLLECTOR" as const };
    const p = { id: "2", name: "P", role: "PRESIDENT" as const };
    expect(() => assertRole(c, "ADMIN")).toThrow(ForbiddenError);
    expect(() => assertRole(p, "ADMIN")).toThrow(ForbiddenError);
    expect(() => assertRole(p, "TREASURER")).toThrow(ForbiddenError);
    expect(() => assertRole(p, "ADMIN", "TREASURER", "COLLECTOR")).toThrow(ForbiddenError);
    expect(() => assertRole(null, "ADMIN")).toThrow(ForbiddenError);
  });

  it("maps every role to its home route", () => {
    expect(ROLE_HOME.ADMIN).toBe("/admin");
    expect(ROLE_HOME.TREASURER).toBe("/treasurer");
    expect(ROLE_HOME.COLLECTOR).toBe("/collector");
    expect(ROLE_HOME.PRESIDENT).toBe("/president");
  });
});
