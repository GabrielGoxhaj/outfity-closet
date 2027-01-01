import { createFileRoute } from "@tanstack/react-router";
import { ResetPasswordPage } from "@/components/reset-password";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/reset-password")({
  head: ({ match }) => {
    const { meta } = pageHead("reset", match.context.language);
    return { meta: [...meta, { name: "robots", content: "noindex" }] };
  },
  component: ResetPasswordPage,
});
