import { memo, useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as RPointerEvent, RefObject, WheelEvent as RWheelEvent } from 'react';
import type { TreeEntry, TreeNode } from '../types';
import { stitchGame } from '../gameTree';

/* ───────── layout ───────── */
const X_GAP = 84; // horizontal distance between neighbouring leaves (wider: α/β label under each node)
const Y_GAP = 120; // vertical distance between levels
const R = 17; // node radius
const LABEL_H = 18; // space under a node for the α/β label (edges start below it)

interface Laid {
  node: TreeNode;
  x: number;
  y: number;
  parent: Laid | null;
  children: Laid[];
  /** on the chosen path (single turn) or the played path (whole game) */
  onPV: boolean;
  /** set when a turn's search starts at this node (whole-game view) */
  turnLabel: number | null;
  /** number of children that exist but are collapsed (not drawn) */
  hidden: number;
}

interface Layout {
  nodes: Laid[];
  width: number;
  height: number;
  edges: { normal: string; pruned: string; pv: string };
}

/** The AI's chosen line: follow the child whose value equals the parent's value. */
function principalVariation(root: TreeNode): Set<string> {
  const s = new Set<string>([root.id]);
  let cur = root;
  while (cur.children.length > 0) {
    const next = cur.children.find((c) => !c.pruned && c.value === cur.value);
    if (!next) break;
    s.add(next.id);
    cur = next;
  }
  return s;
}

/**
 * Classic tidy layout: leaves are spaced evenly, parents are centred over their children.
 * Only nodes for which isOpen() is true show their children; the others stay collapsed.
 */
function buildLayout(
  root: TreeNode,
  pathIds: Set<string>,
  turnRoots: Map<string, number> | null,
  isOpen: (n: TreeNode) => boolean,
): Layout {
  const nodes: Laid[] = [];
  let leaf = 0;
  let maxDepth = 0;

  function walk(n: TreeNode, depth: number, parent: Laid | null): Laid {
    const l: Laid = {
      node: n,
      x: 0,
      y: depth * Y_GAP,
      parent,
      children: [],
      onPV: pathIds.has(n.id),
      turnLabel: turnRoots?.get(n.id) ?? null,
      hidden: 0,
    };
    nodes.push(l);
    maxDepth = Math.max(maxDepth, depth);
    const kids = isOpen(n) ? n.children : [];
    if (kids.length === 0) {
      l.hidden = n.children.length;
      l.x = leaf++ * X_GAP;
    } else {
      l.children = kids.map((c) => walk(c, depth + 1, l));
      l.x = (l.children[0].x + l.children[l.children.length - 1].x) / 2;
    }
    return l;
  }
  const top = walk(root, 0, null);
  void top;

  // One <path> per edge category keeps thousands of edges cheap to render.
  let normal = '';
  let pruned = '';
  let pv = '';
  for (const l of nodes) {
    if (!l.parent) continue;
    const y0 = l.parent.y + R + LABEL_H;
    const y1 = l.y - R;
    const m = (y0 + y1) / 2;
    const d = `M${l.parent.x} ${y0}C${l.parent.x} ${m} ${l.x} ${m} ${l.x} ${y1}`;
    if (l.node.pruned) pruned += d;
    else if (l.onPV) pv += d;
    else normal += d;
  }

  return {
    nodes,
    width: Math.max((leaf - 1) * X_GAP, 0),
    height: maxDepth * Y_GAP,
    edges: { normal, pruned, pv },
  };
}

const fmt = (v: number | null) => {
  if (v === null) return '✂';
  const a = Math.abs(v);
  if (a >= 10000) return `${Math.round(v / 1000)}k`;
  if (a >= 1000) return `${(v / 1000).toFixed(1)}k`;
  return String(Number(v.toFixed(1)));
};
const fmtAB = (v: number | null, inf: string) => (v === null ? inf : fmt(v));
const LABEL = { max: 'MAX (AI)', min: 'MIN (You)', leaf: 'EVAL' } as const;

/* ───────── nodes layer (memoised so panning doesn't re-render thousands of nodes) ───────── */
interface DragState {
  down: boolean;
  moved: boolean;
  sx: number;
  sy: number;
  ox: number;
  oy: number;
}

interface NodesProps {
  nodes: Laid[];
  selectedId: string | null;
  showText: boolean;
  showLabels: boolean;
  showAB: boolean;
  dragRef: RefObject<DragState>;
  onSelect: (l: Laid) => void;
  onToggle: (l: Laid) => void;
}

const NodesLayer = memo(function NodesLayer({
  nodes,
  selectedId,
  showText,
  showLabels,
  showAB,
  dragRef,
  onSelect,
  onToggle,
}: NodesProps) {
  return (
    <>
      {nodes.map((l) => (
        <g
          key={l.node.id}
          transform={`translate(${l.x},${l.y})`}
          className={`tv-node ${l.node.type}${l.node.pruned ? ' pruned' : ''}${
            l.onPV ? ' pv' : ''
          }${selectedId === l.node.id ? ' sel' : ''}`}
          onClick={() => {
            if (!dragRef.current.moved) onSelect(l);
          }}
          onDoubleClick={() => onToggle(l)}
        >
          <circle r={R} />
          {showText && (
            <text className="tv-val" textAnchor="middle" dy="0.35em">
              {fmt(l.node.value)}
            </text>
          )}
          {showAB && (
            <text
              className="tv-ab"
              textAnchor="middle"
              y={R + 13}
              style={{ fontSize: 10, fill: 'currentColor', opacity: 0.75 }}
            >
              α {fmtAB(l.node.alpha, '−∞')} β {fmtAB(l.node.beta, '+∞')}
            </text>
          )}
          {showAB && l.hidden > 0 && (
            <text
              className="tv-hidden"
              textAnchor="middle"
              y={R + 27}
              style={{ fontSize: 10, fill: 'currentColor', opacity: 0.6 }}
            >
              ＋{l.hidden}
            </text>
          )}
          {l.turnLabel !== null && (
            <text className="tv-badge" textAnchor="middle" y={-R - 8}>
              Turn {l.turnLabel}
            </text>
          )}
          {showLabels && l.parent && l.node.column !== null && (
            <text
              className="tv-elabel"
              textAnchor="middle"
              x={(l.parent.x - l.x) / 2}
              y={(l.parent.y - l.y) / 2}
              dy="0.35em"
            >
              c{l.node.column + 1}
            </text>
          )}
        </g>
      ))}
    </>
  );
});

/* ───────── viewer ───────── */
interface Props {
  history: TreeEntry[];
  onClose: () => void;
}

type Mode = 'game' | number;

export function TreeViewer({ history, onClose }: Props) {
  const [mode, setMode] = useState<Mode>('game');
  const [selected, setSelected] = useState<Laid | null>(null);
  const [view, setView] = useState({ x: 0, y: 0, k: 1 });
  // manual expand/collapse; default = only the chosen/played path is open
  const [override, setOverride] = useState<Map<string, boolean>>(() => new Map());
  const wrapRef = useRef<HTMLDivElement>(null);
  const drag = useRef<DragState>({ down: false, moved: false, sx: 0, sy: 0, ox: 0, oy: 0 });

  const game = useMemo(() => stitchGame(history), [history]);
  const entry = mode === 'game' ? null : history[Math.min(mode, history.length - 1)];
  const pv = useMemo(() => (entry ? principalVariation(entry.tree) : game.played), [entry, game]);
  const isOpen = (n: TreeNode) => override.get(n.id) ?? pv.has(n.id);
  const lay = useMemo(
    () => buildLayout(entry ? entry.tree : game.tree, pv, entry ? null : game.turnRoots, isOpen),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [entry, game, pv, override],
  );

  function toggle(l: Laid) {
    if (l.node.children.length === 0) return;
    const id = l.node.id;
    setOverride((m) => new Map(m).set(id, !isOpen(l.node)));
  }
  const totalExpanded = history.reduce((sum, h) => sum + h.stats.nodes, 0);

  function fitView() {
    const el = wrapRef.current;
    if (!el) return;
    const { width: w, height: h } = el.getBoundingClientRect();
    const pad = 60;
    const k = Math.min(
      (w - pad * 2) / Math.max(lay.width, 1),
      (h - pad * 2) / Math.max(lay.height, 1),
      1.3,
    );
    setView({ k, x: (w - lay.width * k) / 2, y: pad });
  }

  // Fit the whole tree on screen whenever a different tree is shown.
  useEffect(() => {
    fitView();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entry, game]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  function zoomAt(mx: number, my: number, factor: number) {
    setView((v) => {
      const k = Math.min(Math.max(v.k * factor, 0.01), 3);
      return { k, x: mx - (mx - v.x) * (k / v.k), y: my - (my - v.y) * (k / v.k) };
    });
  }

  function onWheel(e: RWheelEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    zoomAt(e.clientX - rect.left, e.clientY - rect.top, e.deltaY < 0 ? 1.15 : 1 / 1.15);
  }

  function zoomButton(factor: number) {
    const rect = wrapRef.current?.getBoundingClientRect();
    if (rect) zoomAt(rect.width / 2, rect.height / 2, factor);
  }

  function onPointerDown(e: RPointerEvent<HTMLDivElement>) {
    drag.current = { down: true, moved: false, sx: e.clientX, sy: e.clientY, ox: view.x, oy: view.y };
  }
  function onPointerMove(e: RPointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d.down) return;
    const dx = e.clientX - d.sx;
    const dy = e.clientY - d.sy;
    if (!d.moved) {
      if (Math.hypot(dx, dy) < 4) return;
      d.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    setView((v) => ({ ...v, x: d.ox + dx, y: d.oy + dy }));
  }
  function onPointerUp() {
    drag.current.down = false;
  }

  function pickMode(m: Mode) {
    setMode(m);
    setSelected(null);
    setOverride(new Map());
  }

  const path: string[] = [];
  for (let n = selected; n && n.parent; n = n.parent) path.unshift(`c${(n.node.column ?? 0) + 1}`);

  return (
    <div className="tv" role="dialog" aria-label="Minimax tree">
      <div className="tv-head">
        <div>
          <h2>Minimax tree</h2>
          <p>
            {entry
              ? `Turn ${entry.turn} · ${lay.nodes.length.toLocaleString()} nodes drawn · ${entry.stats.nodes.toLocaleString()} expanded · AI chose column ${entry.stats.column + 1}`
              : `Whole game · ${history.length} AI turn${history.length === 1 ? '' : 's'} · ${lay.nodes.length.toLocaleString()} nodes drawn · ${totalExpanded.toLocaleString()} expanded`}
          </p>
        </div>
        <div className="tv-turns" aria-label="Choose view">
          <button
            type="button"
            className={`tv-turn${mode === 'game' ? ' active' : ''}`}
            onClick={() => pickMode('game')}
          >
            Whole game
          </button>
          {history.map((h, i) => (
            <button
              key={h.turn}
              type="button"
              className={`tv-turn${mode === i ? ' active' : ''}`}
              onClick={() => pickMode(i)}
            >
              Turn {h.turn}
            </button>
          ))}
        </div>
        <div className="tv-tools">
          <button type="button" className="btn small" onClick={() => zoomButton(1.3)} aria-label="Zoom in">
            +
          </button>
          <button type="button" className="btn small" onClick={() => zoomButton(1 / 1.3)} aria-label="Zoom out">
            −
          </button>
          <button type="button" className="btn small" onClick={() => setOverride(new Map())}>
            Path only
          </button>
          <button type="button" className="btn small" onClick={fitView}>
            Fit all
          </button>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close tree">
            ✕
          </button>
        </div>
      </div>

      <div
        ref={wrapRef}
        className="tv-wrap"
        onWheel={onWheel}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <svg
          className="tv-svg"
          onClick={(e) => {
            if (!drag.current.moved && e.target === e.currentTarget) setSelected(null);
          }}
        >
          <g transform={`translate(${view.x},${view.y}) scale(${view.k})`}>
            <path className="tv-edge" d={lay.edges.normal} />
            <path className="tv-edge pruned" d={lay.edges.pruned} />
            <path className="tv-edge pv" d={lay.edges.pv} />
            <NodesLayer
              nodes={lay.nodes}
              selectedId={selected ? selected.node.id : null}
              showText={view.k > 0.3}
              showLabels={view.k > 0.6}
              showAB={view.k > 0.5}
              dragRef={drag}
              onSelect={setSelected}
              onToggle={toggle}
            />
          </g>
        </svg>

        <div className="tv-legend" aria-hidden="true">
          <span><i className="lg max" />MAX (AI)</span>
          <span><i className="lg min" />MIN (You)</span>
          <span><i className="lg leaf" />Heuristic value</span>
          <span><i className="lg cut" />Pruned</span>
          <span><i className="lg pvl" />{entry ? 'Chosen path' : 'Played moves'}</span>
        </div>
        <div className="tv-help" aria-hidden="true">Scroll to zoom · drag to pan · click a node · double-click to expand / collapse</div>
      </div>

      <div className="tv-info">
        {selected ? (
          <>
            <strong>{LABEL[selected.node.type]}</strong>
            <span>{selected.node.column === null ? 'root' : `column ${selected.node.column + 1}`}</span>
            <span>value {selected.node.value === null ? '— (pruned)' : selected.node.value}</span>
            <span>
              α {selected.node.alpha ?? '−∞'} · β {selected.node.beta ?? '+∞'}
            </span>
            <span>depth {Math.round(selected.y / Y_GAP)}</span>
            <span>path: root{path.length ? ` → ${path.join(' → ')}` : ''}</span>
            {selected.node.children.length > 0 && (
              <button type="button" className="btn small" onClick={() => toggle(selected)}>
                {isOpen(selected.node)
                  ? 'Collapse'
                  : `Expand (${selected.node.children.length})`}
              </button>
            )}
          </>
        ) : (
          <span>Select a node to see its value, α/β and the moves that lead to it.</span>
        )}
      </div>
    </div>
  );
}