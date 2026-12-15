/**
 * A constellation (PROTOCOL.md): things of the host's that belong together across galaxies and verses. Here: what of
 * one is in the verse on screen, and the lines that join it. Pure.
 */
import type { Group } from '../../types';
import type { MoonSet } from '../../host/adapt';
import type { Found } from './found';
import type { ProjectView } from './model';

/** A planet belongs when it does itself, or when something it uses or holds does. */
export const litPlanet = (lit: ReadonlySet<string>, id: string, moons?: MoonSet) => lit.has(id) || !!moons?.items.some((m) => lit.has(m.id));

/** What of it is here, in the order the chip steps through it: galaxies, then each system and its planets. */
export function litInSky(lit: ReadonlySet<string> | null, groups: Pick<Group, 'id' | 'name'>[], model: ProjectView[]): Found[] {
  if (!lit?.size) return [];
  const out: Found[] = groups.filter((g) => lit.has(g.id)).map((g) => ({ kind: 'galaxy', id: g.id, name: g.name }));
  for (const pv of model) {
    const id = pv.project.id;
    if (lit.has(id)) out.push({ kind: 'system', id, name: pv.project.name });
    for (const t of pv.tasks) if (litPlanet(lit, t.task.id, t.moons)) out.push({ kind: 'system', id, planet: { type: 'task', id: t.task.id }, name: t.task.title });
    for (const i of pv.items) if (litPlanet(lit, i.item.id, i.item.moons)) out.push({ kind: 'system', id, planet: { type: 'item', id: i.item.id }, name: i.item.title });
  }
  return out;
}

export interface Star {
  x: number;
  y: number;
  /** How far from its middle a line stops. */
  r: number;
}

/** The lines of the figure: every star joined once, by the shortest lines that do it (a minimum spanning tree). */
export function figure(stars: Star[]): [number, number][] {
  const out: [number, number][] = [];
  const joined = new Set([0]);
  while (joined.size < stars.length) {
    let best: [number, number] | null = null;
    let near = Infinity;
    for (const a of joined)
      for (let b = 0; b < stars.length; b++) {
        if (joined.has(b)) continue;
        const d = Math.hypot(stars[a].x - stars[b].x, stars[a].y - stars[b].y);
        if (d < near || !best) {
          near = d;
          best = [a, b];
        }
      }
    joined.add(best![1]);
    out.push(best!);
  }
  return out;
}
