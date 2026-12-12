// Keep the selected row on its history entry. Two visits to the same archive
// can have different searches, pagination and scroll positions.
(() => {
  const navigation = window.navigation;
  const path = url => new URL(url).pathname.replace(/\/+$/, "");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const stateOf = entry => entry?.getState()?.readingRow;

  function tripBetween(from, to) {
    if (!from?.url || !to?.url || path(from.url) === path(to.url)) return;
    const opened = stateOf(from);
    if (opened?.detail === path(to.url)) return { row: opened, list: from };
    const closed = stateOf(to);
    if (closed?.detail === path(from.url)) return { row: closed, list: to };
  }

  function previousPage() {
    if (!navigation?.currentEntry) return;
    const current = navigation.currentEntry;
    // The reader may have followed same-page section links since opening it.
    return navigation.entries().slice(0, current.index).reverse()
      .find(entry => entry.url && path(entry.url) !== path(location.href));
  }

  function previousList() {
    const previous = previousPage();
    if (previous && stateOf(previous)?.detail === path(location.href)) return previous;
  }

  document.addEventListener("click", event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element && event.target.closest("a[href]");
    if (!link || link.origin !== location.origin || link.target === "_blank" || link.hasAttribute("download")) return;
    if (navigation?.traverseTo && (link.hasAttribute("data-radar-return") || link.pathname === "/papers/figures/")) {
      const previous = previousPage();
      // Going back to the same plate keeps the filmstrip's search and position.
      if (previous && (link.href === previous.url || (link.hasAttribute("data-radar-return")
        && /^\/papers\/(?:\d{4}-\d{2}-\d{2}\/)?$/.test(new URL(previous.url).pathname)))) {
        event.preventDefault();
        navigation.traverseTo(previous.key);
      }
      return;
    }
    if (link.pathname === "/atlas/" && (!link.target || link.target === "_self") && navigation?.traverseTo) {
      // An open note can be ahead of us after traversing back to its figure.
      const paper = new URL(link.href).searchParams.get("paper");
      const issue = document.querySelector("[data-issue-path]")?.dataset.issuePath;
      if (!paper || !issue || !navigation.currentEntry) return;
      const next = navigation.entries()[navigation.currentEntry.index + 1];
      const match = [previousPage(), next].find(entry => {
        const note = entry?.getState()?.atlasNote;
        return entry?.url && note?.issue === issue && note.paper === paper &&
          new URL(entry.url).searchParams.get("paper") === paper;
      });
      if (match) {
        event.preventDefault();
        navigation.traverseTo(match.key);
      }
      return;
    }
    if (link.hasAttribute("data-reading-back")) {
      const list = previousList();
      if (list && link.href === list.url) {
        event.preventDefault();
        navigation.traverseTo(list.key);
      }
      return;
    }
    const title = link.querySelector("[data-row-title]");
    if (!link.hasAttribute("data-reading-row") || !title || path(link.href) === path(location.href)) return;
    const readingRow = { id: link.id, detail: path(link.href), top: title.getBoundingClientRect().top };
    if (navigation?.currentEntry) {
      navigation.updateCurrentEntry({ state: { ...navigation.currentEntry.getState(), readingRow } });
    }
  });

  const activation = navigation?.activation;
  const arrival = tripBetween(activation?.from, activation?.entry);
  if (arrival && !reduced.matches) {
    // On a cold traversal the browser may parse the clicked row well after <head>.
    const hint = document.createElement("link");
    hint.rel = "expect";
    hint.setAttribute("blocking", "render");
    hint.href = "#" + (arrival.list.key === activation.entry.key ? arrival.row.id : "reading-title");
    document.head.append(hint);
  }

  function updateBackLink() {
    const link = document.querySelector("[data-reading-back]");
    const list = link && previousList();
    if (list) {
      link.href = list.url;
      link.textContent = link.dataset.readingBack;
    }
  }

  let release;
  function capture(from, to, transition, entering) {
    release?.();
    // A plate can travel between the index and its place in the edition.
    // Only match the same figure, and only when it is actually visible.
    if (transition && !reduced.matches && from?.url && to?.url &&
        (path(from.url) === "/papers/figures") !== (path(to.url) === "/papers/figures")) {
      const onIndex = path(location.href) === "/papers/figures";
      const index = path(from.url) === "/papers/figures" ? from : to;
      const plate = onIndex
        ? document.querySelector(".projection .enlargement")
        : document.querySelector(".paper-brief:not([hidden]) [data-radar-figures] .mount");
      const id = onIndex
        ? document.querySelector(".plate[aria-current] .read-plate")?.hash
        : document.querySelector(".paper-brief:not([hidden]) .caption:not([hidden]) .figure-label")?.hash;
      if (entering && !onIndex && plate && id === new URL(index.url).hash
          && navigation?.activation?.navigationType === "push") {
        // Put the target in the first snapshot even on narrow screens where
        // the plate starts below the fold, before native fragment scrolling.
        plate.closest(".paper-brief").scrollIntoView({ block:"start", behavior:"instant" });
      }
      const rect = plate?.getBoundingClientRect();
      if (id && id === new URL(index.url).hash && rect?.height && rect.bottom > 0 && rect.top < innerHeight) {
        nameSnapshot(plate, "radar-plate", transition);
      }
      return;
    }
    const trip = tripBetween(from, to);
    if (!trip) return;
    const onList = (entering ? to : from).key === trip.list.key;
    const title = onList
      ? document.getElementById(trip.row.id)?.querySelector("[data-row-title]")
      : document.getElementById("reading-title");
    if (!title?.getClientRects().length) return;
    if (onList && entering) {
      // Restore before the snapshot, including a cold history traversal after bfcache eviction.
      scrollTo({ top: scrollY + title.getBoundingClientRect().top - trip.row.top, behavior: "instant" });
    }
    if (!transition || reduced.matches) return;
    const rect = title.getBoundingClientRect();
    if (rect.bottom <= 0 || rect.top >= innerHeight) return;
    nameSnapshot(title, "reading-title", transition);
  }
  function nameSnapshot(element, name, transition) {
    element.style.viewTransitionName = name;
    const reset = () => {
      if (release !== reset) return;
      element.style.removeProperty("view-transition-name");
      release = undefined;
    };
    release = reset;
    transition.finished.then(reset, reset);
  }

  window.addEventListener("pageswap", event => {
    let destination = event.activation?.entry;
    // WebKit can announce a traversal with a temporary entry whose key and state
    // do not belong to the actual destination. Only recover the list that opened this reader.
    if (event.activation?.navigationType === "traverse" && destination && !stateOf(destination)) {
      const list = previousList();
      if (list?.url === destination.url) destination = list;
    }
    capture(navigation?.currentEntry, destination, event.viewTransition, false);
  });
  window.addEventListener("pagereveal", event => {
    const arrival = navigation?.activation;
    if (arrival?.navigationType !== "reload") capture(arrival?.from, arrival?.entry, event.viewTransition, true);
  });
  window.addEventListener("pageshow", updateBackLink);
})();
