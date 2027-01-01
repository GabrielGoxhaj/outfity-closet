import { createFileRoute } from "@tanstack/react-router";
import { LockerPage } from "@/components/locker";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/outfits")({
  validateSearch: (search: Record<string, unknown>): { q?: string; category?: string } => ({
    ...(typeof search["q"] === "string" ? { q: search["q"] } : {}),
    ...(typeof search["category"] === "string" ? { category: search["category"] } : {}),
  }),
  head: ({ match }) => pageHead("outfits", match.context.language),
  component: () => <LockerPage outfits />,
});
