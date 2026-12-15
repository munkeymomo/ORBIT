import { describe, expect, it } from 'vitest';
import { figure, litInSky, litPlanet } from '../../src/components/universe/constellation';
import { buildModel, filterActive } from '../../src/components/universe/model';
import { adaptVerse } from '../../src/host/adapt';
import { otherVerses } from '../../src/host/demoVerses';
import { createFakeHost } from '../../src/host/fakeHost';
import { isUnchanged, type Verse } from '../../src/host/types';
import { createOrbitStore } from '../../src/store/store';
import { MemoryAdapter } from '../../src/data/storage';

/* Constellations: what belongs together, lit in whichever verse is on screen. */

const NOW = Date.UTC(2026, 10, 10, 9, 0, 0);
const FILTER = { query: '', dueSoon: false, highPriority: false, parkedOnly: false, showDone: false, groupId: null, hasLinked: false, hasChanged: false, uses: null, constellation: 'k', showFinished: false };

async function main(): Promise<Verse> {
  const v = await createFakeHost({ now: NOW }).verse('main');
  if (isUnchanged(v)) throw new Error('unchanged');
  return v;
}
const modelOf = (v: Verse, ids: string[] | null, filter = FILTER) => {
  const a = adaptVerse(v, []);
  return { a, model: buildModel({ projects: a.projects, tasks: a.tasks, filter, activeTaskId: null, today: '2026-11-10', attachments: a.extras.attachments, items: a.extras.items, lit: ids && new Set(ids) }) };
};

describe('what is lit', () => {
  it('a planet, the system it is in, and nothing beside it', async () => {
    const { model } = modelOf(await main(), ['t-liner']);
    expect(model.filter((p) => p.matches).map((p) => p.project.id)).toEqual(['s-pond']);
    const pond = model.find((p) => p.project.id === 's-pond')!;
    expect(pond.tasks.filter((t) => t.matches).map((t) => t.task.id)).toEqual(['t-liner']);
  });
  it('a system, without lighting every planet of it', async () => {
    const { model } = modelOf(await main(), ['s-pond']);
    const pond = model.find((p) => p.project.id === 's-pond')!;
    expect(pond.matches).toBe(true);
    expect(pond.tasks.some((t) => t.matches)).toBe(false);
  });
  it('a planet whose moon belongs', async () => {
    const v = await main();
    const p = v.planets.find((x) => x.attachments?.length)!;
    const { model } = modelOf(v, [p.attachments![0].id]);
    expect(model.flatMap((m) => [...m.tasks.filter((t) => t.matches).map((t) => t.task.id), ...m.items.filter((i) => i.matches).map((i) => i.item.id)])).toContain(p.id);
    expect(litPlanet(new Set(['nope']), p.id, { items: p.attachments!, more: 0 })).toBe(false);
  });
  it('a finished task that is hidden still lights its system', async () => {
    const v = await main();
    const done = v.planets.find((p) => p.type === 'task' && p.status === 'done')!;
    const { model } = modelOf(v, [done.id]);
    expect(model.filter((p) => p.matches).map((p) => p.project.id)).toEqual([done.system]);
  });
  it('nothing here: everything dims; none lit: nothing does', async () => {
    const v = await main();
    expect(modelOf(v, []).model.some((p) => p.matches)).toBe(false);
    expect(modelOf(v, null).model.every((p) => p.matches)).toBe(true);
    expect(filterActive(FILTER)).toBe(true);
    expect(filterActive({ ...FILTER, constellation: null })).toBe(false);
  });
});

describe('stepping through what is here', () => {
  it('galaxies, then each system with its planets', async () => {
    const { a, model } = modelOf(await main(), ['g-garden', 's-pond', 't-liner', 't-liner', 'gone']);
    expect(litInSky(new Set(['g-garden', 's-pond', 't-liner', 'gone']), a.groups, model).map((f) => [f.kind, f.id, f.planet?.id])).toEqual([
      ['galaxy', 'g-garden', undefined],
      ['system', 's-pond', undefined],
      ['system', 's-pond', 't-liner'],
    ]);
    expect(litInSky(null, a.groups, model)).toEqual([]);
  });
});

describe('the figure', () => {
  const star = (x: number, y: number) => ({ x, y, r: 1 });
  it('joins every star once, by the shortest lines', () => {
    expect(figure([star(0, 0), star(30, 0), star(10, 0), star(20, 0)])).toEqual([[0, 2], [2, 3], [3, 1]]);
  });
  it('has no line for one star or none', () => {
    expect(figure([])).toEqual([]);
    expect(figure([star(5, 5)])).toEqual([]);
  });
});

describe('the protocol', () => {
  it('every demo verse lists it, with what it has', async () => {
    const first = await main();
    const all = [first, ...otherVerses(first, NOW)];
    expect(Object.fromEntries(all.map((v) => [v.verse, v.constellations!.map((c) => [c.id, c.ids.length])]))).toEqual({
      main: [['k-autumn', 2]], map: [['k-autumn', 0]], things: [['k-autumn', 2]], notes: [['k-autumn', 2]],
    });
    for (const v of all) {
      const has = new Set([...v.galaxies, ...v.systems, ...v.planets].map((x) => x.id));
      for (const id of v.constellations![0].ids) expect(has.has(id), `${v.verse}: ${id}`).toBe(true);
    }
  });
  it('host.at.constellation lights it, and it stays lit in another verse', async () => {
    const host = createFakeHost({ now: NOW, at: { constellation: 'k-autumn', galaxy: 'g-garden' } });
    const store = createOrbitStore({ now: () => NOW });
    await store.getState().init(new MemoryAdapter(), null, { host: { host, info: await host.handshake() } });
    expect(store.getState().filter.constellation).toBe('k-autumn');
    expect(store.getState().flight).toMatchObject({ kind: 'galaxy', id: 'g-garden' });
    await store.getState().showVerse('notes');
    expect(store.getState().host!.sky!.constellations[0].ids).toEqual(['n-pond', 'n-pitch']);
    expect(store.getState().filter.constellation).toBe('k-autumn');
  });
});
