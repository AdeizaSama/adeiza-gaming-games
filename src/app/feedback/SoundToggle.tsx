import { Volume, Volume1, Volume2, VolumeOff, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { useFeedback } from '../../sdk/feedback/feedback'
import { Button } from '../../ui/button'
import { cn } from '../../ui/cn'
import { Dialog } from '../../ui/dialog'
import { sound, volume, type VolumeLevel } from '../settings/deviceSetting'

/** The four choices: off, or on at a volume. */
type SoundChoice = 'off' | VolumeLevel

const choices: { value: SoundChoice; label: string; icon: LucideIcon }[] = [
  { value: 'off', label: 'Off', icon: VolumeOff },
  { value: 'low', label: 'Low', icon: Volume },
  { value: 'medium', label: 'Medium', icon: Volume1 },
  { value: 'high', label: 'High', icon: Volume2 },
]

/**
 * The Sound button (ADR 0022), on every page. Its icon shows the volume; a tap opens a small picker: Off, Low,
 * Medium or High. Off is the Sound switch (sounds and buzzes); the others turn it on at that volume, and play a
 * chime at it, so players hear what they picked.
 */
export function SoundToggle({ className }: { className?: string }) {
  const [open, setOpen] = useState(false)
  // Both read on every render (React needs the same hooks each time), then combined.
  const on = sound.use()
  const level = volume.use()
  const current: SoundChoice = on ? level : 'off'
  const { play } = useFeedback()
  const Icon = choices.find((choice) => choice.value === current)!.icon

  const pick = (choice: SoundChoice) => {
    if (choice === 'off') return sound.set(false)
    volume.set(choice)
    sound.set(true)
    play('correct')
  }

  return (
    <>
      <Button size="icon" variant="ghost" aria-label="Sound" aria-haspopup="dialog" className={cn('shrink-0', className)} onClick={() => setOpen(true)}>
        <Icon aria-hidden />
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Sound" description="Sounds and short buzzes on this phone.">
        <div role="radiogroup" aria-label="Volume" className="flex flex-col gap-1">
          {choices.map(({ value, label, icon: ChoiceIcon }) => (
            <label key={value} className="flex min-h-11 items-center gap-3 rounded-xl px-2">
              <input type="radio" name="sound" className="size-5 shrink-0 accent-primary" checked={current === value} onChange={() => pick(value)} />
              <ChoiceIcon aria-hidden className="size-5 text-muted-foreground" />
              <span className="font-semibold">{label}</span>
            </label>
          ))}
        </div>
        <Button onClick={() => setOpen(false)}>Done</Button>
      </Dialog>
    </>
  )
}
