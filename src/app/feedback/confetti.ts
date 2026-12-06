/** Whether this browser can draw on a canvas. */
function canvasWorks(): boolean {
  try {
    return globalThis.document?.createElement('canvas').getContext('2d') != null
  } catch {
    return false
  }
}

/**
 * Confetti for the results (ADR 0022), from `canvas-confetti` (ISC license). Loaded the first time it's needed, so it
 * isn't part of the app's first download: most screens never celebrate.
 */
export async function shootConfetti(
  load: () => Promise<{ default: (options: object) => unknown }> = () => import('canvas-confetti'),
  canDraw: () => boolean = canvasWorks,
): Promise<void> {
  // The library draws on a canvas in later animation frames, where a failure can't be caught here: so it isn't
  // started at all where a canvas can't be drawn on (tests, some locked-down browsers).
  if (!canDraw()) return
  try {
    const { default: confetti } = await load()
    // Two bursts, from the bottom corners towards the middle. The app's own switch decides whether this runs, so the
    // library's reduced-motion check is off: a player who turned Animations on asked for it.
    const burst = { particleCount: 80, spread: 60, startVelocity: 50, ticks: 200, disableForReducedMotion: false }
    confetti({ ...burst, angle: 60, origin: { x: 0, y: 0.9 } })
    confetti({ ...burst, angle: 120, origin: { x: 1, y: 0.9 } })
  } catch {
    // No canvas (tests, very old browsers), or it failed to load: no confetti, nothing else lost.
  }
}
