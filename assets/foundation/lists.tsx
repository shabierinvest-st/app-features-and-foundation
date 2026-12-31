import { GripVertical, type LucideIcon } from "lucide-react";
import {
  AnimatePresence,
  Reorder,
  animate,
  motion,
  useDragControls,
  useIsPresent,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  useVelocity,
} from "motion/react";
import { type PointerEvent, type ReactNode, useEffect, useRef, useState } from "react";

import { cx } from "./cx";
import { useTexts } from "./texts";

// Motion in JavaScript ignores the CSS rule for people who have turned motion off, so each component here asks itself.
const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];
const FOLD_SECONDS = 0.34;
const SETTLE = { type: "spring" as const, stiffness: 420, damping: 38 };
const INSTANT = { duration: 0 };

/* ---------- rows that fold away ---------- */

const FOLDED = { opacity: 0, rotateX: -75 };

/** Folds its content when it leaves the page, like a note tucked in under the row above. */
function Fold({
  as,
  className,
  children,
}: {
  as: "div" | "li";
  className?: string | undefined;
  children: ReactNode;
}) {
  const present = useIsPresent();
  const calm = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  // What is on its way out can be neither tapped nor reached with the keyboard.
  useEffect(() => {
    if (box.current) box.current.inert = !present;
  }, [present]);
  const Outer = as === "li" ? motion.li : motion.div;
  return (
    <Outer
      initial={{ height: 0 }}
      animate={{ height: "auto", transitionEnd: { overflow: "visible" } }}
      exit={{ height: 0, marginBottom: 0, overflow: "clip" }}
      transition={calm ? INSTANT : { duration: FOLD_SECONDS, ease: EASE_OUT }}
      style={{ overflow: "clip", perspective: 700 }}
    >
      <motion.div
        ref={box}
        initial={FOLDED}
        animate={{ opacity: 1, rotateX: 0 }}
        exit={FOLDED}
        transition={calm ? INSTANT : { duration: FOLD_SECONDS * 0.8, ease: EASE_OUT }}
        style={{ transformOrigin: "50% 0%" }}
        className={className}
      >
        {children}
      </motion.div>
    </Outer>
  );
}

/** Rows in a list (put a `<ul>` around it). A removed row folds and the rest close up. */
export function FoldRows<T>({
  items,
  keyOf,
  className,
  children,
}: {
  items: readonly T[];
  keyOf: (item: T) => string;
  className?: string;
  children: (item: T) => ReactNode;
}) {
  return (
    <AnimatePresence initial={false}>
      {items.map((item) => (
        <Fold key={keyOf(item)} as="li" className={className}>
          {children(item)}
        </Fold>
      ))}
    </AnimatePresence>
  );
}

/** A box that is only there sometimes. Wrap a list that disappears with its last row, or the row never gets to fold. */
export function FoldAway({ show, children }: { show: boolean; children: ReactNode }) {
  return (
    <AnimatePresence initial={false}>
      {show && (
        <Fold key="box" as="div">
          {children}
        </Fold>
      )}
    </AnimatePresence>
  );
}

/* ---------- a row to swipe ---------- */

/** How much of the action is seen when the row stands open. */
const ACTION = 104;
/** This close to the edge of the screen the phone reads the swipe as back or forward. */
const EDGE = 24;

/** Where the row stops when the finger lets go: open or shut, never further. */
export function swipeRest(offset: number, velocity: number, open: boolean): number {
  if (velocity < -400) return -ACTION;
  if (velocity > 400) return 0;
  return (open ? -ACTION : 0) + offset < -ACTION / 2 ? -ACTION : 0;
}

/**
 * A row to swipe to the left on a phone. The swipe only shows the action: it runs with a tap. The same action must
 * always stand as an ordinary button in the row, for mouse, keyboard and screen readers.
 */
export function SwipeRow({
  label,
  icon: Icon,
  onAction,
  disabled = false,
  className,
  children,
}: {
  label: string;
  icon: LucideIcon;
  onAction: () => void;
  disabled?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const x = useMotionValue(0);
  const width = useTransform(x, (v) => Math.max(0, -v));
  const scale = useTransform(x, [-ACTION, -24], [1, 0.5]);
  const controls = useDragControls();
  const calm = useReducedMotion();
  const open = useRef(false);

  function settle(to: number) {
    open.current = to !== 0;
    animate(x, to, calm ? INSTANT : SETTLE);
  }
  function start(e: PointerEvent) {
    if (disabled || e.pointerType !== "touch") return;
    if (e.clientX < EDGE || e.clientX > window.innerWidth - EDGE) return;
    if (
      e.target instanceof Element &&
      e.target.closest("button, a, input, select, label, [role=switch]")
    )
      return;
    controls.start(e);
  }

  return (
    <div className="fd-swipe">
      <motion.button
        type="button"
        aria-hidden="true"
        tabIndex={-1}
        style={{ width }}
        onClick={() => {
          settle(0);
          onAction();
        }}
      >
        <motion.span style={{ scale }}>
          <Icon />
          {label}
        </motion.span>
      </motion.button>
      <motion.div
        drag="x"
        dragListener={false}
        dragControls={controls}
        dragDirectionLock
        dragConstraints={{ left: -ACTION, right: 0 }}
        dragElastic={{ left: 0.45, right: 0 }}
        dragMomentum={false}
        style={{ x }}
        onPointerDown={start}
        onDragEnd={(_, info) => settle(swipeRest(info.offset.x, info.velocity.x, open.current))}
        onClick={() => {
          if (open.current) settle(0);
        }}
        className={className}
      >
        {children}
      </motion.div>
    </div>
  );
}

/* ---------- a list to put in order ---------- */

const orderKey = (list: string) => `app.order.${list}`;

/** The order someone has dragged a list into, kept in the browser as ids only. */
export function loadOrder(list: string): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(orderKey(list)) ?? "[]");
    return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}
export function saveOrder(list: string, ids: string[]) {
  try {
    localStorage.setItem(orderKey(list), JSON.stringify(ids));
  } catch {
    // Private mode or full storage: the order lasts until the page is reloaded.
  }
}
/** New items come last and what is gone is skipped. */
export function arrange<T>(items: readonly T[], keyOf: (item: T) => string, order: string[]): T[] {
  const place = new Map(order.map((id, i) => [id, i]));
  const at = (item: T) => place.get(keyOf(item)) ?? order.length;
  return [...items].sort((a, b) => at(a) - at(b));
}
/**
 * Everything `SortableRows` needs for a list that remembers its order: `const own = useOwnOrder("cars", cars, (c) => c.id)`
 * and `<SortableRows {...own} …>`. The saved order is read after the first render, because a server cannot know it.
 */
export function useOwnOrder<T>(list: string, items: readonly T[], keyOf: (item: T) => string) {
  const [order, setOrder] = useState<string[]>([]);
  useEffect(() => setOrder(loadOrder(list)), [list]);
  return {
    items: arrange(items, keyOf, order),
    keyOf,
    onOrder: setOrder,
    onDone: (ids: string[]) => saveOrder(list, ids),
  };
}
/** Moves a row one step up (-1) or down (1). At the end of the list nothing happens. */
export function moveBy(ids: readonly string[], id: string, step: -1 | 1): string[] {
  const from = ids.indexOf(id);
  const to = from + step;
  const next = [...ids];
  if (from < 0 || to < 0 || to >= ids.length) return next;
  next.splice(from, 1);
  next.splice(to, 0, id);
  return next;
}

/**
 * A list to put in order. The row is lifted by its handle and the others make room. The handle also moves with the
 * arrow keys, and a screen reader hears where the row landed.
 */
export function SortableRows<T>({
  label,
  items,
  keyOf,
  nameOf,
  onOrder,
  onDone,
  children,
}: {
  label: string;
  items: readonly T[];
  keyOf: (item: T) => string;
  nameOf: (item: T) => string;
  /** The order while the row is dragged. */
  onOrder: (ids: string[]) => void;
  /** The order when the row has been dropped or moved a step: save it here. */
  onDone: (ids: string[]) => void;
  children: (item: T) => ReactNode;
}) {
  const t = useTexts();
  const [said, setSaid] = useState("");
  const ids = items.map(keyOf);
  // The drop reads the latest order, which may have changed after the row was drawn.
  const latest = useRef(ids);
  latest.current = ids;
  const tell = (item: T, order: string[]) =>
    setSaid(t.moved(nameOf(item), order.indexOf(keyOf(item)) + 1, order.length));
  return (
    <>
      <Reorder.Group
        as="ul"
        axis="y"
        values={ids}
        onReorder={onOrder}
        aria-label={label}
        className="fd-sortable"
      >
        {items.map((item) => (
          <SortableRow
            key={keyOf(item)}
            id={keyOf(item)}
            name={nameOf(item)}
            movable={items.length > 1}
            onStep={(by) => {
              const next = moveBy(ids, keyOf(item), by);
              onOrder(next);
              onDone(next);
              tell(item, next);
            }}
            onDrop={() => {
              onDone(latest.current);
              tell(item, latest.current);
            }}
          >
            {children(item)}
          </SortableRow>
        ))}
      </Reorder.Group>
      <p role="status" className="fd-sr">
        {said}
      </p>
    </>
  );
}

function SortableRow({
  id,
  name,
  movable,
  onStep,
  onDrop,
  children,
}: {
  id: string;
  name: string;
  movable: boolean;
  onStep: (by: -1 | 1) => void;
  onDrop: () => void;
  children: ReactNode;
}) {
  const t = useTexts();
  const controls = useDragControls();
  const calm = useReducedMotion();
  const [lifted, setLifted] = useState(false);
  // The place of the finger and not the row: the row jumps when it changes places with another.
  const finger = useMotionValue(0);
  const tilt = useSpring(useTransform(useVelocity(finger), [-900, 900], [24, -24]), {
    stiffness: 210,
    damping: 9,
    mass: 0.6,
  });
  return (
    <Reorder.Item
      value={id}
      dragListener={false}
      dragControls={controls}
      // The handle takes the focus, not the row.
      tabIndex={-1}
      onDragStart={(_, info) => finger.jump(info.point.y)}
      onDrag={(_, info) => finger.set(info.point.y)}
      onDragEnd={() => {
        setLifted(false);
        onDrop();
      }}
      initial={false}
      animate={
        lifted
          ? { scale: 1.025, boxShadow: "0px 22px 40px -12px rgba(4, 12, 34, 0.45)", borderRadius: 16 }
          : { scale: 1, boxShadow: "0px 0px 0px 0px rgba(4, 12, 34, 0)", borderRadius: 0 }
      }
      transition={calm ? INSTANT : SETTLE}
      className={cx(lifted && "fd-lifted")}
    >
      {lifted && (
        // The finger covers the handle, so the bubble shows what is being held. It swings with the speed.
        <motion.span aria-hidden="true" style={calm ? {} : { rotate: tilt }} className="fd-bubble">
          {name}
        </motion.span>
      )}
      {movable && (
        <button
          type="button"
          aria-label={t.move(name)}
          title={t.dragToMove}
          onPointerDown={(e) => {
            setLifted(true);
            controls.start(e);
          }}
          // A tap without a drag moves nothing, so the row is put back here.
          onPointerUp={() => setLifted(false)}
          onPointerCancel={() => setLifted(false)}
          onKeyDown={(e) => {
            if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
            e.preventDefault();
            onStep(e.key === "ArrowUp" ? -1 : 1);
          }}
        >
          <GripVertical />
        </button>
      )}
      <div>{children}</div>
    </Reorder.Item>
  );
}
