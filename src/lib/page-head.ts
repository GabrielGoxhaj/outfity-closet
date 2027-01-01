import { messages, type Language, type Messages } from "./messages";

export function pageHead(page: keyof Messages["meta"], language: Language) {
  const { title, description, social } = messages[language].meta[page];
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: social },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
