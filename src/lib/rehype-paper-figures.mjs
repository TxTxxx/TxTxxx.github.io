import rehypeRaw from "rehype-raw";

function* elements(node) {
  if (node.type === "element") yield node;
  for (const child of node.children ?? []) yield* elements(child);
}

function textOf(node) {
  if (node.type === "text") return node.value;
  return (node.children ?? []).map(textOf).join("");
}

function figureLabel(caption, alt) {
  // Captions can cite other figures later. Only the opening description identifies this plate.
  const reference = /(?:\b(?:fig(?:ure)?s?\.?|tables?)\s*|[图表]\s*)(?:[A-Z]\.\d+|[A-Z]?\d+(?:\.\d+)*[a-z]?|[IVXLCDM]+)(?:\([a-z](?:[–—-][a-z])?\))?(?![a-z\d])/gi;
  for (const description of [caption, alt]) {
    const opening = description.split(/[。！？]/u, 1)[0];
    const labels = [...opening.matchAll(reference)].map(match => match[0].replace(/\s+/g, " ").trim());
    if (labels.length) return [...new Set(labels)].join(" / ");
  }
  return "论文插图";
}

function sourcePages(links, paperUrl) {
  const pages = new Map();
  for (const link of links) {
    const href = link.properties.href;
    if (typeof href !== "string" || !/^https?:\/\//i.test(href)) continue;
    const url = URL.parse(href);
    if (!url) continue;
    const page = new URLSearchParams(url.hash.slice(1)).get("page");
    if (!page || !/^[1-9]\d*$/.test(page)) continue;
    if (!/\.pdf$|\/pdf(?:\/|$)/i.test(url.pathname) && href.split("#")[0] !== paperUrl?.split("#")[0]) continue;
    pages.set(url.href, { href: url.href, page: Number(page) });
  }
  return [...pages.values()];
}

export default function rehypePaperFigures() {
  const parseRaw = rehypeRaw();
  return (tree, file) => {
    const guide = String(file.path).replace(/\\/g, "/").match(/(?:^|\/)src\/content\/paper-deep-dives\/(.+)\.md$/);
    if (!guide) return;
    const parsed = parseRaw(tree, file);
    const nodes = [...elements(parsed)];
    const usedIds = new Set(nodes.map(node => node.properties.id).filter(Boolean));
    const frontmatter = file.data.astro.frontmatter;
    const figures = [];
    for (const figure of nodes.filter(node => node.tagName === "figure")) {
      const children = [...elements(figure)];
      const image = children.find(node => node.tagName === "img" && node.properties.src);
      // Some historical figures intentionally link to the PDF without embedding an image.
      if (!image) continue;
      image.properties.loading ??= "lazy";
      image.properties.decoding ??= "async";
      const { src, alt = "" } = image.properties;
      const caption = children.find(node => node.tagName === "figcaption");
      const label = figureLabel(caption ? textOf(caption) : "", alt);
      let id = figure.properties.id;
      if (!id) {
        const base = "radar-" + label.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/-$/, "");
        id = base;
        for (let suffix = 2; usedIds.has(id); suffix++) id = `${base}-${suffix}`;
        figure.properties.id = id;
        usedIds.add(id);
      }
      const links = children.filter(node => node.tagName === "a");
      const plateId = `plate:${encodeURIComponent(guide[1])}:${encodeURIComponent(id)}`;
      figures.push({ src, alt, id, label, plateId, sources: sourcePages(links, frontmatter.paper_url) });
      if (!frontmatter.draft) {
        const beforeImage = figure.children.findIndex(node => node.type === "element" && node.tagName !== "figcaption");
        figure.children.splice(beforeImage < 0 ? 0 : beforeImage, 0, {
          type: "element", tagName: "a",
          properties: { className: ["figure-return"], href: `/papers/figures/#${encodeURI(plateId)}` },
          children: [{ type: "text", value: "← 返回图版" }]
        });
      }
    }
    frontmatter.paperFigures = figures;
    return parsed;
  };
}
