import { createFileRoute } from "@tanstack/react-router";
import { SettingsPage } from "@/components/locker";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/settings")({
  head: ({ match }) => pageHead("settings", match.context.language),
  component: SettingsPage,
});
