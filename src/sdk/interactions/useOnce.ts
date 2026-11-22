import { useEffect, useEffectEvent, useRef } from 'react'

/**
 * Runs `run` once, after the component first shows: a sound or a celebration as a screen appears (ADR 0022). The
 * ref keeps it to once even when React's development mode shows a component twice to check it.
 */
export function useOnce(run: () => void): void {
  const done = useRef(false)
  const once = useEffectEvent(run)
  useEffect(() => {
    if (done.current) return
    done.current = true
    once()
  }, [])
}
