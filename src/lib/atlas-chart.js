// A two-page chart and its portrait counterpart. These are the centres of
// the fields, never the locations or the labels of individual papers.
const chart = {
  vla:           [.251, .343, .18, .32],
  world:         [.450, .520, .37, .53],
  action:        [.703, .460, .770, .592],
  reasoning:     [.775, .223, .816, .351],
  data:          [.417, .238, .49, .256],
  evaluation:    [.127, .532, .14, .439],
  generative:    [.596, .166, .77, .207],
  rl:            [.633, .696, .505, .735],
  foundations:   [.541, .314, .525, .372],
  uncategorized: [.43, .778, .841, .752],
  vision:        [.235, .673, .155, .674],
  agents:        [.863, .625, .835, .46]
};

export function chartLayout(width, height) {
  const aspect = width / height;
  const landscape = aspect >= 1;
  const units = landscape ? Math.max(41, 54 / aspect) : Math.max(52, 35 / aspect);
  const centers = new Map();
  for (const [id, values] of Object.entries(chart)) {
    let [x, y] = values.slice(landscape ? 0 : 2);
    if (landscape && height < 520) y *= .96;
    if (landscape && aspect > 2) x = .5 + (x - .5) * 2 / aspect;
    if (!landscape && height < 720) y = .52 + (y - .52) * .9;
    centers.set(id, [(x - .5) * units * aspect, (.5 - y) * units]);
  }
  return { units, centers };
}

// Place labels with few alternatives first. The core has less space than
// the outer arms. Selection and keyboard/pointer focus always take priority.
export function fitPaperLabels(points, occupied, width, height) {
  const overlaps = (a, b) => a.x < b.right && a.right > b.x && a.y < b.bottom && a.bottom > b.y;
  const stars = points.map(({ x, y, r }) => ({ x: x - r, right: x + r, y: y - r, bottom: y + r }));
  const labels = [];
  for (const point of points) {
    if (!point.element || point.x < 8 || point.x > width - 8 || point.y < 0 || point.y > height) continue;
    const { x, y, size: { width: w, height: h } } = point;
    const left = x - w - 10, right = x + 10;
    const positions = [];
    function tryPosition(x, y) {
      if (x < 8 || x + w > width - 8 || y < 8 || y + h > height - 8) return;
      const box = { x, y, right: x + w, bottom: y + h };
      if (!stars.some(star => overlaps(box, star))) positions.push(box);
    }
    for (const side of x < width / 2 ? [left, right] : [right, left]) {
      tryPosition(side, y - h / 2);
      tryPosition(side, y - h + 3);
      tryPosition(side, y - 3);
    }
    for (const fraction of [.5, .2, .8, .05, .95]) {
      tryPosition(x - w * fraction, y + 8);
      tryPosition(x - w * fraction, y - h - 8);
    }
    for (const side of [left, right]) {
      tryPosition(side, y - h - 6);
      tryPosition(side, y + 6);
    }
    labels.push({ ...point, positions });
  }
  labels.sort((a, b) => b.priority - a.priority || a.positions.length - b.positions.length);
  const visible = new Map();
  const margin = box => ({ x: box.x - 2, y: box.y - 1, right: box.right + 2, bottom: box.bottom + 1 });
  const clear = box => !occupied.some(other => overlaps(box, other));
  // Allow one neighbour to move when a packed spiral leaves the last
  // abbreviation without a slot. Never displace the controls or note.
  const placed = new Map();
  for (const label of labels) {
    const box = label.positions.find(clear) || label.positions.find(candidate => {
      const conflicts = occupied.filter(other => overlaps(candidate, other));
      if (conflicts.length !== 1) return false;
      const previous = placed.get(conflicts[0]);
      if (!previous) return false;
      const next = previous.positions.find(option => !overlaps(margin(option), candidate) &&
        occupied.every(other => other === conflicts[0] || !overlaps(option, other)));
      if (!next) return false;
      Object.assign(conflicts[0], margin(next));
      visible.set(previous.element, next);
      return true;
    });
    if (!box) continue;
    const bounds = margin(box);
    occupied.push(bounds);
    placed.set(bounds, label);
    visible.set(label.element, box);
  }
  return visible;
}
