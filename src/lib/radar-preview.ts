type Sample = { title: string; summary: string; plate?: string; alt?: string; paper: number };
type Index = Record<string, Sample>;

// Leave the reader mounted so a preview cannot reset its current paper,
// selected figure, scroll position, or expanded notes.
export function createReceiver(station: HTMLElement) {
  const reader = station.querySelector<HTMLElement>(".issue-body")!;
  const surface = reader.querySelector<HTMLElement>("[data-listening]")!;
  const link = surface.querySelector<HTMLAnchorElement>("[data-preview-link]")!;
  const title = link.querySelector("h2")!;
  const text = link.querySelector("p")!;
  const screen = link.querySelector<HTMLElement>(".screen")!;
  let archive: Promise<Index> | undefined;
  let preview: HTMLImageElement | undefined;
  let revision = 0;
  let timer: number | undefined;

  async function receive(id?: string, label = "") {
    const ticket = ++revision;
    clearTimeout(timer);
    surface.hidden = !id;
    reader.toggleAttribute("data-previewing", !!id);
    screen.replaceChildren();
    // Clearing the timer alone cannot stop a thumbnail already being decoded.
    preview?.removeAttribute("src");
    if (!id) return;
    screen.hidden = true;
    title.textContent = label;
    text.textContent = "";
    link.href = "/papers/" + id + "/";
    // The dated link remains usable even if the optional index is offline.
    archive ??= fetch("/papers/dial.json").then(response => {
      if (!response.ok) throw new Error("Missing dial index");
      return response.json();
    }).catch(() => {
      // Share the in-flight request, but retry on the next tune after a failure.
      archive = undefined;
      return {};
    });
    const sample = (await archive)[id];
    if (revision !== ticket || !sample) return;
    title.textContent = sample.title;
    text.textContent = sample.summary;
    if (sample.paper > 1) link.hash = "paper-" + sample.paper;
    const plate = sample.plate;
    if (!plate) return;
    screen.hidden = false;
    // Crossing dozens of marks should fetch only the plate we pause on.
    timer = window.setTimeout(async () => {
      if (revision !== ticket) return;
      const image = preview ??= new Image();
      image.alt = sample.alt || "";
      image.src = plate;
      try {
        await image.decode();
        if (revision === ticket) screen.replaceChildren(image);
      } catch {
        if (revision === ticket) screen.hidden = true;
      }
    }, 140);
  }
  return receive;
}
