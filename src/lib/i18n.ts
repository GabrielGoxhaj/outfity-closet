import { createIsomorphicFn } from "@tanstack/react-start";
import { getCookie, getRequestHeader } from "@tanstack/react-start/server";
import { useRouter, useRouterState } from "@tanstack/react-router";
import { isLanguage, messages, type Language } from "./messages";

const COOKIE = "outfity-language";

// Browsers drop the cookie inside third-party frames such as the Lovable preview,
// so the choice is also kept for as long as the page is open.
let chosen: Language | undefined;

/** The first supported language in an Accept-Language header, or English. */
export function preferredLanguage(header: string | undefined): Language {
  const ranked = (header ?? "")
    .split(",")
    .map((part) => {
      const [tag = "", ...params] = part.trim().split(";");
      const quality = params.find((param) => param.trim().startsWith("q="));
      return {
        language: tag.slice(0, 2).toLowerCase(),
        quality: quality ? Number(quality.trim().slice(2)) : 1,
      };
    })
    .filter((entry) => entry.quality > 0)
    .sort((a, b) => b.quality - a.quality);
  return ranked.map((entry) => entry.language).find(isLanguage) ?? "en";
}

export const currentLanguage = createIsomorphicFn()
  .server((): Language => {
    const saved = getCookie(COOKIE);
    return isLanguage(saved) ? saved : preferredLanguage(getRequestHeader("accept-language"));
  })
  .client((): Language => {
    // Without a saved choice, keep the language the server rendered.
    const saved =
      chosen ??
      document.cookie.match(new RegExp(`(?:^|; )${COOKIE}=([^;]*)`))?.[1] ??
      document.documentElement.lang;
    return isLanguage(saved) ? saved : "en";
  });

/** Language of the page, set in the root route's context so the server and browser agree. */
export function useI18n() {
  const router = useRouter();
  const language = useRouterState({
    select: (state): Language => {
      const context = state.matches[0]?.context as { language?: unknown } | undefined;
      return isLanguage(context?.language) ? context.language : "en";
    },
  });
  const setLanguage = (next: Language) => {
    chosen = next;
    document.cookie = `${COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    return router.invalidate();
  };
  return { language, t: messages[language], setLanguage };
}
