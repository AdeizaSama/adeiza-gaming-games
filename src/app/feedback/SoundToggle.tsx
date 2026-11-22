import { Volume2, VolumeOff } from 'lucide-react'
import { Button } from '../../ui/button'
import { cn } from '../../ui/cn'
import { sound } from '../settings/deviceSetting'

/**
 * The Sound button (ADR 0022), on every page: sounds and short buzzes on or off. A toggle button (`aria-pressed`), so
 * a screen reader says whether sound is on; the icon shows it too.
 */
export function SoundToggle({ className }: { className?: string }) {
  const on = sound.use()
  const Icon = on ? Volume2 : VolumeOff
  return (
    <Button size="icon" variant="ghost" aria-label="Sound" aria-pressed={on} className={cn('shrink-0', className)} onClick={() => sound.set(!on)}>
      <Icon aria-hidden />
    </Button>
  )
}
