import { describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-start/server", () => ({ getCookie: vi.fn(), getRequestHeader: vi.fn() }));

import { preferredLanguage } from "@/lib/i18n";
import { messages } from "@/lib/messages";

describe("Language", () => {
  it("follows the browser's preferred supported language", () => {
    expect(preferredLanguage("it-IT,it;q=0.9,en;q=0.8")).toBe("it");
    expect(preferredLanguage("fr-FR,en;q=0.5,it;q=0.8")).toBe("it");
    expect(preferredLanguage("en-US,it;q=0.5")).toBe("en");
  });

  it("falls back to English", () => {
    expect(preferredLanguage(undefined)).toBe("en");
    expect(preferredLanguage("fr-FR,de;q=0.8")).toBe("en");
    expect(preferredLanguage("it;q=0")).toBe("en");
  });

  it("translates every category and gender", () => {
    expect(Object.keys(messages.it.categories)).toEqual(Object.keys(messages.en.categories));
    expect(Object.keys(messages.it.genders)).toEqual(Object.keys(messages.en.genders));
  });
});
