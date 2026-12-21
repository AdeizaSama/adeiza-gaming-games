import { useState } from 'react'
import { Button } from '../../ui/button'
import { cn } from '../../ui/cn'
import { Input } from '../../ui/input'
import { splitGap } from '../content/gap'
import { judgeTyped, type TypedJudgement } from '../content/typed'
import { useFeedback } from '../feedback/feedback'

/**
 * A prompt with its gap (ADR 0026): the gap is a line while it's open, and the answer, highlighted, once filled. A
 * prompt without a gap is shown as it is.
 */
export function GapText({ prompt, fill }: { prompt: string; fill?: string }) {
  const parts = splitGap(prompt)
  if (!parts) return prompt
  return (
    <>
      {parts[0]}
      {fill === undefined ? (
        <span aria-label="blank" className="inline-block w-[4ch] border-current align-baseline [border-bottom-width:var(--line)]" />
      ) : (
        <span className="text-primary underline decoration-3 underline-offset-4">{fill}</span>
      )}
      {parts[1]}
    </>
  )
}

/** What the card says once answered: Right!, Almost (and what to check), Not quite, or just the answer after a pass. */
export function typedResultText(judgement: TypedJudgement, answer: string, passed: boolean): string {
  if (passed) return `It's ${answer}.`
  if (judgement.verdict === 'right') return 'Right!'
  if (judgement.verdict === 'almost') return `Almost: check the ${judgement.reason === 'accents' ? 'accents' : 'spelling'}. It's ${answer}.`
  return `Not quite: it's ${answer}.`
}

export interface TypedAnswerProps {
  /** What the prompt is, e.g. "Fill in the blank". */
  label?: string
  /** The prompt; a gap in it (three or more underscores) is drawn as a line, and filled once answered. */
  prompt: string
  /** A smaller line under the prompt: a hint, a translation. */
  subtitle?: string
  /** Every answer that counts as right, the one to show first (`typedAnswers`). */
  answers: readonly string[]
  /**
   * What was sent: the text typed, or `''` for Show answer. `null` while the question is open. The machine keeps it, so
   * a refresh shows the same result.
   */
  given: string | null
  /** The machine's verdict on `given`. Only read once `given` is set. */
  judgement: TypedJudgement | null
  /** Check: the text typed. Only while open, and only when there's text. */
  onSubmit: (text: string) => void
  /** Show answer: players don't know it. Counts as wrong. */
  onPass: () => void
}

/**
 * A prompt and a box to write the answer in (standard §6, ADR 0025). Check (or Enter) sends the text; Show answer
 * gives up. Then the box locks, and the card says Right!, Almost or Not quite, with the answer filled into the gap.
 *
 * It sits at the top of the space it's given, not spread over it: a phone's keyboard covers the bottom half, and the
 * box and its buttons must stay above it. The phone's autocorrect is off, so it can't fix a mistake or add one.
 *
 * It knows nothing about scoring. It judges the text itself only to play the right sound on the tap (ADR 0022); the
 * machine judges it again, with the same `judgeTyped`, and keeps the verdict.
 */
export function TypedAnswer({ label = 'Fill in the blank', prompt, subtitle, answers, given, judgement, onSubmit, onPass }: TypedAnswerProps) {
  const [text, setText] = useState('')
  const { play } = useFeedback()
  const answered = given !== null && judgement !== null
  const passed = given === ''
  const right = answered && judgement.verdict === 'right'

  const submit = () => {
    if (answered || text.trim() === '') return
    play(judgeTyped(text, answers).verdict === 'right' ? 'correct' : 'wrong')
    onSubmit(text)
  }

  return (
    <div className="flex flex-col gap-3">
      {/* data-feature: the theme's decorations go on this card (ADR 0011). */}
      <div data-feature className="flex flex-col items-center gap-2 rounded-xl bg-card p-4 text-center text-card-foreground shadow-sm">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{label}</p>
        <h2 className="font-heading text-2xl leading-snug font-bold text-balance break-words">
          <GapText prompt={prompt} fill={answered ? answers[0] : undefined} />
        </h2>
        {subtitle && <p className="text-balance break-words text-muted-foreground">{subtitle}</p>}
        <p className="min-h-6 font-semibold" aria-live="polite">
          {answered && typedResultText(judgement, answers[0], passed)}
        </p>
      </div>
      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
      >
        {!(answered && passed) && (
          <Input
            aria-label="Your answer"
            value={answered ? given : text}
            readOnly={answered}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="done"
            onChange={(event) => setText(event.target.value)}
            className={cn(
              answered && (right ? 'border-success motion-safe:animate-pop' : 'border-destructive motion-safe:animate-shake'),
            )}
          />
        )}
        {!answered && (
          <div className="grid grid-cols-2 gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                play('skip')
                onPass()
              }}
            >
              Show answer
            </Button>
            <Button type="submit" disabled={text.trim() === ''}>
              Check
            </Button>
          </div>
        )}
      </form>
    </div>
  )
}
