import type { CollectionEntry } from "astro:content";

export function issueTitle({ data }: CollectionEntry<"paperRadar">) {
  const date = data.date.toISOString().slice(0, 10);
  return data.title === `论文收录 · ${date}` ? data.focus : data.title;
}
