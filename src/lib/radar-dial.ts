import { createReceiver } from "./radar-preview";

type Broadcast = [id: string, date: string, title: string];

// Each bearing is a permanent slot. Moving along the archive retunes only
// the bearings whose issues have fallen outside the twelve visible dates.
function tune(station: HTMLElement) {
  const scope = station.querySelector<HTMLElement>(".scope")!;
  const signals = [...scope.querySelectorAll<HTMLAnchorElement>(".signal")];
  const broadcasts: Broadcast[] = JSON.parse(station.querySelector("[data-broadcasts]")!.textContent!);
  const current = Number(scope.querySelector<HTMLAnchorElement>("[aria-current]")!.dataset.index);
  const last = broadcasts.length - 1;
  const dates = [...station.querySelectorAll<HTMLAnchorElement>("[data-dial-date]")];
  const preview = station.querySelector<HTMLAnchorElement>("[data-reception]")!;
  const date = preview.querySelector("time")!;
  const number = preview.querySelector("b")!;
  const title = preview.querySelector<HTMLElement>(".broadcast span")!;
  const name = preview.querySelector<HTMLElement>(".broadcast strong")!;
  const compact = matchMedia("(max-width:700px)");
  const picks = [...station.querySelectorAll<HTMLAnchorElement>("[data-paper-select]")];
  const receive = createReceiver(station);
  const close = station.querySelector<HTMLButtonElement>(".return")!;
  const tuner = station.querySelector<HTMLElement>(".tuner");
  const range = tuner?.querySelector("input");
  let selected = current;
  let angle = Number(signals.find(s => s.hasAttribute("aria-current"))!.dataset.bearing);
  let currentHref = "#issue";
  let currentTitle = broadcasts[current][2];

  function updateSlot(signal: HTMLAnchorElement, index: number) {
    const [id, day, headline] = broadcasts[index];
    const name = headline.split(/\s+·\s+|[：:]/, 1)[0].trim();
    const label = name.replace(/[^\x00-\x7F]/g, "xx").length <= Number(signal.dataset.limit)
      ? name : day.slice(5).replace("-", ".");
    const here = index === current;
    const short = picks.find(item => item.hasAttribute("aria-current"))?.querySelector("span")?.textContent;
    signal.querySelector("span")!.textContent = here && short && short.length <= 10 ? short : label;
    signal.href = here ? currentHref : "/papers/" + id + "/";
    signal.dataset.index = String(index);
    signal.dataset.date = day;
    signal.dataset.title = headline;
    signal.dataset.issue = String(last + 1 - index).padStart(3, "0");
    signal.setAttribute("aria-label", day + "，" + (here ? currentTitle : headline));
    if (here) signal.setAttribute("aria-current", "page");
    else signal.removeAttribute("aria-current");
  }

  function select(index: number, scrub = false) {
    if (index === selected) return;
    selected = index;
    const start = Math.max(0, Math.min(index - 5, broadcasts.length - signals.length));
    for (const slot of signals) {
      const old = Number(slot.dataset.index);
      if (scrub || index === current) {
        const next = start + ((old - start) % signals.length + signals.length) % signals.length;
        if (next !== old) updateSlot(slot, next);
      }
      slot.toggleAttribute("data-tuned", Number(slot.dataset.index) === index);
    }
    const signal = signals.find(slot => Number(slot.dataset.index) === index)!;
    // Follow the short arc across north, including during a long drag.
    angle += ((Number(signal.dataset.bearing) - angle) % 360 + 540) % 360 - 180;
    scope.style.setProperty("--bearing", angle + "deg");
    scope.dataset.engaged = "";
    preview.href = signal.href;
    date.dateTime = signal.dataset.date!;
    date.textContent = date.dateTime.replaceAll("-", ".");
    number.textContent = signal.dataset.issue!;
    describe();
    preview.toggleAttribute("data-preview", index !== current);
    close.hidden = index === current;
    void receive(index === current ? undefined : broadcasts[index][0], broadcasts[index][2]);
    for (const link of dates) link.toggleAttribute("data-tuned", link.dataset.dialDate === signal.dataset.date);
    syncScale();
  }

  function describe() {
    const text = selected === current ? "" : broadcasts[selected][2];
    const [alias, ...summary] = text.split(/\s+·\s+|[：:]/);
    const split = !compact.matches && summary.length && /^[a-z\d]/i.test(alias);
    name.textContent = split ? alias : "";
    name.style.setProperty("--fit", (58 / Math.max(alias.length, 1)).toFixed(2) + "vw");
    title.textContent = split ? summary.join(" · ") : text;
  }
  compact.addEventListener("change", describe);
  function syncScale() {
    if (!range || !tuner) return;
    const [,day,headline] = broadcasts[selected];
    range.value = String(last - selected);
    range.setAttribute("aria-valuetext", day + "，" + (selected === current ? currentTitle : headline));
    tuner.style.setProperty("--position", (last - selected) * 100 / last + "%");
  }
  function updatePaper() {
    const pick = picks.find(item => item.hasAttribute("aria-current"));
    if (!pick) return;
    currentHref = pick.hash === "#paper-1" ? "#issue" : pick.hash;
    currentTitle = pick.getAttribute("aria-label")!;
    select(current);
    updateSlot(signals.find(s => Number(s.dataset.index) === current)!, current);
    const today = dates.find(link => link.hasAttribute("aria-current"));
    if (today) today.href = currentHref;
    preview.href = currentHref;
    syncScale();
  }
  updatePaper();
  station.addEventListener("paper-change", updatePaper);
  const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  if (navigation?.type === "back_forward" || document.referrer.startsWith(location.origin + "/papers/")) {
    scope.dataset.engaged = "";
  }

  function returnToIssue() {
    select(current, true);
    range?.focus({preventScroll:true});
  }
  close.addEventListener("click", returnToIssue);
  station.addEventListener("keydown", event => {
    if (event.key !== "Escape" || selected === current || event.defaultPrevented) return;
    event.preventDefault();
    returnToIssue();
  });
  for (const link of dates) {
    const index = broadcasts.findIndex(([,day]) => day === link.dataset.dialDate);
    if (index < 0) continue;
    link.addEventListener("pointerenter", event => { if (event.pointerType === "mouse") select(index, true); });
    link.addEventListener("focus", () => select(index, true));
  }
  let signalHover: number | undefined;
  for (const signal of signals) {
    const index = () => Number(signal.dataset.index);
    // Passing through the dial while scrolling must not replace the reader.
    signal.addEventListener("pointermove", event => {
      if (event.pointerType !== "mouse" || event.buttons || selected === index() || signalHover !== undefined) return;
      signalHover = window.setTimeout(() => {
        signalHover = undefined;
        select(index());
      }, 85);
    });
    signal.addEventListener("pointerleave", () => {
      clearTimeout(signalHover);
      signalHover = undefined;
    });
    signal.addEventListener("focus", () => {
      if (signal.matches(":focus-visible")) select(index());
    });
    signal.addEventListener("click", event => {
      if (!event.detail || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
          selected === index() || (event instanceof PointerEvent && event.pointerType === "mouse")) return;
      event.preventDefault();
      select(index());
    });
  }
  scope.addEventListener("keydown", event => {
    if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
    const step = event.key === "ArrowLeft" ? 1 : event.key === "ArrowRight" ? -1 : 0;
    if (!step && event.key !== "Escape") return;
    event.preventDefault();
    select(step ? Math.max(0, Math.min(last, selected + step)) : current, true);
    signals.find(s => Number(s.dataset.index) === selected)?.focus({ preventScroll:true });
  });

  if (tuner && range) {
    tuner.hidden = false;
    let down: PointerEvent | undefined;
    range.addEventListener("pointerdown", event => {
      down = event.isPrimary && !event.button ? event : undefined;
    });
    range.addEventListener("click", event => {
      const start = down;
      down = undefined;
      if (!start || !event.detail || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      // A drag parks the needle. A mouse click opens the tuned edition.
      // On touch, the date, title or lit signal opens the selection.
      if (start.pointerType === "mouse" && Math.hypot(start.clientX - event.clientX, start.clientY - event.clientY) < 4) {
        preview.click();
      }
    });
    const scrub = (index: number) => {
      scope.dataset.scrubbing = "";
      select(index, true);
    };
    range.addEventListener("input", () => scrub(last - range.valueAsNumber));
    // Avoid retuning when a pointer simply crosses the ruler to reach the paper.
    let hover: number | undefined;
    let origin = 0;
    let engaged = false;
    range.addEventListener("pointerenter", event => {
      origin = event.clientX;
      engaged = false;
    });
    range.addEventListener("pointermove", event => {
      if (event.pointerType !== "mouse" || event.buttons) return;
      const rect = tuner.querySelector(".ruler")!.getBoundingClientRect();
      const fraction = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
      const index = last - Math.round(fraction * last);
      clearTimeout(hover);
      engaged ||= Math.abs(event.clientX - origin) > 5;
      if (engaged) scrub(index);
      else hover = window.setTimeout(() => { engaged = true; scrub(index); }, 110);
    });
    range.addEventListener("keydown", event => {
      clearTimeout(hover);
      if (event.key === "Enter") { event.preventDefault(); preview.click(); }
      if (event.key === "Escape") select(current, true);
    });
    const settle = () => { clearTimeout(hover); scope.removeAttribute("data-scrubbing"); };
    range.addEventListener("pointerdown", settle);
    range.addEventListener("change", settle);
    range.addEventListener("pointerleave", settle);
    range.addEventListener("blur", settle);
    range.addEventListener("pointercancel", () => { down = undefined; settle(); select(current, true); });
  }
  station.addEventListener("pointerleave", event => {
    if (event instanceof PointerEvent && event.pointerType === "mouse" && !event.buttons &&
        !scope.querySelector(":focus-visible") && !range?.matches(":focus-visible")) select(current, true);
  });
  station.querySelector(".edition-navigation")?.addEventListener("pointerleave", () => select(current, true));
  window.addEventListener("pageshow", () => { select(current, true); syncScale(); });
}

document.querySelectorAll<HTMLElement>("[data-observatory]").forEach(tune);
