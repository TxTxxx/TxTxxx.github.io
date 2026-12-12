const key = "txtxx-chapter:atlas";

type ScrollArea = Pick<HTMLElement, "scrollTop" | "clientHeight" | "scrollHeight">;

export function markNote(paper: string, area: ScrollArea, relations: boolean) {
  const distance = area.scrollHeight - area.clientHeight;
  const progress = distance > 0 ? Math.max(0, Math.min(1, area.scrollTop / distance)) : 0;
  try {
    localStorage.setItem(key, JSON.stringify({ paper, progress, relations }));
  } catch { /* Private browsing can disable persistent storage. */ }
}

export function readNote(hasNote?: (id: string) => boolean) {
  try {
    const mark = JSON.parse(localStorage.getItem(key) ?? "null");
    if (!mark) return null;
    const { paper, progress, relations } = mark;
    if (typeof paper !== "string" || !paper || !Number.isFinite(progress) ||
        progress < 0 || progress > 1 || (hasNote && !hasNote(paper))) {
      localStorage.removeItem(key);
      return null;
    }
    return { paper, progress: progress as number, relations: relations === true };
  } catch { return null; }
}
