import { ChoiceFreePlayView } from '../../../sdk/formats/team-turns/choice/FreePlayView'
import { ChoiceSettingsView } from '../../../sdk/formats/team-turns/choice/SettingsView'
import { isOpen, type FreePlay, type SettingsViewProps } from '../../../sdk/game/settings'
import { Section } from '../../../ui/section'
import { allKinds, type BlankConfig, type BlankKind } from '../config'

const kindNames: Record<BlankKind, { name: string; description: string }> = {
  choice: { name: 'Multiple choice', description: 'Pick the answer from a few. Only for questions that have options.' },
  flip: { name: 'Flip cards', description: 'Think of the answer, flip, and say honestly if you knew it.' },
  typed: { name: 'Write it', description: 'Type the answer. Accents count: a slip is called almost, and scores nothing.' },
}

/** The ways to ask, as checkboxes, in a fixed order. The last one ticked can't be unticked: no ways would ask nothing. */
export function KindsChoice({ kinds, onChange }: { kinds: readonly BlankKind[]; onChange: (kinds: BlankKind[]) => void }) {
  return (
    <Section title="Ways to answer" hint="Each question is asked one of these ways, mixed.">
      {allKinds.map((kind) => {
        const on = kinds.includes(kind)
        return (
          <label key={kind} className="flex items-start gap-3 rounded-xl bg-card p-4 text-card-foreground shadow-sm">
            <input
              type="checkbox"
              className="mt-1 size-5 shrink-0 accent-primary"
              checked={on}
              disabled={on && kinds.length === 1}
              onChange={() => onChange(allKinds.filter((k) => (k === kind ? !on : kinds.includes(k))))}
            />
            <span className="flex flex-col gap-1">
              <span className="font-semibold">{kindNames[kind].name}</span>
              <span className="text-sm text-muted-foreground">{kindNames[kind].description}</span>
            </span>
          </label>
        )
      })}
    </Section>
  )
}

/**
 * Fill In The Blank's settings on setup (ADR 0026): the ways to answer, then the choice turn's (mode, questions,
 * points, option order). On a variant's setup, only the open ones (ADR 0018).
 */
export function SettingsView({ settings, onChange, open }: SettingsViewProps<BlankConfig>) {
  return (
    <>
      {isOpen(open, 'kinds') && <KindsChoice kinds={settings.kinds} onChange={(kinds) => onChange({ kinds })} />}
      <ChoiceSettingsView settings={settings} onChange={onChange} open={open} />
    </>
  )
}

/** Free Play's settings (ADR 0019): the choice turn's length, and the ways to answer. */
export function FreePlayView({ settings, onChange }: SettingsViewProps<BlankConfig>) {
  return (
    <>
      <ChoiceFreePlayView settings={settings} onChange={onChange} />
      <KindsChoice kinds={settings.kinds} onChange={(kinds) => onChange({ kinds })} />
    </>
  )
}

/** What Fill In The Blank gives `defineGame` to offer Free Play: 10 questions, no clock, to start. */
export const blankFreePlay: FreePlay<BlankConfig> = { view: FreePlayView, settings: { mode: 'questions', questions: 10, timer: false } }
