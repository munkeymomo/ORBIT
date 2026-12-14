/**
 * What the Highlight box finds in the verse on screen, in the order it steps through them: galaxies by name, then
 * systems by name, then planets (tasks and items) by title. Pure. Things a filter hides are not found.
 */
import type { Group } from '../../types';
import type { ProjectView } from './model';

export interface Found {
  /** Where to fly. */
  kind: 'galaxy' | 'system';
  id: string;
  /** The planet to select there. */
  planet?: { type: 'task' | 'item'; id: string };
  name: string;
}

export function findInSky(query: string, groups: Pick<Group, 'id' | 'name'>[], model: ProjectView[]): Found[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const has = (s?: string) => !!s && s.toLowerCase().includes(q);
  const out: Found[] = groups.filter((g) => has(g.name)).map((g) => ({ kind: 'galaxy', id: g.id, name: g.name }));
  for (const pv of model) if (has(pv.project.name)) out.push({ kind: 'system', id: pv.project.id, name: pv.project.name });
  for (const pv of model) {
    for (const t of pv.tasks) if (has(t.task.title)) out.push({ kind: 'system', id: pv.project.id, planet: { type: 'task', id: t.task.id }, name: t.task.title });
    for (const i of pv.items) if (has(i.item.title) || has(i.item.sub)) out.push({ kind: 'system', id: pv.project.id, planet: { type: 'item', id: i.item.id }, name: i.item.title });
  }
  return out;
}
