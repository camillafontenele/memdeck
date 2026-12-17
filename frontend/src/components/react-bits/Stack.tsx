// Adapted from the React Bits Stack source supplied for MemDeck.
// Copyright (c) 2026 David Haz. See LICENSE.md in this directory.
import type { ReactNode } from "react";
import { AnimatePresence, motion, useIsPresent, useReducedMotion } from "motion/react";

type StackCard = {
  id: string;
  content?: ReactNode;
};

type StackProps = {
  cards: StackCard[];
};

// The fan placement and spring come from React Bits. The study session
// controls the order so flipping a card cannot advance the review queue.
const spring = { type: "spring", stiffness: 235, damping: 23 } as const;
const spread = 0.26;
const depth = 0.25;

export default function Stack({ cards }: StackProps) {
  const reducedMotion = useReducedMotion() === true;
  const backingCount = cards.length ? Math.max(0, 3 - cards.length) : 0;
  const layers = [
    ...cards.map(({ id, content }) => ({ key: `card:${id}`, content })),
    ...Array.from({ length: backingCount }, (_, index) => ({
      key: `backing:${index}`,
      content: undefined,
    })),
  ];

  return (
    <div className="relative isolate grid min-w-0 grid-cols-[minmax(0,1fr)] py-3 sm:py-4">
      <AnimatePresence initial={false}>
        {layers.map(({ key, content }, position) => (
          <StackLayer
            key={key}
            content={content}
            position={position}
            count={layers.length}
            reducedMotion={reducedMotion}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}

function StackLayer({
  content,
  position,
  count,
  reducedMotion,
}: {
  content?: ReactNode;
  position: number;
  count: number;
  reducedMotion: boolean;
}) {
  const isPresent = useIsPresent();
  const isTop = position === 0;
  const interactive = isTop && isPresent;
  const placement = {
    x: 0,
    y: position * 6,
    rotate: position * spread * 8,
    scale: 1 - position * depth * 0.12,
    opacity: 1,
  };

  return (
    <motion.div
      data-stack-top={isTop || undefined}
      aria-hidden={interactive ? undefined : true}
      inert={!interactive}
      className={`col-start-1 row-start-1 min-w-0 origin-[90%_90%] ${interactive ? "" : "pointer-events-none"}`}
      style={{ zIndex: isPresent ? count - position : count + 1 }}
      initial={reducedMotion ? false : { ...placement, opacity: 0 }}
      animate={placement}
      exit={reducedMotion
        ? { opacity: 0, transition: { duration: 0 } }
        : { x: 88, y: -14, rotate: 7, scale: 0.98, opacity: 0, transition: { duration: 0.3, ease: "easeInOut" } }}
      transition={reducedMotion ? { duration: 0 } : spring}
    >
      {isTop ? content : (
        <div className={`h-full rounded-[1.75rem] border border-primary/20 ${position === 1 ? "bg-[#f0e8fc]" : "bg-[#e5d8fa]"}`} />
      )}
    </motion.div>
  );
}
