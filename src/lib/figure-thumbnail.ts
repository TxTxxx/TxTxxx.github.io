import { getImage } from "astro:assets";
import { imageMetadata } from "astro/assets/utils";
import { readFile } from "node:fs/promises";
import { resolve, sep } from "node:path";

const figures = import.meta.glob<ImageMetadata>(
  "/public/images/paper-radar/**/*.{avif,jpeg,jpg,png,webp}",
  { eager: true, import: "default" }
);
const publicRoot = resolve("public");

export interface FigureThumbnail {
  src: string;
  srcset?: string;
  width?: number;
  height?: number;
}

export async function figureThumbnail(src: string, widths = [384, 768]): Promise<FigureThumbnail | null> {
  if (/^https?:\/\//i.test(src)) return { src };
  if (!src.startsWith("/") || src.startsWith("//")) return null;
  let pathname: string;
  try {
    pathname = decodeURIComponent(src.split(/[?#]/, 1)[0]);
  } catch {
    return null;
  }
  const image = figures[`/public${pathname}`];
  if (image) {
    const thumbnail = await getImage({
      src: image, width: 384, widths, format: "webp", quality: 85
    });
    // Reading the imported image's properties marks its full-size file for bundling.
    // The generated srcset already caps the smallest variant at the input width.
    const smallest = thumbnail.srcSet.values[0];
    return {
      src: smallest.url, srcset: thumbnail.srcSet.attribute,
      width: smallest.transform.width, height: smallest.transform.height
    };
  }

  // Vector diagrams and figures outside the usual Radar folder keep their original URLs.
  const file = resolve(publicRoot, "." + pathname);
  if (!file.startsWith(publicRoot + sep)) return null;
  try {
    const { width, height } = await imageMetadata(await readFile(file), file);
    return { src, width, height };
  } catch {
    return null;
  }
}
