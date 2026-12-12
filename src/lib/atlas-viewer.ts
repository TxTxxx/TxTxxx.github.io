import type PhotoSwipe from "photoswipe";

// The note body is replaced on every selection. Bind once, then collect only
// the images belonging to the note that is open when the reader clicks.
export function attachAtlasViewer(atlas: HTMLElement, body: HTMLElement) {
  type Session = { view?: PhotoSwipe; closing?: boolean };
  let active: Session | undefined;

  function closeMedia() {
    if (!active) return;
    if (!active.view) active = undefined; // Cancel a pending module import.
    else if (active.view.opener.isOpening) active.closing = true;
    else active.view.close();
  }

  async function openMedia(trigger: HTMLImageElement) {
    if (active) return;
    const session: Session = {};
    active = session;
    try {
      const { default: PhotoViewer } = await import("./photo-viewer");
      if (active !== session) return;
      const images = Array.from(body.querySelectorAll("img"));
      const index = images.indexOf(trigger);
      if (index < 0 || !trigger.getClientRects().length) {
        active = undefined;
        return;
      }
      const view = new PhotoViewer({
        mainClass: "atlas-viewer",
        dataSource: images.map(image => ({
          src: image.src,
          msrc: image.currentSrc || undefined,
          alt: image.alt,
          width: Number(image.getAttribute("width")) || image.naturalWidth,
          height: Number(image.getAttribute("height")) || image.naturalHeight,
        })),
        index,
        preload: [1, 1],
        showHideAnimationType: "fade",
        showAnimationDuration: 190,
        hideAnimationDuration: 160,
        bgOpacity: .92,
        returnFocus: false,
        wheelToZoom: true,
        secondaryZoomLevel: level => Math.max(level.fit * 2, Math.min(1, level.fit * 3)),
        paddingFn: ({ x }) => ({ top: 52, bottom: images.length > 1 ? 60 : 16, left: x < 640 ? 0 : 32, right: x < 640 ? 0 : 32 }),
        closeTitle: "关闭图片",
        zoomTitle: "缩放图片",
        arrowPrevTitle: "上一张图",
        arrowNextTitle: "下一张图",
        errorMsg: "图片加载失败",
      });
      session.view = view;
      // The next image may still be outside the note's lazy-loading range.
      // Use its actual dimensions when it arrives without delaying the first image.
      view.on("loadComplete", ({ content, slide, isError }) => {
        const image = content.element;
        if (isError || content.width || !(image instanceof HTMLImageElement)) return;
        content.width = slide.width = content.data.width = image.naturalWidth;
        content.height = slide.height = content.data.height = image.naturalHeight;
        slide.resize();
      });
      view.on("afterInit", () => {
        atlas.inert = true;
        view.element?.setAttribute("aria-modal", "true");
        view.element?.setAttribute("aria-label", "论文笔记插图");
        view.element?.querySelector(".pswp__counter")?.setAttribute("aria-live", "polite");
        view.element?.focus({ preventScroll: true });
        if (view.opener.isOpening) {
          view.element?.querySelector(".pswp__button--close")?.addEventListener("click", closeMedia, { once: true });
        }
      });
      view.on("openingAnimationEnd", () => {
        if (session.closing) queueMicrotask(() => view.close());
      });
      view.on("destroy", () => {
        active = undefined;
        atlas.inert = false;
        queueMicrotask(() => trigger.focus({ preventScroll: true }));
      });
      view.init();
    } catch {
      if (active !== session) return;
      active = undefined;
      atlas.inert = false;
      const src = trigger.src;
      if (body.contains(trigger) && /^https?:/i.test(src)) location.assign(src);
    }
  }

  body.addEventListener("click", event => {
    if (!(event.target instanceof HTMLImageElement)) return;
    event.preventDefault();
    void openMedia(event.target);
  });
  body.addEventListener("keydown", event => {
    if (!(event.target instanceof HTMLImageElement) || (event.key !== "Enter" && event.key !== " ")) return;
    event.preventDefault();
    void openMedia(event.target);
  });
  // Escape belongs to the top layer, including during loading and fades.
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape" || !active) return;
    event.preventDefault();
    event.stopPropagation();
    closeMedia();
  }, true);
  return closeMedia;
}
