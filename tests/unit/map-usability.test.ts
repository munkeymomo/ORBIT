import { describe, expect, it } from 'vitest';
import { placeGalaxyLabels, type GalaxyLabelInput } from '../../src/components/universe/galaxyLabels';
import { overlaps, type Rect } from '../../src/components/universe/labels';
import { findInSky } from '../../src/components/universe/found';
import { fitUniverse, minZoom, MIN_K, type GalaxyPlace } from '../../src/components/universe/space';
import type { ProjectView } from '../../src/components/universe/model';

const label = (id: string, cx: number, cy: number, sr = 32, name = 260): GalaxyLabelInput => ({ id, cx, cy, sr, w: name, briefW: name, nameW: name, chip: true });
const clashes = (spots: Map<string, Rect & { hidden?: boolean }>) => {
  const b = [...spots.values()].filter((s) => !s.hidden);
  return b.flatMap((x, i) => b.slice(i + 1).filter((y) => overlaps(x, y)));
};

describe('galaxy names on a crowded sky', () => {
  // three long names close together and more around them, as a library of a dozen projects shows on a small window
  const crowd = [
    label('a', 480, 360), label('b', 600, 340, 42), label('c', 590, 480), label('d', 330, 470),
    label('e', 400, 230), label('f', 520, 200, 40), label('g', 660, 250), label('h', 720, 400),
    label('i', 270, 320, 40), label('j', 330, 590, 55),
  ];
  const bounds = { w: 1024, h: 600, top: 120, ui: [{ x: 8, y: 440, w: 200, h: 150 }, { x: 824, y: 530, w: 200, h: 70 }] };
  it('never covers one name with another, nor a control, nor the bar at the top', () => {
    const spots = placeGalaxyLabels(crowd, bounds);
    expect(spots.size).toBe(crowd.length);
    expect(clashes(spots)).toEqual([]);
    for (const s of spots.values()) {
      if (s.hidden) continue;
      expect(s.y).toBeGreaterThanOrEqual(bounds.top - 4);
      for (const u of bounds.ui) expect(overlaps(s, u)).toBe(false);
    }
    expect([...spots.values()].filter((s) => s.hidden).length).toBe(0);
  });
  it('hides a name rather than write it over its neighbour when there is no room at all', () => {
    const spots = placeGalaxyLabels(Array.from({ length: 12 }, (_, i) => label(`g${i}`, 300 + (i % 4) * 12, 300 + i * 4)), { w: 700, h: 420, top: 100 });
    expect(clashes(spots)).toEqual([]);
    expect([...spots.values()].some((s) => s.hidden)).toBe(true);
  });
  it('a name keeps to its side while that side is free', () => {
    const at = (dx: number) => [label('a', 400 + dx, 300), label('b', 400 + dx, 400, 60)];
    const first = placeGalaxyLabels(at(0), { w: 1200, h: 900, top: 80 });
    const side = first.get('a')!.side;
    // its neighbour leaves: the usual place is free again, and the name stays where the eye left it
    const alone = placeGalaxyLabels([label('a', 420, 300)], { w: 1200, h: 900, top: 80 }, first);
    expect(side).not.toBe('below');
    expect(alone.get('a')!.side).toBe(side);
    expect(placeGalaxyLabels([label('a', 420, 300)], { w: 1200, h: 900, top: 80 }).get('a')!.side).toBe('below');
  });
});

describe('zooming out', () => {
  const at = (x: number, y: number) => ({ id: `${x}`, x, y, r: 800, systems: [], beacons: [] }) as unknown as GalaxyPlace;
  const size = { w: 1000, h: 600, top: 120 };
  it('a wide sky is fitted whole, however far out that is, and can be zoomed out to', () => {
    const wide = [at(0, 0), at(9000, 15000)];
    const v = fitUniverse(wide, size);
    expect(v.k).toBeLessThan(MIN_K);
    for (const g of wide) expect((g.y + g.r) * v.k + v.y).toBeLessThan(size.h);
    expect(minZoom(wide, size)).toBeLessThan(v.k);
  });
  it('a small sky keeps the usual limit', () => {
    expect(minZoom([at(0, 0)], size)).toBe(MIN_K);
  });
});

describe('what the Highlight box finds', () => {
  const pv = (id: string, name: string, tasks: string[], items: [string, string?][]) =>
    ({ project: { id, name }, tasks: tasks.map((title, i) => ({ task: { id: `${id}-t${i}`, title } })), items: items.map(([title, sub], i) => ({ item: { id: `${id}-i${i}`, title, sub } })) }) as unknown as ProjectView;
  const model = [pv('s1', 'Copper', ['Weigh the copper'], [['Foil']]), pv('s2', 'Tin', [], [['Foil', 'copper coated']])];
  it('galaxies by name, then systems, then planets by title or the words under it', () => {
    const got = findInSky(' COPPER ', [{ id: 'g1', name: 'Copper and tin' }, { id: 'g2', name: 'Glass' }], model);
    expect(got.map((f) => [f.kind, f.id, f.planet?.id])).toEqual([
      ['galaxy', 'g1', undefined],
      ['system', 's1', undefined],
      ['system', 's1', 's1-t0'],
      ['system', 's2', 's2-i0'],
    ]);
  });
  it('nothing for no words, or none that match', () => {
    expect(findInSky('  ', [{ id: 'g', name: 'A' }], model)).toEqual([]);
    expect(findInSky('zinc', [{ id: 'g', name: 'A' }], model)).toEqual([]);
  });
});
