import useEmblaCarousel from "embla-carousel-react";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";

const SLIDE = 264;

/** The middle is sharp and full size. To the sides the cards get smaller, blurred and fainter. */
export function slideDepth(distance: number) {
  const away = Math.min(1, Math.abs(distance));
  return {
    transform: `translateX(${-Math.sign(distance) * 22 * away || 0}%) scale(${1 - 0.26 * away})`,
    filter: away > 0.01 ? `blur(${(5 * away).toFixed(2)}px)` : "none",
    opacity: 1 - 0.55 * away,
  };
}

/** Cards in depth, to swipe or press through. Each needs a short name for its button. */
export function DepthCarousel({
  label,
  slides,
  start = 0,
}: {
  label: string;
  slides: readonly { id: string; name: string; content: ReactNode }[];
  start?: number;
}) {
  const [viewport, embla] = useEmblaCarousel({
    align: "center",
    containScroll: false,
    startIndex: start,
    duration: 26,
  });
  const cards = useRef<(HTMLElement | null)[]>([]);
  const [selected, setSelected] = useState(start);
  const paint = useCallback(() => {
    if (!embla) return;
    const snaps = embla.scrollSnapList();
    const span = (snaps[snaps.length - 1] ?? 0) - (snaps[0] ?? 0);
    if (!(span > 0)) return; // not measured yet, or hidden
    const place = embla.scrollProgress();
    snaps.forEach((snap, i) => {
      const card = cards.current[i];
      if (card) Object.assign(card.style, slideDepth(((snap - place) / span) * (snaps.length - 1)));
    });
  }, [embla]);
  useEffect(() => {
    if (!embla) return undefined;
    const select = () => setSelected(embla.selectedScrollSnap());
    paint();
    embla.on("scroll", paint).on("reInit", paint).on("select", select);
    return () => {
      embla.off("scroll", paint).off("reInit", paint).off("select", select);
    };
  }, [embla, paint]);
  function show(i: number) {
    setSelected(i);
    embla?.scrollTo(i, window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
  return (
    <section aria-label={label} className="fd-carousel">
      <div ref={viewport}>
        {/* Where the cards are before the carousel has measured itself, so that nothing jumps when the page wakes. */}
        <div style={{ transform: `translate3d(calc(50% - ${(start + 0.5) * SLIDE}px), 0, 0)` }}>
          {slides.map((s, i) => (
            <div key={s.id} style={{ width: SLIDE, zIndex: selected === i ? 1 : 0 }}>
              <div
                ref={(node) => {
                  cards.current[i] = node;
                }}
                style={slideDepth(i - start)}
                onClick={() => {
                  if (selected !== i) show(i);
                }}
              >
                {s.content}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div role="group" aria-label={label}>
        {slides.map((s, i) => (
          <button key={s.id} type="button" aria-pressed={selected === i} onClick={() => show(i)}>
            {s.name}
          </button>
        ))}
      </div>
    </section>
  );
}
