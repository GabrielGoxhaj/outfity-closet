import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { messages } from "@/lib/messages";

const db = vi.hoisted(() => ({
  using: [] as { name: string }[],
  deleted: vi.fn(),
  updated: vi.fn(),
  upload: vi.fn(async () => ({ error: null })),
  removePhotos: vi.fn(async () => ({ error: null })),
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    storage: { from: () => ({ upload: db.upload, remove: db.removePhotos }) },
    from: (table: string) => ({
      select: () => ({ contains: async () => ({ data: db.using, error: null }) }),
      delete: () => ({
        eq: async (_: string, id: string) => {
          db.deleted(table, id);
          return { error: null };
        },
      }),
      update: (values: object) => ({
        eq: async (_: string, id: string) => {
          db.updated(table, id, values);
          return { error: null };
        },
      }),
    }),
  },
}));
vi.mock("@/lib/i18n", () => ({
  useI18n: () => ({ language: "en", t: messages.en, setLanguage: vi.fn() }),
}));
vi.mock("@/lib/product.functions", () => ({ retrieveProduct: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: () => vi.fn() }));
vi.mock("@/components/wardrobe-provider", () => ({ useAccount: () => ({ user: { id: "me" } }) }));

import { DetailsDialog } from "@/components/details-dialog";
import { AddDialog, type DisplayItem } from "@/components/wardrobe-forms";

const t = messages.en;
const shirt: DisplayItem = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "Shirt",
  image: "https://photos.test/shirt",
  image_path: "me/shirt.jpg",
  category: "Tops",
  size: "M",
};
const shoes = { ...shirt, id: "00000000-0000-4000-8000-000000000002", name: "Shoes" };
const look: DisplayItem = {
  ...shirt,
  id: "00000000-0000-4000-8000-000000000009",
  name: "Weekend",
  image_path: "me/look.jpg",
  category: "Outfit",
  item_ids: [shirt.id],
};
const onClose = vi.fn();
const wrap = (ui: React.ReactNode) =>
  render(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);
const details = (entry: DisplayItem, usedIn: string[] = []) =>
  wrap(
    <DetailsDialog
      entry={entry}
      items={[shirt, shoes]}
      usedIn={usedIn}
      editable
      onEdit={vi.fn()}
      onClose={onClose}
    />,
  );
const confirmDelete = () => {
  fireEvent.click(screen.getByRole("button", { name: t.manage.delete }));
  fireEvent.click(screen.getByRole("button", { name: t.manage.delete }));
};

beforeEach(() => {
  vi.clearAllMocks();
  db.using = [];
  URL.createObjectURL = () => "blob:photo";
  URL.revokeObjectURL = () => {};
});
afterEach(cleanup);

describe("Deleting", () => {
  it("removes an unused item and its photo after confirmation", async () => {
    details(shirt);
    confirmDelete();
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(db.deleted).toHaveBeenCalledWith("clothing_items", shirt.id);
    expect(db.removePhotos).toHaveBeenCalledWith(["me/shirt.jpg"]);
  });

  it("locks an item that is part of an outfit and names the outfit", () => {
    details(shirt, ["Weekend"]);
    expect(screen.getByRole("button", { name: t.manage.delete })).toBeDisabled();
    expect(screen.getByText(t.manage.usedIn(["Weekend"]))).toBeVisible();
  });

  it("keeps an item that was put in an outfit after the page loaded", async () => {
    db.using = [{ name: "Weekend" }];
    details(shirt);
    confirmDelete();
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(db.deleted).not.toHaveBeenCalled();
    expect(db.removePhotos).not.toHaveBeenCalled();
  });

  it("removes an outfit", async () => {
    details(look);
    confirmDelete();
    await waitFor(() => expect(db.deleted).toHaveBeenCalledWith("outfits", look.id));
  });
});

describe("Editing", () => {
  it("keeps the photo when only details change", async () => {
    wrap(<AddDialog kind="item" editing={shirt} items={[shirt]} onClose={onClose} />);
    fireEvent.change(screen.getByDisplayValue("Shirt"), { target: { value: "Linen shirt" } });
    fireEvent.click(screen.getByRole("button", { name: t.profile.save }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(db.updated).toHaveBeenCalledWith(
      "clothing_items",
      shirt.id,
      expect.objectContaining({ name: "Linen shirt", size: "M", image_path: "me/shirt.jpg" }),
    );
    expect(db.upload).not.toHaveBeenCalled();
    expect(db.removePhotos).not.toHaveBeenCalled();
  });

  it("replaces the old photo with a new one", async () => {
    wrap(<AddDialog kind="item" editing={shirt} items={[shirt]} onClose={onClose} />);
    fireEvent.change(screen.getByTestId("file-input"), {
      target: { files: [new File(["x"], "new", { type: "image/png" })] },
    });
    fireEvent.click(screen.getByRole("button", { name: t.profile.save }));
    await waitFor(() => expect(db.removePhotos).toHaveBeenCalledWith(["me/shirt.jpg"]));
    expect(db.upload).toHaveBeenCalledOnce();
  });

  it("changes the pieces of an outfit", async () => {
    wrap(<AddDialog kind="outfit" editing={look} items={[shirt, shoes]} onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: "Shoes" }));
    fireEvent.click(screen.getByRole("button", { name: t.add.removePiece("Shirt") }));
    fireEvent.click(screen.getByRole("button", { name: t.profile.save }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(db.updated).toHaveBeenCalledWith(
      "outfits",
      look.id,
      expect.objectContaining({ item_ids: [shoes.id] }),
    );
  });
});
