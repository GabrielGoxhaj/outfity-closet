import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { messages } from "@/lib/messages";

const { upload, insert } = vi.hoisted(() => ({
  upload: vi.fn(async () => ({ error: null })),
  insert: vi.fn(async () => ({ error: null })),
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { storage: { from: () => ({ upload }) }, from: () => ({ insert }) },
}));
vi.mock("@/lib/i18n", () => ({
  useI18n: () => ({ language: "en", t: messages.en, setLanguage: vi.fn() }),
}));
vi.mock("@/lib/product.functions", () => ({ retrieveProduct: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: () => vi.fn() }));
vi.mock("@/components/wardrobe-provider", () => ({ useAccount: () => ({ user: { id: "me" } }) }));

import { AddDialog } from "@/components/wardrobe-forms";

const t = messages.en;
const piece = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "Shirt",
  image: "",
  category: "Tops",
  size: "",
};
const onClose = vi.fn();
const show = (kind: "item" | "outfit") =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AddDialog kind={kind} items={[piece]} onClose={onClose} />
    </QueryClientProvider>,
  );
const pickPhoto = (type = "image/png") =>
  fireEvent.change(screen.getByTestId("file-input"), {
    target: { files: [new File(["x"], "photo", { type })] },
  });

beforeEach(() => {
  vi.clearAllMocks();
  Element.prototype.scrollIntoView = vi.fn();
  URL.createObjectURL = () => "blob:photo";
});
afterEach(cleanup);

describe("Adding to the wardrobe", () => {
  it("marks each missing input of an item and saves nothing", () => {
    show("item");
    fireEvent.click(screen.getByRole("button", { name: t.add.saveItem }));

    expect(screen.getByText(t.invalid.photoMissing)).toBeVisible();
    expect(screen.getByText(t.invalid.itemName)).toBeVisible();
    expect(screen.getByRole("alert")).toHaveTextContent("Photo, Item name");
    expect(screen.getByRole("textbox", { name: /Item name/ })).toBeInvalid();
    expect(upload).not.toHaveBeenCalled();
  });

  it("marks an outfit without pieces", () => {
    show("outfit");
    fireEvent.click(screen.getByRole("button", { name: t.add.saveOutfit }));

    expect(screen.getByRole("alert")).toHaveTextContent("Photo, Outfit name, Your pieces");
    fireEvent.click(screen.getByRole("button", { name: "Shirt" }));
    expect(screen.queryByText(t.invalid.pieces)).toBeNull();
  });

  it("clears the marks as they are filled in, then saves", async () => {
    show("item");
    fireEvent.click(screen.getByRole("button", { name: t.add.saveItem }));
    pickPhoto();
    fireEvent.change(screen.getByRole("textbox", { name: /Item name/ }), {
      target: { value: "Linen shirt" },
    });
    expect(screen.queryByRole("alert")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: t.add.saveItem }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Linen shirt", category: "Tops", user_id: "me" }),
    );
  });

  it("rejects an unsupported photo as soon as it is picked", () => {
    show("item");
    pickPhoto("image/gif");
    expect(screen.getByText(t.invalid.photoFormat)).toBeVisible();
  });

  it("offers the camera and a file", () => {
    show("item");
    expect(screen.getByRole("button", { name: t.photo.camera })).toBeVisible();
    expect(screen.getByRole("button", { name: t.photo.files })).toBeVisible();
    expect(screen.getByTestId("camera-input")).toHaveAttribute("capture", "environment");
  });
});
