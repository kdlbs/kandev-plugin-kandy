// isCoarsePointer / prefersReducedMotion — feature-detected at call time
// (never cached: DevTools device emulation and OS settings flip live).
// Guarded so the offline node harness (no matchMedia) stays on defaults.
export function isCoarsePointer() {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(pointer: coarse)").matches;
}

export function prefersReducedMotion() {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
