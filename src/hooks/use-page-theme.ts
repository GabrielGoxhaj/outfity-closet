import { useEffect } from "react";

/** Dialogs and menus render outside the page's own element, so the theme goes on <html>. */
export function usePageTheme(theme: string) {
  useEffect(() => {
    document.documentElement.dataset["theme"] = theme;
    return () => {
      delete document.documentElement.dataset["theme"];
    };
  }, [theme]);
}
