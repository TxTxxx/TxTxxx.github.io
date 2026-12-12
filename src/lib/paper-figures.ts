import type { CollectionEntry } from "astro:content";

export interface PaperFigure {
  src: string;
  alt: string;
  label: string;
  id: string;
  plateId: string;
  href: string;
  sources: { href: string; page: number }[];
}

export function paperFigures(entry: CollectionEntry<"paperDeepDives">): PaperFigure[] {
  const figures: Omit<PaperFigure, "href">[] = entry.rendered?.metadata?.frontmatter?.paperFigures ?? [];
  const guide = `/papers/deep-dive/${entry.id}/`;
  return figures.map(figure => ({
    ...figure,
    href: `${guide}#${encodeURIComponent(figure.id)}`
  }));
}
