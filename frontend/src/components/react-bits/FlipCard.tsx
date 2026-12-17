// Adapted from React Bits Flip Card (https://reactbits.dev/micro/flip-card).
// Copyright (c) 2026 David Haz. See LICENSE.md in this directory.
import { useEffect, useId, type ReactNode, type Ref } from "react";
import { animate, motion, useMotionTemplate, useMotionValue, useReducedMotion } from "motion/react";

type FlipCardProps = {
  ref?: Ref<HTMLButtonElement>;
  front: ReactNode;
  back: ReactNode;
  faceDescription: string;
  flipped: boolean;
  onFlipChange: (flipped: boolean) => void;
  disabled?: boolean;
};

export default function FlipCard({
  ref,
  front,
  back,
  faceDescription,
  flipped,
  onFlipChange,
  disabled = false,
}: FlipCardProps) {
  const reducedMotion = useReducedMotion();
  const descriptionId = useId();
  const target = flipped ? 180 : 0;
  const turn = useMotionValue(target);
  const transform = useMotionTemplate`perspective(1100px) rotateY(${turn}deg)`;

  useEffect(() => {
    if (reducedMotion) {
      turn.jump(target);
      return;
    }
    if (turn.get() === target) return;

    const animation = animate(turn, target, {
      type: "spring",
      stiffness: 170,
      damping: 20,
      restDelta: 0.05,
    });
    return () => animation.stop();
  }, [reducedMotion, target, turn]);

  return (
    <>
      <button
        ref={ref}
        type="button"
        aria-label="Virar flashcard"
        aria-describedby={descriptionId}
        aria-pressed={flipped}
        aria-disabled={disabled || undefined}
        className="group/flip block w-full min-w-0 cursor-pointer rounded-[1.75rem] text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 aria-disabled:cursor-wait"
        onClick={() => { if (!disabled) onFlipChange(!flipped); }}
      >
        <motion.span
          aria-hidden="true"
          className="study-flip"
          style={reducedMotion ? undefined : { transform }}
        >
          <span className="study-face" data-inactive={flipped}>{front}</span>
          <span className="study-face study-face--answer" data-inactive={!flipped}>{back}</span>
        </motion.span>
      </button>
      <span id={descriptionId} aria-live="polite" className="sr-only">{faceDescription}</span>
    </>
  );
}
