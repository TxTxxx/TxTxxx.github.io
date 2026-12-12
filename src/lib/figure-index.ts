// Use each figure's existing stable fragment, including links from old issues.
const gallery = document.querySelector<HTMLElement>(".figure-index");
if (gallery?.querySelector(".plates")) enhanceGallery(gallery);

function enhanceGallery(root: HTMLElement) {
  const rail = root.querySelector<HTMLOListElement>(".plates")!;
  const toolbar = root.querySelector<HTMLElement>(".toolbar")!;
  const stage = root.querySelector<HTMLElement>(".projection")!;
  const poster = stage.querySelector<HTMLAnchorElement>(".enlargement")!;
  const image = poster.querySelector("img")!;
  const mobile = poster.querySelector("source")!;
  const read = stage.querySelector<HTMLAnchorElement>("[data-paper]")!;
  const search = toolbar.querySelector("input")!;
  const month = toolbar.querySelector("select")!;
  const empty = root.querySelector<HTMLElement>(".empty")!;
  const steps = [...toolbar.querySelectorAll<HTMLButtonElement>("[data-step]")];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const plates = [...rail.querySelectorAll<HTMLLIElement>(".plate")].map(node => {
    const link = node.querySelector<HTMLAnchorElement>(".read-plate")!;
    const preview = node.querySelector("img")!;
    const name = node.querySelector(".paper-name")!.textContent!.trim();
    const label = node.querySelector(".figure-label")!.textContent!.trim();
    const href = link.href;
    const words = [name, label, node.dataset.title, node.dataset.tags, preview.alt].join(" ").toLowerCase();
    link.href = "#" + encodeURI(node.id);
    link.setAttribute("aria-label", name + "，" + label);
    return { node, link, name, label, preview, href, words };
  });
  type Plate = typeof plates[number];
  let matches = plates;
  let current: Plate | undefined;
  let reveal: Animation | undefined;

  function select(plate: Plate, animate = true) {
    const {node, name, label, href, preview} = plate;
    const index = matches.indexOf(plate);
    const number = (i: number) => String(i).padStart(2, "0");
    toolbar.querySelector("output")!.value = number(index + 1) + " / " + number(matches.length);
    current?.node.removeAttribute("aria-current");
    current = plate;
    node.setAttribute("aria-current", "true");
    const title = stage.querySelector("h2")!;
    title.dataset.length = name.length > 12 ? "long" : name.length > 7 ? "medium" : "short";
    title.querySelector("[data-name]")!.textContent = name;
    const original = stage.querySelector<HTMLElement>("[data-title]")!;
    original.textContent = original.title = node.dataset.title!;
    stage.querySelector("[data-label]")!.textContent = label;
    const date = stage.querySelector("time")!;
    date.dateTime = node.dataset.date!;
    date.textContent = date.dateTime.replaceAll("-", ".");
    read.href = href;
    stage.querySelector(".sources")!.replaceChildren(...[...node.querySelectorAll(".source-pages a")].map(a => a.cloneNode(true)));
    poster.href = node.dataset.source!;
    image.alt = preview.alt || name + " " + label;
    // Keep high-density phones on the 768px preview. Zoom always opens the original.
    mobile.srcset = preview.dataset.srcset?.split(",").slice(0, 2).join(",") || preview.dataset.src!;
    image.srcset = preview.dataset.srcset || "";
    image.src = preview.dataset.src!;
    stage.querySelector("figcaption")!.textContent = name + "  ·  " + label;
    // Scroll only the filmstrip. Changing a frame must not move the page.
    const x = node.offsetLeft - (rail.clientWidth - node.offsetWidth) / 2;
    const nearby = Math.abs(x - rail.scrollLeft) < rail.clientWidth;
    rail.scrollTo({ left: x, behavior: animate && nearby && !reduced.matches ? "smooth" : "instant" });
    reveal?.cancel();
    if (animate && !reduced.matches) {
      image.decode().then(() => {
        if (plate !== current || reduced.matches) return;
        reveal = image.animate([{opacity:.7}, {opacity:1}], {duration:200, easing:"ease-out"});
      }).catch(() => {});
    }
    if (animate) remember();
  }

  function remember() {
    const state = { ...history.state, film: { search: search.value, month: month.value } };
    const url = new URL(location.href);
    url.hash = current?.link.hash || "";
    history.replaceState(state, "", url);
  }
  // Record even an untouched first frame when leaving for its paper.
  read.addEventListener("click", remember);

  function filter(requested?: Plate) {
    const terms = search.value.toLowerCase().trim().split(/\s+/);
    matches = plates.filter(p => {
      p.node.hidden = !p.node.dataset.date!.startsWith(month.value) || !terms.every(term => p.words.includes(term));
      return !p.node.hidden;
    });
    for (const button of steps) button.disabled = matches.length < 2;
    empty.hidden = !!matches.length;
    rail.hidden = !matches.length;
    if (matches.length) {
      select(requested && matches.includes(requested) ? requested : matches[0], false);
    } else {
      toolbar.querySelector("output")!.value = "0 / 0";
      current?.node.removeAttribute("aria-current");
      current = undefined;
    }
  }
  function restore() {
    const saved = history.state?.film;
    search.value = saved?.search ?? "";
    month.value = saved?.month ?? "";
    if (location.hash.startsWith("#month-")) month.value = location.hash.slice(7);
    const requested = plates.find(p => p.link.hash === location.hash);
    if (requested && !saved) month.value = "";
    filter(requested);
  }
  function step(by: number) {
    if (!current || matches.length < 2) return;
    select(matches[(matches.indexOf(current) + by + matches.length) % matches.length]);
  }
  for (const plate of plates) {
    plate.link.addEventListener("click", event => {
      if (event.button || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      select(plate);
    });
  }
  for (const button of steps) button.addEventListener("click", () => step(Number(button.dataset.step)));
  let touch: PointerEvent | undefined;
  poster.addEventListener("pointerdown", event => {
    touch = event.pointerType === "touch" && event.isPrimary ? event : undefined;
  });
  poster.addEventListener("pointercancel", () => { touch = undefined; });
  poster.addEventListener("pointerup", event => {
    if (!touch || touch.pointerId !== event.pointerId) return;
    const dx = event.clientX - touch.clientX;
    const dy = event.clientY - touch.clientY;
    touch = undefined;
    if (Math.abs(dx) < Math.max(40, Math.abs(dy) * 1.4)) return;
    step(dx < 0 ? 1 : -1);
    // Avoid zooming the next slide on a synthetic click at the end of a swipe.
    const cancel = (click: MouseEvent) => click.preventDefault();
    poster.addEventListener("click", cancel, {once:true, capture:true});
    setTimeout(() => poster.removeEventListener("click", cancel, true), 200);
  });
  document.addEventListener("keydown", event => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey
      || document.documentElement.classList.contains("reading-viewer-open")
      || (event.target instanceof Element && event.target.closest("input,select,textarea,[contenteditable]"))) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    step(event.key === "ArrowRight" ? 1 : -1);
    if (rail.contains(document.activeElement)) current?.link.focus({preventScroll:true});
  });
  const update = () => { filter(); remember(); };
  search.addEventListener("input", update);
  month.addEventListener("change", update);
  empty.querySelector("button")!.addEventListener("click", () => {
    search.value = month.value = "";
    update();
    search.focus({preventScroll:true});
  });
  window.addEventListener("hashchange", restore);

  // Keep the archived article links usable even without JavaScript. Only load a
  // couple of thumbnail widths beyond the visible strip when enhanced.
  root.dataset.enhanced = "";
  stage.hidden = toolbar.hidden = false;
  restore();
  if ("IntersectionObserver" in window) {
    const near = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        near.unobserve(entry.target);
        const img = entry.target.querySelector("img")!;
        img.src = img.dataset.src!;
      }
    }, { root:rail, rootMargin:"0px 230px" });
    for (const plate of plates) near.observe(plate.node);
  } else {
    for (const {preview} of plates) preview.src = preview.dataset.src!;
  }
  const back = document.querySelector<HTMLAnchorElement>("[data-radar-return]")!;
  const savedReturn = history.state?.radarReturn;
  if (savedReturn || document.referrer) {
    const ref = new URL(savedReturn || document.referrer);
    if (ref.origin === location.origin && /^\/papers\/(?:\d{4}-\d{2}-\d{2}\/)?$/.test(ref.pathname)) {
      // Referrer URLs omit #paper-N. Recover it from the incoming plate only,
      // never from a subsequent selection or an unrelated issue.
      if (!savedReturn) {
        const entry = plates.find(plate => plate.link.hash === location.hash);
        if (entry) {
          const paper = new URL(entry.href);
          const issue = ref.pathname === "/papers/" ? new URL(plates[0].href).pathname : ref.pathname;
          if (paper.pathname === issue) {
            ref.hash = paper.hash;
            ref.searchParams.set("figure", paper.searchParams.get("figure")!);
          }
        }
        history.replaceState({ ...history.state, radarReturn: ref.href }, "");
      }
      back.href = ref.href;
    }
  }
}
