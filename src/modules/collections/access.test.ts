import { describe, expect, it } from "vitest";
import { canViewArea, canWorkOnArea } from "./access";

const user = (role: "ADMIN" | "TREASURER" | "COLLECTOR" | "PRESIDENT") => ({ id: "u", name: "U", role });

describe("canWorkOnArea", () => {
  it("lets admin and treasurer work anywhere", () => {
    expect(canWorkOnArea(user("ADMIN"), "a1", [])).toBe(true);
    expect(canWorkOnArea(user("TREASURER"), "a1", [])).toBe(true);
  });

  it("blocks president from working/editing in any area", () => {
    expect(canWorkOnArea(user("PRESIDENT"), "a1", [])).toBe(false);
    expect(canWorkOnArea(user("PRESIDENT"), "a1", ["a1"])).toBe(false);
  });

  it("limits collectors to assigned areas", () => {
    expect(canWorkOnArea(user("COLLECTOR"), "a1", ["a1", "a2"])).toBe(true);
    expect(canWorkOnArea(user("COLLECTOR"), "a3", ["a1", "a2"])).toBe(false);
    expect(canWorkOnArea(user("COLLECTOR"), "a1", [])).toBe(false);
  });
});

describe("canViewArea", () => {
  it("lets admin, treasurer, and president view any area", () => {
    expect(canViewArea(user("ADMIN"), "a1", [])).toBe(true);
    expect(canViewArea(user("TREASURER"), "a1", [])).toBe(true);
    expect(canViewArea(user("PRESIDENT"), "a1", [])).toBe(true);
  });

  it("limits collectors to assigned areas", () => {
    expect(canViewArea(user("COLLECTOR"), "a1", ["a1"])).toBe(true);
    expect(canViewArea(user("COLLECTOR"), "a2", ["a1"])).toBe(false);
  });
});
