// Keep the complete link list in HTML for native navigation, including when offline.
type ArchiveState = { open: boolean; query: string; month: string; page: number; matches?: string[] };
type EntryState = { paperArchive?: ArchiveState; [key: string]: unknown };
const nav = (window as Window & { navigation?: {
  currentEntry: { getState(): EntryState | undefined } | null;
  updateCurrentEntry(options: { state: EntryState }): void;
} }).navigation;
const entryState = (): EntryState | undefined => nav?.currentEntry ? nav.currentEntry.getState() : history.state;
const normalize = (query: string) => query.trim().toLocaleLowerCase().replace(/\s+/g, " ");

function enhanceArchive(root: HTMLDetailsElement, saved?: ArchiveState) {
  const search = root.querySelector<HTMLInputElement>("input")!;
  const month = root.querySelector<HTMLSelectElement>("select")!;
  const status = root.querySelector<HTMLElement>(".archive-status")!;
  const pageLabel = root.querySelector<HTMLElement>("[data-page]")!;
  const previous = root.querySelector<HTMLButtonElement>("[data-previous]")!;
  const next = root.querySelector<HTMLButtonElement>("[data-next]")!;
  const rows = [...root.querySelectorAll<HTMLLIElement>("li")].map(element => ({
    element, id: element.querySelector("a")!.id.slice("issue-".length)
  }));
  let page = Math.max(0, saved?.page || 0);
  search.value = saved?.query || "";
  month.value = saved?.month || "";

  // A cold Back traversal must restore filtered rows before the transition takes its snapshot.
  let matchedQuery = normalize(search.value);
  let matches = saved?.matches ? new Set(saved.matches) : undefined;
  let index: Record<string, string> | undefined;
  let loading = false;
  let failed = false;
  async function loadIndex() {
    loading = true;
    try {
      const response = await fetch("/papers/archive-search.json");
      if (!response.ok) throw new Error(String(response.status));
      index = await response.json();
    } catch { failed = true; }
    loading = false;
    update();
  }

  function update() {
    const query = normalize(search.value);
    if (query !== matchedQuery) { matches = undefined; matchedQuery = query; }
    if (query && !matches && !index && !failed) {
      if (!loading) void loadIndex();
      status.textContent = "正在载入全文索引…";
      previous.disabled = next.disabled = true;
      return;
    }
    const terms = query.split(" ");
    if (query && !matches && index) {
      const texts = index;
      matches = new Set(rows.filter(({ id, element }) =>
        terms.every(term => (texts[id] ?? element.textContent.toLocaleLowerCase()).includes(term))
      ).map(row => row.id));
    }
    const filtered = rows.filter(({ id, element }) =>
      (!month.value || element.dataset.month === month.value)
      && (!query || (matches ? matches.has(id) : terms.every(term => element.textContent.toLocaleLowerCase().includes(term))))
    );
    const pages = Math.max(1, Math.ceil(filtered.length / 8));
    page = Math.min(page, pages - 1);
    const visible = new Set(filtered.slice(page * 8, (page + 1) * 8));
    for (const row of rows) row.element.hidden = !visible.has(row);
    const message = filtered.length ? `找到 ${filtered.length} 期收录` : "没有匹配的收录，请更换关键词或月份。";
    status.textContent = query && failed ? "全文索引暂时无法载入，当前按收录标题查找。" + message : message;
    pageLabel.textContent = `${page + 1} / ${pages}`;
    previous.disabled = page === 0;
    next.disabled = page === pages - 1;
  }
  function remember() {
    const paperArchive = { open: root.open, query: search.value, month: month.value, page, matches: matches && [...matches] };
    const state = { ...entryState(), paperArchive };
    if (nav?.currentEntry) nav.updateCurrentEntry({ state });
    else history.replaceState(state, "");
  }
  root.addEventListener("click", event => {
    if (event.target instanceof Element && event.target.closest("a[href]")) remember();
  });
  root.addEventListener("toggle", remember);
  search.addEventListener("input", () => { failed = false; page = 0; update(); });
  search.addEventListener("change", remember);
  month.addEventListener("change", () => { page = 0; update(); remember(); });
  previous.addEventListener("click", () => { page--; update(); remember(); });
  next.addEventListener("click", () => { page++; update(); remember(); });
  root.querySelectorAll<HTMLElement>(".archive-controls, .archive-status, .archive-pagination").forEach(el => { el.hidden = false; });
  update();
  if (!saved?.open) remember();
}

for (const root of document.querySelectorAll<HTMLDetailsElement>("[data-paper-archive]")) {
  // Only bring the search into view when opened explicitly, never on Back.
  root.querySelector("summary")?.addEventListener("click", () => {
    if (!root.open) requestAnimationFrame(() => {
      if (root.open) root.scrollIntoView({ block: "start" });
    });
  });
  const saved = entryState()?.paperArchive;
  if (saved?.open) root.open = true;
  if (root.open) enhanceArchive(root, saved);
  else root.addEventListener("toggle", function open() {
    if (!root.open) return;
    root.removeEventListener("toggle", open);
    enhanceArchive(root, saved);
  });
}
