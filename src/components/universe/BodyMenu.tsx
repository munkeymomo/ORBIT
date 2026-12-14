import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

export interface BodyMenuItem {
  label: string;
  icon?: ReactNode;
  onSelect: () => void;
}

/**
 * The menu of a galaxy, a star or a planet (right-click, the menu key, or Shift+F10 when it has the keyboard): what can
 * be done with it without opening its panel first. Arrows move, Escape closes and gives the keyboard back.
 */
export function BodyMenu({ title, x, y, items, onClose }: { title: string; x: number; y: number; items: BodyMenuItem[]; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState({ x, y });
  const closeNow = useRef(onClose);
  closeNow.current = onClose;
  // kept inside the canvas
  useLayoutEffect(() => {
    const el = box.current;
    const room = el?.offsetParent as HTMLElement | null;
    if (!el || !room) return;
    setAt({ x: Math.max(8, Math.min(x, room.clientWidth - el.offsetWidth - 8)), y: Math.max(8, Math.min(y, room.clientHeight - el.offsetHeight - 8)) });
  }, [x, y, items.length]);
  useEffect(() => {
    const from = document.activeElement as HTMLElement | null;
    const outside = (e: Event) => {
      if (!box.current?.contains(e.target as Node)) closeNow.current();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' && e.key !== 'Tab') return;
      e.preventDefault();
      e.stopPropagation();
      closeNow.current();
      if (from?.isConnected) from.focus();
    };
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('wheel', outside, true);
    document.addEventListener('keydown', key, true);
    box.current?.querySelector<HTMLElement>('[role=menuitem]')?.focus();
    return () => {
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('wheel', outside, true);
      document.removeEventListener('keydown', key, true);
    };
  }, []);
  const move = (e: React.KeyboardEvent) => {
    const els = [...(box.current?.querySelectorAll<HTMLElement>('[role=menuitem]') ?? [])];
    const i = els.indexOf(document.activeElement as HTMLElement);
    const to = e.key === 'ArrowDown' ? i + 1 : e.key === 'ArrowUp' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? els.length - 1 : null;
    if (to === null) return;
    e.preventDefault();
    e.stopPropagation();
    els[(to + els.length) % els.length]?.focus();
  };
  return (
    <div
      ref={box}
      data-ui
      data-body-menu
      role="menu"
      aria-label={title}
      onKeyDown={move}
      onPointerDown={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      onContextMenu={(e) => (e.preventDefault(), e.stopPropagation())}
      className="anim-pop absolute z-50 max-w-[min(320px,90vw)] min-w-[200px] rounded-xl border border-line-strong bg-raised p-1 shadow-panel"
      style={{ left: at.x, top: at.y }}
    >
      <div className="truncate px-2.5 py-1.5 text-xs font-semibold text-muted" title={title}>
        {title}
      </div>
      {items.map((it) => (
        <button
          key={it.label}
          role="menuitem"
          type="button"
          onClick={() => {
            onClose();
            it.onSelect();
          }}
          className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm text-text outline-none hover:bg-surface-3 focus:bg-surface-3"
        >
          <span className="flex w-4 shrink-0 justify-center text-muted">{it.icon}</span>
          <span className="min-w-0 flex-1 truncate">{it.label}</span>
        </button>
      ))}
    </div>
  );
}
