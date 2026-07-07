import { describe, it, expect, beforeEach, vi } from "vitest";
import { safeStorage } from "./safe-storage";

describe("safeStorage", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("get returns null for missing key", () => {
    expect(safeStorage.get("missing")).toBeNull();
  });

  it("set then get roundtrips", () => {
    safeStorage.set("k", "v");
    expect(safeStorage.get("k")).toBe("v");
  });

  it("remove clears the value", () => {
    safeStorage.set("k", "v");
    safeStorage.remove("k");
    expect(safeStorage.get("k")).toBeNull();
  });

  it("get swallows throwing localStorage", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("denied");
    });
    expect(safeStorage.get("k")).toBeNull();
  });

  it("set swallows quota errors", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    expect(() => safeStorage.set("k", "v")).not.toThrow();
  });

  it("remove swallows errors", () => {
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("nope");
    });
    expect(() => safeStorage.remove("k")).not.toThrow();
  });
});
