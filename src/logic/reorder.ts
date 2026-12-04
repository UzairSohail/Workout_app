/**
 * Reordering a workout's exercises and joining or splitting supersets. A superset is a run of exercises
 * where each one has supersetWithNext set, so these helpers work on the links between neighbours and
 * keep every superset in one piece.
 */
type Linkable = { supersetWithNext?: boolean };

const linksOf = (list: Linkable[]) => list.slice(0, -1).map((e) => !!e.supersetWithNext);

function withLinks<T extends Linkable>(list: T[], links: boolean[]): T[] {
  return list.map((e, i) => {
    const copy = { ...e };
    if (links[i]) copy.supersetWithNext = true;
    else delete copy.supersetWithNext;
    return copy;
  });
}

/** First and last index of the superset (or single exercise) at i. */
export function groupAt(list: Linkable[], i: number): [number, number] {
  let s = i;
  let e = i;
  while (s > 0 && list[s - 1].supersetWithNext) s--;
  while (e < list.length - 1 && list[e].supersetWithNext) e++;
  return [s, e];
}

/**
 * Moves one exercise a step up (-1) or down (+1). Inside a superset it swaps with its partner and stays in it.
 * At the edge of a superset it leaves it; next to another superset it jumps over all of it, so that one stays whole.
 */
export function moveExercise<T extends Linkable>(list: T[], i: number, dir: -1 | 1): T[] {
  const n = list.length;
  const j = i + dir;
  if (i < 0 || i >= n || j < 0 || j >= n) return list;
  const items = [...list];
  const links = linksOf(list);
  const between = links[Math.min(i, j)];
  if (between) {
    [items[i], items[j]] = [items[j], items[i]];
    return withLinks(items, links);
  }
  // Take it out; its neighbours stay linked only if both sides were.
  const [item] = items.splice(i, 1);
  if (i === 0) links.shift();
  else if (i === n - 1) links.pop();
  else links.splice(i - 1, 2, links[i - 1] && links[i]);
  const [start, end] = groupAt(list, j);
  // Indices after the removal: the group above keeps its place, the group below shifts up by one.
  const at = dir < 0 ? start : end;
  items.splice(at, 0, item);
  if (at === 0) links.unshift(false);
  else if (at === items.length - 1) links.push(false);
  else links.splice(at - 1, 1, false, false);
  return withLinks(items, links);
}

/** Joins exercise i and the one after it into a superset, or splits them apart if they already are. */
export function toggleLink<T extends Linkable>(list: T[], i: number): T[] {
  if (i < 0 || i >= list.length - 1) return list;
  const links = linksOf(list);
  links[i] = !links[i];
  return withLinks(list, links);
}

/** Splits the superset at i into single exercises. */
export function breakGroup<T extends Linkable>(list: T[], i: number): T[] {
  const [s, e] = groupAt(list, i);
  const links = linksOf(list);
  for (let k = s; k < e; k++) links[k] = false;
  return withLinks(list, links);
}
