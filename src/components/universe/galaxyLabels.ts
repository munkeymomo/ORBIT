/**
 * Where each galaxy's name, chip and counts go at the whole-universe view, so that neighbouring galaxies' words
 * never cover each other. Pure (screen pixels in, boxes out).
 *
 * Every galaxy's name is placed first, then the chip, then the counts, each only where there is room left: no galaxy
 * goes without its name so that another can show its counts. A label is tried under its galaxy (the usual place), above
 * it, beside it, and then slid along each of those sides. It covers no other label, no other galaxy's bright middle,
 * and none of the canvas's own controls (the minimap, the zoom control, the bar at the top).
 *
 * The biggest galaxies are placed first. When one finds no free place, the sky is laid out again with that one first,
 * a few times over; one that still has none is hidden rather than written over its neighbour (it is named on hover, when
 * it has the keyboard, and as soon as there is room). A label keeps to the side it was on while that side is
 * free (`before`), so names do not jump about while the sky is panned or zoomed.
 */
import { overlaps, type Rect } from './labels';

export interface GalaxyLabelInput {
  id: string;
  /** Galaxy centre and radius on screen. */
  cx: number;
  cy: number;
  sr: number;
  /** Width the label needs (its widest line, with padding). */
  w: number;
  /** Width of the short form (name and chip), and of the name alone. `w` when left out. */
  briefW?: number;
  nameW?: number;
  /** It has a chip (one more line). */
  chip: boolean;
  /** Something in it changed: the short form keeps a line for "n changed" (the full form has it in its counts). */
  changed?: boolean;
}

export type LabelForm = 'full' | 'brief' | 'name';

export interface GalaxyLabelSpot extends Rect {
  form: LabelForm;
  /** Not the full form: the counts show on hover. */
  brief: boolean;
  side: 'below' | 'above' | 'right' | 'left';
  /** How far it is slid along its side: 0 in the middle, else a part of its own length. */
  slide: number;
  /** No free place: not drawn (unless it is hovered or has the keyboard). */
  hidden?: boolean;
}

export interface LabelBounds {
  w: number;
  h: number;
  top: number;
  /** The canvas's own controls: no label goes under them. */
  ui?: Rect[];
}

/** Heights of the label's lines (px), as GalaxyLabel draws them. */
export const GALAXY_LABEL_H = { name: 36, chip: 24, counts: 18, bar: 12, changed: 22 } as const;

export function galaxyLabelHeight(chip: boolean, brief: boolean, changed = false) {
  return GALAXY_LABEL_H.name + (chip ? GALAXY_LABEL_H.chip : 0) + (brief ? (changed ? GALAXY_LABEL_H.changed : 0) : GALAXY_LABEL_H.counts + GALAXY_LABEL_H.bar);
}

const formHeight = (it: GalaxyLabelInput, form: LabelForm) =>
  form === 'name' ? GALAXY_LABEL_H.name : galaxyLabelHeight(it.chip, form === 'brief', !!it.changed);
const formWidth = (it: GalaxyLabelInput, form: LabelForm) => (form === 'full' ? it.w : form === 'brief' ? (it.briefW ?? it.w) : (it.nameW ?? it.briefW ?? it.w));

/** How far from the centre the label's near edge is (as before: inside the disk's lower part for big galaxies). */
export const galaxyLabelGap = (sr: number) => Math.min(sr * 0.92, sr * 0.5 + 70);

const SIDES: GalaxyLabelSpot['side'][] = ['below', 'above', 'right', 'left'];
/** In the middle of its side first, then slid along it, a little and then further. */
const SLIDES = [0, 0.22, -0.22, 0.44, -0.44];
const PLACES = SLIDES.flatMap((slide) => SIDES.map((side) => ({ side, slide })));
const ROUNDS = 6;

function spotAt(it: GalaxyLabelInput, form: LabelForm, side: GalaxyLabelSpot['side'], slide: number): GalaxyLabelSpot {
  const w = formWidth(it, form);
  const h = formHeight(it, form);
  const base = { w, h, form, brief: form !== 'full', side, slide };
  if (side === 'right' || side === 'left') {
    const x = side === 'right' ? it.cx + it.sr * 0.8 + 6 : it.cx - it.sr * 0.8 - 6 - w;
    return { ...base, x, y: it.cy - h / 2 + slide * h };
  }
  const gap = galaxyLabelGap(it.sr);
  return { ...base, x: it.cx - w / 2 + slide * w, y: side === 'below' ? it.cy + gap : it.cy - gap - h };
}

export function placeGalaxyLabels(items: GalaxyLabelInput[], bounds: LabelBounds, before?: ReadonlyMap<string, GalaxyLabelSpot>): Map<string, GalaxyLabelSpot> {
  const ui = bounds.ui ?? [];
  const inBounds = (r: Rect) => r.y >= bounds.top - 4 && r.y + r.h <= bounds.h + 4 && r.x >= -20 && r.x + r.w <= bounds.w + 20;
  const clear = (r: Rect) => r.y >= bounds.top - 4 && !ui.some((u) => overlaps(r, u));
  // the bright middle of every galaxy (its spiral): no other galaxy's words go over it
  const cores = items.map((it) => ({ id: it.id, x: it.cx - it.sr * 0.72, y: it.cy - it.sr * 0.72, w: it.sr * 1.44, h: it.sr * 1.44 }));
  const centred = (it: GalaxyLabelInput) => it.cx >= 0 && it.cx <= bounds.w && it.cy >= bounds.top && it.cy <= bounds.h;

  const coreFree = (id: string, r: Rect) => !cores.some((c) => c.id !== id && overlaps(r, c));

  // every name first, as small as it can be: no galaxy goes without its name so that another can show its counts
  const names = (order: GalaxyLabelInput[]) => {
    const out = new Map<string, GalaxyLabelSpot>();
    const placed: Rect[] = [];
    const failed: string[] = [];
    for (const it of order) {
      const tries = placesFor(it).map((p) => spotAt(it, 'name', p.side, p.slide));
      const free = (r: Rect) => clear(r) && coreFree(it.id, r) && !placed.some((p) => overlaps(r, p, 4));
      const spot = tries.find((r) => inBounds(r) && free(r)) ?? tries.find(free);
      if (spot) {
        placed.push(spot);
        out.set(it.id, spot);
      } else {
        out.set(it.id, { ...spotAt(it, 'name', 'below', 0), hidden: true });
        // a galaxy at (or past) the edge may have no room for its name: that is no reason to lay the rest out again
        if (centred(it)) failed.push(it.id);
      }
    }
    return { out, failed };
  };
  const placesFor = (it: GalaxyLabelInput) => {
    const was = before?.get(it.id);
    return was && !was.hidden ? [{ side: was.side, slide: was.slide }, ...PLACES] : PLACES;
  };

  const bySize = [...items].sort((a, b) => b.sr - a.sr || a.id.localeCompare(b.id));
  let order = bySize;
  let last = names(order);
  let best = last;
  for (let round = 1; round < ROUNDS && last.failed.length; round++) {
    const first = new Set(last.failed);
    order = [...order.filter((it) => first.has(it.id)), ...order.filter((it) => !first.has(it.id))];
    last = names(order);
    if (last.failed.length < best.failed.length) best = last;
  }

  // then the chip and the counts, where there is room left beside the names
  const out = best.out;
  for (const form of ['brief', 'full'] as const) {
    for (const it of bySize) {
      const now = out.get(it.id)!;
      if (now.hidden || (form === 'full' && now.form === 'name' && it.chip)) continue;
      const others = [...out].filter(([id, r]) => id !== it.id && !r.hidden).map(([, r]) => r);
      const fits = (r: Rect) => (inBounds(r) || !inBounds(now)) && clear(r) && coreFree(it.id, r) && !others.some((o) => overlaps(r, o, 4));
      const more = [{ side: now.side, slide: now.slide }, ...placesFor(it)].map((p) => spotAt(it, form, p.side, p.slide)).find(fits);
      if (more) out.set(it.id, more);
    }
  }
  return out;
}
