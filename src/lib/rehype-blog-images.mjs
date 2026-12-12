import rehypeRaw from "rehype-raw";
import { optimizedImage } from "./optimized-image.mjs";
import { optimizedVideo } from "./optimized-video.mjs";

function captionText(node) {
  if (node.type === "text") return node.value;
  return (node.children ?? []).map(captionText).join("");
}

export default function rehypeBlogImages() {
  const parseRaw = rehypeRaw();
  return async (tree, file) => {
    if (!/(?:^|\/)src\/content\/blog\//.test(String(file.path ?? "").replace(/\\/g, "/"))) return;
    // Include handwritten HTML figures as well as Markdown images.
    const parsed = parseRaw(tree, file);
    const figures = [];
    const ids = new Set();
    let hasHeadings = false;
    async function visit(parent, insideLink = false) {
      for (let index = 0; index < (parent.children?.length ?? 0); index++) {
        const node = parent.children[index];
        if (node.properties?.id) ids.add(node.properties.id);
        if (node.tagName === "figure") figures.push(node);
        if (node.tagName === "video" && !node.properties.autoPlay && !node.properties.autoplay) {
          const props = node.properties;
          const web = await optimizedVideo(props.src);
          props.loading ??= "lazy";
          if (web) {
            props.poster ??= web.poster;
            props.playsInline = true;
            node.children.unshift(
              { type: "element", tagName: "source", properties: { src: web.src, type: "video/mp4" }, children: [] },
              { type: "element", tagName: "source", properties: { src: props.src }, children: [] }
            );
            delete props.src;
          }
          if (props.loading === "lazy" && (props.preload ?? "metadata") === "metadata") {
            props.preload = "none";
            if (!props.poster) props.dataReaderVideo = true;
          }
        }
        if (/^h[1-6]$/.test(node.tagName)) hasHeadings = true;
        if (node.type === "element" && node.tagName === "img") {
          const props = node.properties;
          const image = await optimizedImage(props.src);
          if (!image || props.srcSet) continue;
          Object.assign(props, {
            srcSet: image.srcset, sizes: "auto, (max-width: 800px) calc(100vw - 64px), 736px",
            width: props.width ?? image.width, height: props.height ?? image.height,
            loading: props.loading ?? "lazy", decoding: "async"
          });
          if (!insideLink) parent.children[index] = {
            type: "element", tagName: "a",
            properties: { href: props.src, target: "_blank", rel: ["noopener"], title: "查看原图（新标签页）" },
            children: [node]
          };
        } else await visit(node, insideLink || node.tagName === "a");
      }
    }
    await visit(parsed);
    // Photo diaries without headings use the author's captions as their contents.
    // Write the old field-plate-N fragments into the HTML so a shared link works on first paint.
    if (!hasHeadings && figures.length) {
      const photoContents = [];
      for (const [index, figure] of figures.entries()) {
        const caption = figure.children.find(node => node.tagName === "figcaption");
        const text = caption && captionText(caption).trim();
        if (!text) continue;
        // Keep a single photograph or film and its caption together on the page.
        // The original manuscript may use an inline margin on the figure.
        const children = figure.children.filter(child => child.type === "element" && child !== caption);
        const frame = children[0]?.tagName === "a" ? children[0].children[0] : children[0];
        if (children.length === 1 && (frame?.tagName === "img" || frame?.tagName === "video")) {
          const { width, height } = frame.properties;
          const aspect = Number(width) / Number(height);
          if (Number.isFinite(aspect) && aspect > 0) {
            const styles = (figure.properties.style ?? "").trim().replace(/;$/, "");
            figure.properties.style = [styles, `--frame-aspect:${aspect.toFixed(6)}`].filter(Boolean).join("; ");
            caption.properties.dataFrameIndex = [index + 1, figures.length].map(n => String(n).padStart(2, "0")).join(" / ");
          }
        }
        if (!figure.properties.id) {
          let id = `field-plate-${index + 1}`;
          while (ids.has(id)) id += "-photo";
          figure.properties.id = id;
          ids.add(id);
        }
        photoContents.push({ slug: figure.properties.id, text });
      }
      file.data.astro.frontmatter.photoContents = photoContents;
    }
    return parsed;
  };
}
