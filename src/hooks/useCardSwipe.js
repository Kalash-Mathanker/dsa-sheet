import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import {
  animate,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";

const EDGE_GUARD_PX = 10;
const DRAG_SLOP = 8;
const DIRECTION_RATIO = 0.95;
const SWIPE_DIST_X = 80;
const SWIPE_DIST_Y = 80;
const VELOCITY_DIST_X = 34;
const VELOCITY_DIST_Y = 34;
const VELOCITY_THRESHOLD = 0.32; // px / ms

const SPRING_SNAP = {
  type: "spring",
  stiffness: 420,
  damping: 32,
  mass: 0.85,
};

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function hasHorizontalScrollAncestor(target, root) {
  let el = target instanceof Element ? target : null;
  while (el && el !== root) {
    if (el.scrollWidth > el.clientWidth + 12) {
      const ov = getComputedStyle(el).overflowX;
      if (ov === "auto" || ov === "scroll") return true;
    }
    el = el.parentElement;
  }
  return false;
}

/**
 * Motion-powered gesture & spring physics hook scoped strictly to the active card.
 * Drives GPU transform MotionValues at 60/120fps without React re-renders during dragging,
 * while preserving native browser edge-back swipes and unconstrained card vertical scrolling.
 */
export function useCardSwipe({
  cardRef,
  scrollRef,
  itemKey,
  enabled = true,
  hasPrev = false,
  hasNext = false,
  onSwipeLeft,
  onSwipeRight,
  onSwipeUp,
}) {
  const reducedMotion = useReducedMotion();

  const dragX = useMotionValue(0);
  const dragY = useMotionValue(0);
  const cardOpacity = useMotionValue(1);
  const rotate = useTransform(dragX, [-280, 0, 280], [-14, 0, 14]);

  // Continuous stack progress [0..1] for background cards rising underneath.
  const forwardProgress = useTransform([dragX, dragY], ([lx, ly]) =>
    clamp01(Math.max(lx < 0 ? -lx / 160 : 0, ly < 0 ? -ly / 150 : 0))
  );
  const prevRevealProgress = useTransform(dragX, (lx) =>
    clamp01(lx > 0 ? lx / 160 : 0)
  );

  // Direction indicator badge opacities.
  const leftBadgeOpacity = useTransform(dragX, [-20, -100], [0, 1]);
  const rightBadgeOpacity = useTransform(dragX, [20, 100], [0, 1]);
  const upBadgeOpacity = useTransform(dragY, [-20, -95], [0, 1]);

  const gestureRef = useRef(null);
  const flyingRef = useRef(false);
  const animsRef = useRef([]);
  const mouseListenersRef = useRef(null);

  const propsRef = useRef({
    enabled,
    hasPrev,
    hasNext,
    reducedMotion,
    onSwipeLeft,
    onSwipeRight,
    onSwipeUp,
  });
  propsRef.current = {
    enabled,
    hasPrev,
    hasNext,
    reducedMotion,
    onSwipeLeft,
    onSwipeRight,
    onSwipeUp,
  };

  const stopAnimations = useCallback(() => {
    for (const ctrl of animsRef.current) ctrl?.stop?.();
    animsRef.current = [];
  }, []);

  // Synchronously reset active-slot offsets right when promoted item commits so the newly
  // elevated background card transitions with zero frame flash.
  useLayoutEffect(() => {
    stopAnimations();
    gestureRef.current = null;
    flyingRef.current = false;
    dragX.jump(0);
    dragY.jump(0);
    cardOpacity.jump(1);
  }, [itemKey, dragX, dragY, cardOpacity, stopAnimations]);

  useEffect(() => {
    return () => {
      stopAnimations();
      if (mouseListenersRef.current) {
        window.removeEventListener("mousemove", mouseListenersRef.current.move);
        window.removeEventListener("mouseup", mouseListenersRef.current.up);
        mouseListenersRef.current = null;
      }
    };
  }, [stopAnimations]);

  const snapBack = useCallback(
    (vx = 0, vy = 0) => {
      stopAnimations();
      if (propsRef.current.reducedMotion) {
        dragX.jump(0);
        dragY.jump(0);
        cardOpacity.jump(1);
        return;
      }
      const ax = animate(dragX, 0, { ...SPRING_SNAP, velocity: vx * 1000 });
      const ay = animate(dragY, 0, { ...SPRING_SNAP, velocity: vy * 1000 });
      const ao = animate(cardOpacity, 1, { duration: 0.16 });
      animsRef.current = [ax, ay, ao];
    },
    [dragX, dragY, cardOpacity, stopAnimations]
  );

  const commitFlyOut = useCallback(
    async (direction, vx = 0, vy = 0) => {
      const p = propsRef.current;
      if (flyingRef.current) return;
      flyingRef.current = true;
      stopAnimations();

      const notify = () => {
        if (direction === "left") p.onSwipeLeft?.();
        else if (direction === "right") p.onSwipeRight?.();
        else if (direction === "up") p.onSwipeUp?.();
      };

      if (p.reducedMotion) {
        flyingRef.current = false;
        notify();
        return;
      }

      const exitX = typeof window !== "undefined" ? Math.min(window.innerWidth * 0.92, 620) : 520;
      const exitY = typeof window !== "undefined" ? Math.min(window.innerHeight * 0.78, 520) : 440;

      const targetX = direction === "left" ? -exitX : direction === "right" ? exitX : 0;
      const targetY = direction === "up" ? -exitY : 26;
      const exitOpts = { duration: 0.22, ease: [0.22, 1, 0.36, 1] };

      const ax = animate(dragX, targetX, {
        ...exitOpts,
        velocity: vx * 1000,
      });
      const ay = animate(dragY, targetY, {
        ...exitOpts,
        velocity: vy * 1000,
      });
      const ao = animate(cardOpacity, 0, {
        duration: 0.2,
        delay: 0.04,
        ease: "easeOut",
      });
      animsRef.current = [ax, ay, ao];

      await Promise.all([ax.finished, ay.finished]);
      flyingRef.current = false;
      notify();
    },
    [dragX, dragY, cardOpacity, stopAnimations]
  );

  const triggerSwipe = useCallback(
    (direction) => {
      const p = propsRef.current;
      if (!p.enabled || flyingRef.current) return;
      if (direction === "left" && !p.hasNext) return;
      if (direction === "right" && !p.hasPrev) return;

      // On the last card, marking revised via keyboard/swipe-up persists & snaps gently.
      if (direction === "up" && !p.hasNext) {
        void (async () => {
          p.onSwipeUp?.();
          if (p.reducedMotion) return;
          stopAnimations();
          const up = animate(dragY, -44, { duration: 0.14, ease: "easeOut" });
          animsRef.current = [up];
          await up.finished;
          snapBack();
        })();
        return;
      }

      void commitFlyOut(direction);
    },
    [commitFlyOut, snapBack, dragY, stopAnimations]
  );

  useEffect(() => {
    const cardEl = cardRef.current;
    if (!cardEl) return;

    const startGesture = (clientX, clientY, target, isMouse) => {
      const p = propsRef.current;
      if (!p.enabled || flyingRef.current) return null;

      // Preserve native browser/OS edge-back gestures near screen edges.
      if (!isMouse && (clientX < EDGE_GUARD_PX || clientX > window.innerWidth - EDGE_GUARD_PX)) {
        return null;
      }

      if (!(target instanceof Element) || !cardEl.contains(target)) return null;
      if (target.closest("input, textarea, select")) return null;
      if (isMouse && target.closest("button, a, [role='tab'], pre, code, table")) return null;
      if (!isMouse && hasHorizontalScrollAncestor(target, cardEl)) return null;

      stopAnimations();

      return {
        startX: clientX,
        startY: clientY,
        lastX: clientX,
        lastY: clientY,
        prevX: clientX,
        prevY: clientY,
        lastTime: performance.now(),
        prevTime: performance.now(),
        locked: null, // null | "horizontal" | "up" | "scroll"
        startedOnHandle: Boolean(target.closest("[data-swipe-handle='true']")),
      };
    };

    const moveGesture = (clientX, clientY, touchEvent) => {
      const g = gestureRef.current;
      if (!g || g.locked === "scroll") return;

      const dx = clientX - g.startX;
      const dy = clientY - g.startY;
      const now = performance.now();
      if (now - g.prevTime >= 36) {
        g.prevX = g.lastX;
        g.prevY = g.lastY;
        g.prevTime = g.lastTime;
      }
      g.lastX = clientX;
      g.lastY = clientY;
      g.lastTime = now;

      if (g.locked === null) {
        if (Math.abs(dx) < DRAG_SLOP && Math.abs(dy) < DRAG_SLOP) return;

        if (Math.abs(dx) > Math.abs(dy) * DIRECTION_RATIO) {
          g.locked = "horizontal";
        } else if (dy < -DRAG_SLOP && Math.abs(dy) > Math.abs(dx) * DIRECTION_RATIO) {
          const scroller = scrollRef?.current;
          const canScrollDown = scroller
            ? scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - 4
            : false;
          if (!canScrollDown || g.startedOnHandle) {
            g.locked = "up";
          } else {
            g.locked = "scroll";
            return;
          }
        } else {
          g.locked = "scroll";
          return;
        }
      }

      if (touchEvent?.cancelable) {
        touchEvent.preventDefault();
      }

      const p = propsRef.current;
      if (g.locked === "horizontal") {
        // Elastic resistance at deck boundaries while peeking start/end placeholder cards.
        const dampedX =
          (dx < 0 && !p.hasNext) || (dx > 0 && !p.hasPrev) ? dx * 0.34 : dx;
        dragX.set(dampedX);
        dragY.set(dy * 0.14);
      } else if (g.locked === "up") {
        const dampedY = dy < 0 ? (!p.hasNext ? dy * 0.45 : dy) : dy * 0.2;
        dragX.set(dx * 0.16);
        dragY.set(dampedY);
      }
    };

    const endGesture = () => {
      const g = gestureRef.current;
      gestureRef.current = null;
      if (!g || (g.locked !== "horizontal" && g.locked !== "up")) {
        if (dragX.get() !== 0 || dragY.get() !== 0) snapBack();
        return;
      }

      const dx = g.lastX - g.startX;
      const dy = g.lastY - g.startY;
      const dt = Math.max(12, g.lastTime - g.prevTime);
      const vx = (g.lastX - g.prevX) / dt;
      const vy = (g.lastY - g.prevY) / dt;
      const p = propsRef.current;

      if (g.locked === "horizontal") {
        if (p.hasNext && (dx <= -SWIPE_DIST_X || (dx <= -VELOCITY_DIST_X && vx <= -VELOCITY_THRESHOLD))) {
          void commitFlyOut("left", vx, vy);
          return;
        }
        if (p.hasPrev && (dx >= SWIPE_DIST_X || (dx >= VELOCITY_DIST_X && vx >= VELOCITY_THRESHOLD))) {
          void commitFlyOut("right", vx, vy);
          return;
        }
      } else if (g.locked === "up") {
        if (dy <= -SWIPE_DIST_Y || (dy <= -VELOCITY_DIST_Y && vy <= -VELOCITY_THRESHOLD)) {
          if (!p.hasNext) {
            p.onSwipeUp?.();
            snapBack(vx, vy);
          } else {
            void commitFlyOut("up", vx, vy);
          }
          return;
        }
      }

      snapBack(vx, vy);
    };

    const onTouchStart = (e) => {
      if (e.touches.length !== 1) {
        gestureRef.current = null;
        return;
      }
      const t = e.touches[0];
      gestureRef.current = startGesture(t.clientX, t.clientY, e.target, false);
    };

    const onTouchMove = (e) => {
      if (!gestureRef.current || e.touches.length !== 1) return;
      const t = e.touches[0];
      moveGesture(t.clientX, t.clientY, e);
    };

    const onTouchEnd = () => endGesture();

    const onMouseDown = (e) => {
      if (e.button !== 0) return;
      const g = startGesture(e.clientX, e.clientY, e.target, true);
      if (!g) return;
      gestureRef.current = g;

      const onMove = (me) => moveGesture(me.clientX, me.clientY, null);
      const onUp = () => {
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp);
        mouseListenersRef.current = null;
        endGesture();
      };
      mouseListenersRef.current = { move: onMove, up: onUp };
      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
    };

    cardEl.addEventListener("touchstart", onTouchStart, { passive: true });
    cardEl.addEventListener("touchmove", onTouchMove, { passive: false });
    cardEl.addEventListener("touchend", onTouchEnd, { passive: true });
    cardEl.addEventListener("touchcancel", onTouchEnd, { passive: true });
    cardEl.addEventListener("mousedown", onMouseDown);

    return () => {
      cardEl.removeEventListener("touchstart", onTouchStart);
      cardEl.removeEventListener("touchmove", onTouchMove);
      cardEl.removeEventListener("touchend", onTouchEnd);
      cardEl.removeEventListener("touchcancel", onTouchEnd);
      cardEl.removeEventListener("mousedown", onMouseDown);
      if (mouseListenersRef.current) {
        window.removeEventListener("mousemove", mouseListenersRef.current.move);
        window.removeEventListener("mouseup", mouseListenersRef.current.up);
        mouseListenersRef.current = null;
      }
    };
  }, [cardRef, scrollRef, itemKey, dragX, dragY, commitFlyOut, snapBack, stopAnimations]);

  return {
    dragX,
    dragY,
    rotate,
    cardOpacity,
    forwardProgress,
    prevRevealProgress,
    leftBadgeOpacity,
    rightBadgeOpacity,
    upBadgeOpacity,
    triggerSwipe,
  };
}
