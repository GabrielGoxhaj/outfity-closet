import { describe, expect, it, vi } from "vitest";
import { fetchAll } from "@/lib/fetch-all";

const table = (total: number, serverLimit: number) =>
  vi.fn(async (from: number, to: number) => {
    const end = Math.min(to + 1, from + serverLimit, total);
    const data = Array.from({ length: Math.max(0, end - from) }, (_, i) => from + i);
    return { data, error: null, count: total };
  });

describe("Reading the whole wardrobe", () => {
  it("reads every page", async () => {
    const page = table(1203, 1000);
    expect(await fetchAll(page)).toEqual(Array.from({ length: 1203 }, (_, i) => i));
    expect(page).toHaveBeenCalledTimes(3);
  });

  it("copes with a server that returns fewer rows than asked", async () => {
    expect(await fetchAll(table(250, 100))).toHaveLength(250);
  });

  it("asks once when everything fits or nothing is there", async () => {
    for (const total of [0, 12]) {
      const page = table(total, 1000);
      expect(await fetchAll(page)).toHaveLength(total);
      expect(page).toHaveBeenCalledOnce();
    }
  });

  it("reports errors", async () => {
    const page = async () => ({ data: null, error: new Error("offline"), count: null });
    await expect(fetchAll(page)).rejects.toThrow("offline");
  });
});
