import { describe, it, expect } from "vitest";
import {
  getNextDriveLinkLabel,
  hasMeaningfulDraft,
  cleanDriveLinks,
  computeRecurrenceStepDays,
  buildRecurrenceDates,
} from "./post-dialog-utils";

describe("post-dialog-utils", () => {
  describe("getNextDriveLinkLabel", () => {
    it("returns defaults for first three positions", () => {
      expect(getNextDriveLinkLabel(0)).toBe("Capa");
      expect(getNextDriveLinkLabel(1)).toBe("Vídeo");
      expect(getNextDriveLinkLabel(2)).toBe("Descrição");
    });
    it("falls back to generic label", () => {
      expect(getNextDriveLinkLabel(3)).toBe("Link");
      expect(getNextDriveLinkLabel(99)).toBe("Link");
    });
  });

  describe("hasMeaningfulDraft", () => {
    it("rejects null / non-object / empty draft", () => {
      expect(hasMeaningfulDraft(null)).toBe(false);
      expect(hasMeaningfulDraft("x")).toBe(false);
      expect(hasMeaningfulDraft({})).toBe(false);
      expect(hasMeaningfulDraft({ title: "", caption: "", notes: "", drive_links: [], platforms: [] })).toBe(false);
    });
    it("accepts draft with any content", () => {
      expect(hasMeaningfulDraft({ title: "hi" })).toBe(true);
      expect(hasMeaningfulDraft({ caption: "hi" })).toBe(true);
      expect(hasMeaningfulDraft({ notes: "hi" })).toBe(true);
      expect(hasMeaningfulDraft({ drive_links: [{ label: "x", url: "y" }] })).toBe(true);
      expect(hasMeaningfulDraft({ platforms: ["instagram"] })).toBe(true);
    });
  });

  describe("cleanDriveLinks", () => {
    it("trims and drops empty URLs", () => {
      const cleaned = cleanDriveLinks([
        { label: "  Capa  ", url: "  https://a.com  " },
        { label: "", url: "https://b.com" },
        { label: "x", url: "  " },
      ]);
      expect(cleaned).toEqual([
        { label: "Capa", url: "https://a.com" },
        { label: "Link", url: "https://b.com" },
      ]);
    });
  });

  describe("computeRecurrenceStepDays", () => {
    it("maps known presets", () => {
      expect(computeRecurrenceStepDays("daily")).toBe(1);
      expect(computeRecurrenceStepDays("every2")).toBe(2);
      expect(computeRecurrenceStepDays("weekly")).toBe(7);
      expect(computeRecurrenceStepDays("biweekly")).toBe(14);
      expect(computeRecurrenceStepDays("monthly")).toBe(30);
    });
    it("returns 0 for none / unknown", () => {
      expect(computeRecurrenceStepDays("none")).toBe(0);
      expect(computeRecurrenceStepDays("weird")).toBe(0);
    });
  });

  describe("buildRecurrenceDates", () => {
    it("returns empty when step or count is non-positive", () => {
      expect(buildRecurrenceDates("2026-01-01", 0, 3)).toEqual([]);
      expect(buildRecurrenceDates("2026-01-01", 7, 0)).toEqual([]);
    });
    it("generates sequential dates", () => {
      expect(buildRecurrenceDates("2026-01-01", 7, 3)).toEqual([
        "2026-01-08",
        "2026-01-15",
        "2026-01-22",
      ]);
    });
  });
});
