function initializeShelves() {
  for (const shelf of document.querySelectorAll<HTMLElement>("[data-tape-shelf]:not([data-shelf-ready])")) {
    const stage = shelf.querySelector<HTMLElement>("[data-shelf-stage]")!;
    const items = Array.from(stage.querySelectorAll<HTMLAnchorElement>(".tape"));
    const count = items.length;
    if (!count) continue;
    const bookmarks = new Map(Array.from(shelf.querySelectorAll<HTMLAnchorElement>("[data-jump-volume]"),
      link => [link.dataset.jumpVolume!, link] as const));
    const directory = shelf.querySelector<HTMLDetailsElement>("[data-shelf-directory]")!;
    const summary = directory.querySelector("summary")!;
    const search = directory.querySelector<HTMLInputElement>("input")!;
    const options = Array.from(directory.querySelectorAll<HTMLAnchorElement>("[data-select-volume]"));
    const empty = directory.querySelector<HTMLElement>(".directory-empty")!;
    const caption = shelf.querySelector<HTMLAnchorElement>(".shelf-caption-link")!;
    const title = caption.querySelector<HTMLElement>("[data-caption-title]")!;
    const resume = shelf.querySelector<HTMLAnchorElement>("[data-resume]")!;
    const landscape = stage.querySelector<HTMLElement>(".shelf-landscape")!;
    const plates = new Map<string, HTMLPictureElement>();
    const live = shelf.querySelector<HTMLElement>(".shelf-status")!;
    const turnButton = shelf.querySelector<HTMLButtonElement>("[data-turn-volume]")!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const mouse = matchMedia("(hover:hover) and (pointer:fine)");
    const defaultIndex = Math.max(0, items.findIndex(item => item.dataset.tapeLink === "wbcd"));
    const wrap = (n: number) => (n % count + count) % count;
    const relative = (index: number, center: number) => wrap(index - center + count / 2) - count / 2;
    let position = defaultIndex, goal = defaultIndex, speed = 0, selected = -1, displayed = -1;
    const track = stage.querySelector<HTMLElement>(".shelf-track")!;
    const belt = stage.querySelector<HTMLElement>(".shelf-belt")!;
    const books = items.map(item => ({
      item, box: item.querySelector<HTMLElement>(".tape-box")!,
      lean: item.querySelector<HTMLElement>(".tape-lean")!,
      gloss: item.querySelector<HTMLElement>(".sleeve-gloss")!,
      world: NaN, side: NaN, openness: NaN, stacking: -1, parked: false
    }));
    let radius = 15, frame = 0, manualFrame = 0;
    let stride = 0, margin = 0, height = 0;
    let centerCell = NaN, lastCamera = NaN, lastDolly = NaN;
    let visible = new Set<number>();
    let wrappingSpine: HTMLAnchorElement | undefined;
    let wheelFinish = 0, wheelPosition = 0;
    let journey: { from: number; to: number; tangent: number; start: number; duration: number } | undefined;
    let drag: { id: number; x: number; y: number; origin: number; horizontal: boolean; unit: number; turnBook: boolean } | undefined;
    let turn = 0, turnFrame = 0, turnTarget = 0, turnDirection = 1;
    let swallowClickUntil = 0;
    let aimed: typeof books[number] | undefined;
    let aimFrame = 0, aimX = 0, aimY = 0;
    let captionMotion: Animation | undefined;
    let pickup: Animation | undefined;
    let returnMotion: Animation | undefined;
    const entrance: Animation[] = [];
    const cleanup = new AbortController();
    const { signal } = cleanup;

    function stopEntrance() { entrance.splice(0).forEach(motion => motion.cancel()); }
    function stopTurn() {
      cancelAnimationFrame(turnFrame);
      turnFrame = 0;
    }
    function setTurn(value: number) {
      const next = Math.max(0, Math.min(1, value));
      if (turn === next) return;
      turn = next;
      const book = books[selected];
      if (book) {
        if (turn) book.box.style.setProperty("--inspect-turn", `${(turn * 80).toFixed(2)}deg`);
        else book.box.style.removeProperty("--inspect-turn");
      }
      const pressed = String(turn >= .5);
      if (turnButton.getAttribute("aria-pressed") !== pressed) turnButton.setAttribute("aria-pressed", pressed);
    }
    function resetTurn() {
      stopTurn();
      if (turn) setTurn(0);
      items[selected]?.removeAttribute("data-turning");
    }
    function cancelDrag() {
      if (!drag) return;
      if (stage.hasPointerCapture(drag.id)) stage.releasePointerCapture(drag.id);
      items[selected]?.removeAttribute("data-turning");
      drag = undefined;
    }
    function toggleTurn() {
      returnMotion?.cancel();
      if (journey || wheelFinish) move(goal, false, "instant");
      turnTarget = (turnFrame ? turnTarget : turn) < .5 ? 1 : 0;
      stopTurn();
      restCover();
      if (reduced.matches) { setTurn(turnTarget); return; }
      const from = turn, start = performance.now();
      function advance(now: number) {
        const t = Math.min(1, (now - start) / 260);
        setTurn(from + (turnTarget - from) * t * t * (3 - 2 * t));
        turnFrame = t < 1 ? requestAnimationFrame(advance) : 0;
      }
      turnFrame = requestAnimationFrame(advance);
    }
    function cancelPickup() {
      pickup?.cancel();
      pickup = undefined;
    }
    shelf.addEventListener("shelf-return", event => {
      const book = items[selected];
      if (event.target !== book || reduced.matches) return;
      returnMotion?.cancel();
      // On a cold WebKit navigation the layout ruler can become available
      // after module evaluation, before the first ResizeObserver callback.
      measure();
      const material = books[selected].lean;
      const sleeve = book.querySelector<HTMLElement>(".sleeve")!;
      const face = sleeve.getBoundingClientRect();
      const origin = (event as CustomEvent<DOMRectReadOnly | null>).detail;
      if (!face.height || !face.width || face.width < sleeve.offsetWidth / 2) return;
      const centerX = face.left + face.width / 2;
      const centerY = face.top + face.height / 2;
      const frame = material.getBoundingClientRect();
      const pivot = `${centerX - frame.left}px ${centerY - frame.top}px`;
      const dx = origin ? origin.left + origin.width / 2 - centerX : 0;
      const dy = origin ? origin.top + origin.height / 2 - centerY : -5;
      const scale = origin ? `${origin.width / face.width} ${origin.height / face.height}` : "1";
      shelf.dataset.returning = "";
      const motion = material.animate([
        { translate:`${dx}px ${dy}px`, scale, transformOrigin:pivot },
        { translate:"0px 0px", scale:"1", transformOrigin:pivot }
      ], { id:"shelf-book-return", duration:origin ? 360 : 160, easing:"cubic-bezier(.24,.06,.18,1)" });
      returnMotion = motion;
      const release = () => {
        if (returnMotion !== motion) return;
        delete shelf.dataset.returning;
        returnMotion = undefined;
      };
      motion.finished.then(release, release);
    }, { signal });
    function pickUpArticle(target: EventTarget | null) {
      const book = items[selected];
      const link = target instanceof Element ? target.closest("a[data-tape-link]") : null;
      if (reduced.matches || journey || drag?.horizontal || !book ||
          (link !== book && link !== caption) || pickup) return;

      // Lift the material inside the native link so a short tap keeps the same hit area.
      // This starts on press; the browser can follow the link as soon as click fires.
      stopEntrance();
      const lean = books[selected].lean;
      const motion = lean.animate([
        { translate: "0 -2px", scale: "1.003", easing: "cubic-bezier(.18,.75,.25,1)" },
        { translate: "0 -9px", scale: "1.018", offset: .34 },
        { translate: "0 -9px", scale: "1.018", offset: .70, easing: "ease-out" },
        { translate: "0 0", scale: "1" }
      ], { id: "shelf-book-pickup", duration: 290 });
      pickup = motion;
      motion.onfinish = () => { if (pickup === motion) pickup = undefined; };
    }
    function restCover() {
      cancelAnimationFrame(aimFrame); aimFrame = 0;
      if (!aimed) return;
      delete aimed.gloss.dataset.aimed;
      aimed.lean.style.transform = "";
      aimed.gloss.style.transform = "";
      aimed = undefined;
    }
    function updateAim() {
      aimFrame = 0;
      if (!aimed) return;
      const b = aimed.item.getBoundingClientRect();
      const unit = (value: number) => Math.max(-1, Math.min(1, value * 2 - 1));
      const x = unit((aimX - b.left) / b.width), y = unit((aimY - b.top) / b.height);
      // Transform only the two moving layers. Inherited variables on the link
      // would also invalidate the lettering and artwork on every pointer frame.
      aimed.lean.style.transform = `translateY(var(--hover-lift,0px)) rotateX(${-y * 3.4}deg) rotateY(${x * 4}deg)`;
      aimed.gloss.style.transform = `translateX(${x * 16 - y * 5}%)`;
    }
    // Only mount the print for a book the reader visits. Keep the previous
    // print in place until its replacement has loaded, even on rapid swipes.
    function preparePlate(index: number) {
      const kind = items[index].dataset.volumeKind!;
      if (plates.has(kind)) return;
      const template = landscape.querySelector<HTMLTemplateElement>(`template[data-landscape="${kind}"]`)!;
      const picture = template.content.querySelector("picture")!;
      const image = picture.querySelector("img")!;
      if (!plates.size) image.fetchPriority = "high";
      image.addEventListener("load", () => {
        if (shelf.dataset.edition === kind) revealPlate(picture);
      });
      plates.set(kind, picture);
      landscape.append(picture);
    }
    function revealPlate(plate: HTMLPictureElement) {
      if (plate.hasAttribute("data-visible")) return;
      if (landscape.querySelector("picture[data-visible]")) landscape.dataset.switching = "";
      for (const picture of plates.values()) picture.toggleAttribute("data-visible", picture === plate);
    }
    function updateResume() {
      const book = items[displayed];
      resume.hidden = true;
      if (!book) return;
      book.removeAttribute("data-marked");
      try {
        const chapter = localStorage.getItem(`txtxx-chapter:${book.dataset.tapeLink}`);
        if (!chapter) return;
        // Atlas resolves the private position itself. Keep the shelf's
        // render-blocking module independent of the graph and its reader.
        const target = book.dataset.volumeKind === "atlas"
          ? new URL("#note", book.href) : new URL(chapter, location.origin);
        if (!target.hash || target.origin !== location.origin) return;
        if (book.dataset.volumeKind === "radar") {
          const archived = target.pathname.match(/^\/papers\/deep-dive\/(\d{4}-\d{2}-\d{2})-[a-z0-9-]+\/$/);
          if (archived) {
            target.pathname = "/papers/" + archived[1] + "/";
            target.hash = "#issue";
          }
        }
        if (book.dataset.volumeKind === "radar"
          ? !/^\/papers\/\d{4}-\d{2}-\d{2}\/$/.test(target.pathname)
          : target.pathname !== book.pathname) return;
        resume.href = target.href;
        resume.dataset.tapeLink = book.dataset.tapeLink;
        resume.setAttribute("aria-label", "续读" + book.dataset.title);
        book.setAttribute("data-marked", "");
        resume.hidden = false;
      } catch { /* Reading remains available when browser storage is disabled. */ }
    }
    function showCaption(index: number, animate: boolean) {
      if (displayed === index) return;
      const item = items[index];
      const direction = Math.sign(relative(index, displayed)) || 1;
      displayed = index;
      preparePlate(index);
      const kind = item.dataset.volumeKind!;
      shelf.dataset.edition = kind;
      const picture = plates.get(kind)!;
      if (picture.querySelector("img")!.naturalWidth) revealPlate(picture);
      caption.href = item.href;
      caption.dataset.tapeLink = item.dataset.tapeLink;
      title.textContent = item.dataset.title!;
      updateResume();
      captionMotion?.cancel();
      if (animate && !reduced.matches) {
        captionMotion = caption.animate([{ translate: `0 ${direction * .28}em`, opacity: .62 }, { translate: "0 0", opacity: 1 }],
          { duration: 145, easing: "ease-out" });
      }
    }
    function poseBook(world: number) {
      const book = books[wrap(world)];
      const offset = world - position;
      const distance = Math.abs(offset);
      const side = distance >= 1 ? Math.sign(offset) : offset + Math.sin(Math.PI * offset) / Math.PI;
      if (book.world !== world || book.side !== side) {
        const x = world * stride + side * margin;
        book.item.style.transform = `translate3d(calc(-50% + ${x.toFixed(2)}px),-50%,0)`;
        book.world = world;
        book.side = side;
      }

      const t = Math.max(0, 1 - distance);
      const open = t * t * (3 - 2 * t);
      if (open !== book.openness) {
        // Transform just this rigid book. No inherited style changes reach its printed artwork.
        book.box.style.transform = `perspective(1500px) translate3d(0,${(-open * height * .033).toFixed(2)}px,${(open * height * .10).toFixed(2)}px) rotateZ(${(-3.2 * open).toFixed(2)}deg) rotateX(${(-.25 - 1.5 * open).toFixed(2)}deg) rotateY(calc(${(-2 - 81 * open).toFixed(2)}deg + var(--inspect-turn, 0deg)))`;
        book.openness = open;
      }
      const stacking = Math.round(open * 10);
      if (stacking !== book.stacking) {
        book.item.style.zIndex = String(2 + stacking);
        book.stacking = stacking;
      }
      const parked = distance >= 1;
      if (parked !== book.parked) {
        book.item.toggleAttribute("data-parked", parked);
        book.parked = parked;
      }
    }

    function render() {
      if (!stride) return;
      const center = Math.round(position);
      const left = Math.min(radius, Math.floor(count / 2));
      const right = Math.min(radius, count - left - 1);

      // On a short shelf the last spine changes sides in plain sight. Fade by
      // travel distance so a drag can stop or reverse anywhere in the turn.
      const edge = count > 2 && left + right + 1 === count && position !== center
        ? items[wrap(position > center ? center - left : center + right)]
        : undefined;
      if (wrappingSpine && wrappingSpine !== edge) {
        wrappingSpine.style.opacity = "";
        wrappingSpine.style.visibility = "";
      }
      if (edge) {
        const fade = Math.min(1, Math.abs(position - center) / .42);
        edge.style.opacity = String(1 - fade * fade * (3 - 2 * fade));
        edge.style.visibility = fade === 1 ? "hidden" : "";
      }
      wrappingSpine = edge;
      if (center !== centerCell) {
        const next = new Set<number>();
        for (let world = center - left; world <= center + right; world++) {
          const i = wrap(world);
          next.add(i);
          if (!visible.has(i)) items[i].removeAttribute("data-offstage");
          poseBook(world);
        }
        for (const i of visible) if (!next.has(i)) items[i].setAttribute("data-offstage", "");
        visible = next;
        centerCell = center;
      } else {
        // The neighbours at the hinge turn independently. Every other spine rides the belt.
        for (let world = center - 1; world <= center + 1; world++) {
          if (visible.has(wrap(world)) && books[wrap(world)].world === world) poseBook(world);
        }
      }
      const camera = -position * stride;
      if (lastCamera !== camera) {
        belt.style.transform = `translate3d(${camera.toFixed(2)}px,0,0)`;
        lastCamera = camera;
      }
      const dolly = reduced.matches ? 0 : Math.round(Math.min(1, Math.abs(speed) / 10) * 1000) / 1000;
      if (lastDolly !== dolly) {
        track.style.transform = `scale(${1 - dolly*.065}) translateY(${-dolly*4}px)`;
        lastDolly = dolly;
      }
      showCaption(wrap(center), Boolean(journey || drag?.horizontal));
    }
    function renderManualFrame() {
      if (!manualFrame) manualFrame = requestAnimationFrame(() => { manualFrame = 0; render(); });
    }
    function markSelected(index: number, writeUrl: boolean) {
      if (selected !== index) {
        if (selected >= 0) {
          bookmarks.get(items[selected].dataset.tapeLink!)?.removeAttribute("aria-current");
          delete items[selected].dataset.active; items[selected].removeAttribute("aria-current");
          items[selected].tabIndex = -1; options[selected].removeAttribute("aria-current");
        }
        selected = index;
        bookmarks.get(items[index].dataset.tapeLink!)?.setAttribute("aria-current", "true");
        items[index].dataset.active = "true"; items[index].setAttribute("aria-current", "true");
        items[index].tabIndex = 0; options[index].setAttribute("aria-current", "true");
      }
      if (writeUrl) {
        const url = new URL(location.href);
        if (url.hash.startsWith("#book-")) url.hash = "";
        url.searchParams.set("tape", items[index].dataset.tapeLink!);
        history.replaceState(history.state, "", url);
      }
    }
    function endWheel() {
      clearTimeout(wheelFinish);
      wheelFinish = 0;
    }
    function settle() {
      endWheel();
      cancelAnimationFrame(manualFrame); manualFrame = 0;
      if (frame) cancelAnimationFrame(frame);
      frame = 0; journey = undefined; speed = 0;
      position = goal = wrap(Math.round(goal));
      delete shelf.dataset.travelling;
      render();
      if (live.textContent !== items[selected].dataset.title) live.textContent = items[selected].dataset.title!;
      if (document.activeElement === stage) items[selected].focus({ preventScroll: true });
    }
    function travelFrame(now: number) {
      frame = 0;
      if (!journey) return;
      const { from, to, tangent, start, duration } = journey;
      const t = Math.max(0, Math.min(1, (now-start)/duration));
      if (t === 1) { settle(); return; }
      // Hermite interpolation retains the incoming velocity on a mid-trip retarget.
      const d = to - from, u = 1 - t;
      position = from + d*t*t*(3-2*t) + tangent*t*u*u;
      speed = (6*d*t*u + tangent*(1-4*t+3*t*t))*1000/duration;
      render();
      frame = requestAnimationFrame(travelFrame);
    }
    function move(to: number, writeUrl = true, motion: "browse" | "instant" | "bookmark" = "browse") {
      returnMotion?.cancel();
      cancelDrag();
      resetTurn();
      endWheel();
      cancelAnimationFrame(manualFrame); manualFrame = 0;
      if (frame) cancelAnimationFrame(frame);
      frame = 0; stopEntrance(); cancelPickup(); restCover();
      goal = Math.round(to);
      preparePlate(wrap(goal));
      markSelected(wrap(goal), writeUrl);
      const delta = goal - position;
      if (motion === "instant" || reduced.matches || Math.abs(delta) < .005) { settle(); return; }
      const duration = motion === "bookmark" ? Math.min(540, 265 + Math.abs(delta) * 52) : Math.min(4500, 430 + Math.sqrt(Math.abs(delta))*120 + Math.abs(delta)*88);
      const limit = Math.min(Math.abs(delta)*1.8, 5);
      const tangent = Math.max(-limit, Math.min(limit, speed * duration/1000));
      journey = { from: position, to: goal, tangent, start: performance.now(), duration };
      shelf.dataset.travelling = "";
      frame = requestAnimationFrame(travelFrame);
    }
    function restore() {
      const url = new URL(location.href);
      const fragment = url.hash.startsWith("#book-") ? url.hash.slice(6) : "";
      const fromBookmark = bookmarks.has(fragment);
      const slug = fromBookmark ? fragment : url.searchParams.get("tape");
      const index = items.findIndex(item => item.dataset.tapeLink === slug);
      move(index === -1 ? defaultIndex : index, fromBookmark, "instant");
    }
    function filterDirectory() {
      const q = search.value.trim().toLocaleLowerCase();
      let matches = 0;
      options.forEach((link,i) => {
        const lookup = [items[i].dataset.title, items[i].dataset.label, link.dataset.category, link.textContent].join(" ").toLocaleLowerCase();
        const match = !q || lookup.includes(q);
        link.parentElement!.hidden = !match;
        if (match) matches++;
      });
      empty.hidden = matches > 0;
    }
    for (const [slug, bookmark] of bookmarks) {
      const index = items.findIndex(item => item.dataset.tapeLink === slug);
      bookmark.addEventListener("click", event => {
        if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        directory.open = false;
        if (index === selected && journey) return;
        move(position + relative(index, position), true, "bookmark");
      }, {signal});
    }
    search.addEventListener("input", filterDirectory);
    directory.addEventListener("toggle", () => {
      if (!directory.open) { search.value=""; filterDirectory(); }
    });
    directory.addEventListener("click", event => {
      const link = (event.target as Element).closest<HTMLAnchorElement>("[data-select-volume]");
      if (!link || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const index = options.indexOf(link), center = Math.round(position);
      directory.open = false;
      stage.focus({ preventScroll: true });
      move(center - wrap(center) + index);
    });
    document.addEventListener("pointerdown", event => {
      if (directory.open && !directory.contains(event.target as Node)) directory.open = false;
    }, { signal, passive:true });
    stage.addEventListener("click", event => {
      const link = (event.target as Element).closest<HTMLAnchorElement>(".tape");
      if (!link || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      if (performance.now() < swallowClickUntil) { event.preventDefault(); return; }
      const index = items.indexOf(link);
      if (index === selected && !journey) {
        if (!resume.hidden && (event.target as Element).closest(".ribbon-edge")) {
          event.preventDefault();
          resume.click();
          return;
        }
        if (event.detail === 0) pickUpArticle(link);
        return;
      }
      event.preventDefault();
      move(position + relative(index, position));
    });
    caption.addEventListener("click", event => {
      if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      if (journey) move(displayed, true, "instant");
      else if (event.detail === 0) pickUpArticle(caption);
    });
    shelf.querySelectorAll<HTMLButtonElement>("[data-step]").forEach(button =>
      button.addEventListener("click", () => move(goal + Number(button.dataset.step))));
    turnButton.hidden = false;
    turnButton.addEventListener("click", toggleTurn, { signal });
    shelf.addEventListener("keydown", event => {
      if (event.key === "Escape" && directory.open) { directory.open=false; summary.focus(); return; }
      if (directory.contains(event.target as Node) || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      if (event.key === "Enter" && !event.repeat) pickUpArticle(event.target);
      if (!["ArrowLeft","ArrowRight","Home","End"].includes(event.key)) return;
      event.preventDefault();
      if (stage.contains(event.target as Node)) stage.focus({ preventScroll:true });
      if (event.key === "Home" || event.key === "End") move(Math.round(position)-wrap(Math.round(position))+(event.key === "Home" ? 0 : count-1));
      else move(goal+(event.key === "ArrowRight" ? 1 : -1));
    });
    // Sideways trackpad movement follows the shelf. Ordinary vertical scrolling and pinch zoom pass through.
    stage.addEventListener("wheel", event => {
      if (event.ctrlKey || event.metaKey || drag?.horizontal) return;
      const delta = event.shiftKey && !event.deltaX ? event.deltaY : event.deltaX;
      if (!delta || (!event.shiftKey && Math.abs(delta) <= Math.abs(event.deltaY))) return;
      event.preventDefault();
      if (!wheelFinish) {
        returnMotion?.cancel();
        wheelPosition = position;
        resetTurn();
        stopEntrance(); cancelPickup(); restCover();
        cancelAnimationFrame(frame); frame = 0; journey = undefined; speed = 0;
      }
      const multiplier = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.clientWidth : 1;
      const width = Math.max(40, stride);
      wheelPosition += delta * multiplier / width;
      goal = Math.round(wheelPosition);
      if (!reduced.matches) {
        position = wheelPosition;
        shelf.dataset.travelling = "";
        renderManualFrame();
      }
      endWheel();
      wheelFinish = window.setTimeout(() => move(goal), 100);
    }, { passive:false, signal });
    shelf.addEventListener("pointerdown", event => {
      returnMotion?.cancel();
      if (event.isPrimary && event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
        pickUpArticle(event.target);
      }
    }, { passive: true, signal });
    shelf.addEventListener("pointercancel", cancelPickup, { signal });
    shelf.addEventListener("contextmenu", cancelPickup, { signal });
    stage.addEventListener("pointerdown", event => {
      if (wheelFinish) move(Math.round(wheelPosition), true, "instant");
      if (!event.isPrimary) {
        const wasBrowsing = drag?.horizontal && !drag.turnBook;
        cancelDrag();
        if (wasBrowsing) move(Math.round(position));
        return;
      }
      if (event.button || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      // A fresh tap is an intentional click even immediately after releasing a drag.
      swallowClickUntil = 0;
      stopEntrance();
      const turnBook = !journey && event.target instanceof Element && items[selected]?.contains(event.target);
      if (turnBook) stopTurn();
      drag = { id:event.pointerId, x:event.clientX, y:event.clientY, origin:turnBook ? turn : position,
        horizontal:false, turnBook, unit:turnBook ? Math.max(84, items[selected].offsetWidth * .7) : Math.max(36,stride) };
    });
    stage.addEventListener("pointermove", event => {
      if (drag && drag.id === event.pointerId) {
        const dx=event.clientX-drag.x, dy=event.clientY-drag.y;
        if (!drag.horizontal && Math.abs(dy)>9 && Math.abs(dy)>Math.abs(dx)*1.25) { cancelPickup(); drag=undefined; return; }
        if (!drag.horizontal && Math.abs(dx)>8 && Math.abs(dx)>Math.abs(dy)*1.25) {
          cancelPickup(); drag.horizontal=true;
          stage.setPointerCapture(event.pointerId); restCover();
          if (drag.turnBook) {
            // At either endpoint both initial drag directions can pick up the book.
            // Between endpoints keep the direction from the previous gesture.
            if (drag.origin <= .001) turnDirection = Math.sign(dx);
            else if (drag.origin >= .999) turnDirection = -Math.sign(dx);
            items[selected].setAttribute("data-turning", "");
          } else {
            resetTurn();
            drag.origin = position;
            if(frame) cancelAnimationFrame(frame); frame=0; journey=undefined; speed=0;
            shelf.dataset.travelling="";
          }
        }
        if (drag.horizontal) {
          // Move the camera with the finger. Reduced motion advances on release.
          if (!reduced.matches) {
            if (drag.turnBook) setTurn(drag.origin + turnDirection * dx / drag.unit);
            else { position=drag.origin-dx/drag.unit; renderManualFrame(); }
          }
          return;
        }
      }
      if (event.pointerType!=="mouse" || journey || !mouse.matches || reduced.matches ||
        !(event.target instanceof Element) || !items[selected].contains(event.target)) { if(aimed) restCover(); return; }
      if (!aimed) {
        aimed = books[selected];
        aimed.gloss.dataset.aimed = "";
      }
      aimX = event.clientX;
      aimY = event.clientY;
      if(!aimFrame) aimFrame=requestAnimationFrame(updateAim);
    }, {passive:true});
    function finishDrag(event: PointerEvent) {
      if (!drag || drag.id!==event.pointerId) return;
      const completed=drag; drag=undefined;
      if (!completed.horizontal) return;
      if(stage.hasPointerCapture(event.pointerId)) stage.releasePointerCapture(event.pointerId);
      swallowClickUntil=performance.now()+280;
      if (completed.turnBook) {
        items[selected].removeAttribute("data-turning");
        if (event.type !== "pointercancel") setTurn(completed.origin + turnDirection * (event.clientX-completed.x)/completed.unit);
        return;
      }
      const moved=(completed.x-event.clientX)/completed.unit;
      const shift=Math.abs(moved)>.4 && Math.abs(moved)<1 ? Math.sign(moved) : Math.round(moved);
      move(event.type==="pointercancel" ? Math.round(position) : Math.round(completed.origin)+shift);
    }
    stage.addEventListener("pointerup", finishDrag);
    stage.addEventListener("pointercancel", finishDrag);
    stage.addEventListener("pointerleave", () => { restCover(); if(drag && !drag.horizontal) drag=undefined; });
    stage.addEventListener("dragstart",event=>event.preventDefault());

    function measure() {
      // The ruler resolves the responsive CSS pitch and centre clearance once per resize.
      const ruler = getComputedStyle(stage, "::after");
      const nextStride = parseFloat(ruler.width);
      const nextMargin = parseFloat(ruler.height);
      const nextHeight = items[0].offsetHeight;
      const nextRadius = Math.ceil(stage.clientWidth / (2 * Math.max(1, nextStride))) + 2;
      if (stride === nextStride && margin === nextMargin && height === nextHeight && radius === nextRadius) return;
      stride = nextStride; margin = nextMargin; height = nextHeight; radius = nextRadius;
      books.forEach(book => { book.world = NaN; book.openness = NaN; });
      centerCell = lastCamera = NaN;
      render();
    }
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    for (const item of items) { item.tabIndex=-1; delete item.dataset.active; item.removeAttribute("aria-current"); }
    for (const bookmark of bookmarks.values()) bookmark.removeAttribute("aria-current");
    options.forEach(link => link.removeAttribute("aria-current"));
    visible = new Set(items.flatMap((item,i) => item.hasAttribute("data-offstage") ? [] : [i]));
    restore(); measure();
    shelf.dataset.shelfReady="true";
    const entry=performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming|undefined;
    if (!reduced.matches && !location.search && !location.hash && entry?.type==="navigate" && !document.referrer.startsWith(location.origin+"/")) {
      let first=true;
      try { first=!sessionStorage.getItem("txtxx-shelf-introduced"); sessionStorage.setItem("txtxx-shelf-introduced","1"); } catch {}
      if(first) for (const [i,item] of items.entries()) {
        const slot=relative(i,position);
        if(Math.abs(slot)>Math.min(radius,9)) continue;
        entrance.push(item.animate([{translate:"0 19px"},{translate:"0 0"}],
          {id:"tape-shelf-entrance",duration:560,delay:45*Math.abs(slot),fill:"backwards",easing:"cubic-bezier(.19,.83,.18,1)"}));
      }
    }
    window.addEventListener("popstate", restore, {signal});
    window.addEventListener("pageshow", e=>{ if(e.persisted) { restore(); updateResume(); } }, {signal});
    window.addEventListener("storage", event => {
      if (!event.key || event.key.startsWith("txtxx-chapter:")) updateResume();
    }, {signal});
    window.addEventListener("pagehide", ()=>{ returnMotion?.cancel(); cancelDrag(); resetTurn(); stopEntrance(); cancelPickup(); restCover(); settle(); }, {signal});
    reduced.addEventListener("change", ()=>{ returnMotion?.cancel(); cancelDrag(); stopTurn(); stopEntrance(); cancelPickup(); restCover(); captionMotion?.cancel(); settle(); }, {signal});
    document.addEventListener("astro:before-swap",()=>{ observer.disconnect(); cleanup.abort(); endWheel(); stopTurn(); stopEntrance(); cancelPickup(); restCover(); if(frame) cancelAnimationFrame(frame); cancelAnimationFrame(manualFrame); },{once:true,signal});
  }
}
initializeShelves();
document.addEventListener("astro:page-load", initializeShelves);
