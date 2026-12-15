import { ChevronLeft, ChevronRight, ExternalLink, X } from 'lucide-react';
import type { Constellation } from '../../host/types';
import { shownExtras } from '../../store/shown';
import { useOrbit } from '../../store/store';

const button = 'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted outline-none hover:bg-surface-3 hover:text-text focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-40';

/** The constellation that is lit: how much of it is in the verse on screen, a step to each thing, its page, and out. */
export function ConstellationChip({ of, here, at, onStep }: { of: Constellation; here: number; at: number; onStep: (dir: 1 | -1) => void }) {
  const { setFilter, openInHost } = useOrbit.getActions();
  return (
    <div className="flex justify-center">
      <div role="group" aria-label="Constellation" className="pointer-events-auto flex max-w-full items-center gap-1 rounded-xl border border-line bg-surface/80 py-1 pr-1 pl-3 text-sm shadow-panel backdrop-blur-xl">
        <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: of.color ?? '#4FA3F0' }} />
        <span className="ml-1 truncate font-medium">{of.name}</span>
        <span role="status" data-lit={here} className="tabular ml-1 shrink-0 text-xs text-muted">
          {here ? (at >= 0 && at < here ? `${at + 1} of ${here} here` : `${here} here`) : 'nothing of it in this verse'}
        </span>
        <button className={button} onClick={() => onStep(-1)} disabled={!here} aria-label="The one before" title="The one before">
          <ChevronLeft size={15} />
        </button>
        <button className={button} onClick={() => onStep(1)} disabled={!here} aria-label="Go to the next one" title="Go to the next one">
          <ChevronRight size={15} />
        </button>
        {of.open && (
          <button className={button} onClick={() => openInHost(of.open!)} aria-label={`Open ${of.name}`} title="Open its page">
            <ExternalLink size={14} />
          </button>
        )}
        <button className={button} onClick={() => setFilter({ constellation: null })} aria-label="Put the constellation out" title="Show everything again">
          <X size={15} />
        </button>
      </div>
    </div>
  );
}

/** In the Filters menu: which constellation is lit. Nothing when the host has none. */
export function ConstellationPicker() {
  const all = useOrbit((s) => shownExtras(s)?.constellations);
  const on = useOrbit((s) => s.filter.constellation);
  const { setFilter } = useOrbit.getActions();
  if (!all?.length) return null;
  return (
    <label className="mt-1 block border-t border-line px-2.5 pt-2.5 pb-1.5">
      <span className="block text-sm font-medium">Constellation</span>
      <span className="mb-1.5 block text-xs text-muted">Light what belongs together, in every verse</span>
      <select
        value={all.some((c) => c.id === on) ? on! : ''}
        onChange={(e) => setFilter({ constellation: e.target.value || null })}
        aria-label="Light a constellation"
        className="h-9 w-full rounded-lg border border-line bg-surface-2 px-2 text-sm text-text outline-none focus:border-accent"
      >
        <option value="">None</option>
        {all.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
            {c.ids.length ? '' : ' (nothing here)'}
          </option>
        ))}
      </select>
    </label>
  );
}
