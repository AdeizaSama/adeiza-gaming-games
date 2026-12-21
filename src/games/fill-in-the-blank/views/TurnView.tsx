import { fillGap, splitGap } from '../../../sdk/content/gap'
import { typedAnswers } from '../../../sdk/content/typed'
import type { TeamTurnsViewProps } from '../../../sdk/formats/team-turns/views'
import { Countdown } from '../../../sdk/interactions/Countdown'
import { FlipCard } from '../../../sdk/interactions/FlipCard'
import { MultipleChoice } from '../../../sdk/interactions/MultipleChoice'
import { TypedAnswer } from '../../../sdk/interactions/TypedAnswer'
import { Button } from '../../../ui/button'
import type { BlankConfig } from '../config'
import { moreAfter, type BlankEvent, type BlankTurn } from '../machine'
import type { BlankItem } from '../schema'

/** Which question this is, counting the one on screen: a flip card counts once marked, the others once answered. */
export function questionNumber(turn: BlankTurn): number {
  const counted = turn.revealed && turn.kind !== 'flip'
  return turn.results.length + (counted ? 0 : 1)
}

/** "Question 2 of 5" for a set number, "Question 2" against the clock. */
export function questionCount(turn: BlankTurn, config: BlankConfig): string {
  const number = questionNumber(turn)
  return config.mode === 'clock' ? `Question ${number}` : `Question ${Math.min(number, config.questions)} of ${config.questions}`
}

/**
 * A Fill In The Blank turn, for both its phases (ADR 0026): the team (or the one player), the count and the clock at
 * the top, then the question as it's asked this time: multiple choice, a flip card, or a box to write in. After a pick
 * or a typed answer, a button to the next question or the end of the turn; a flip card's Knew it and Not yet go on by
 * themselves.
 *
 * The clock is hidden once the turn's last question is answered, so time running out doesn't cut the result short
 * (as Trivia Night's, ADR 0015).
 */
export function TurnView({ context, send }: TeamTurnsViewProps<BlankItem, BlankTurn, BlankEvent, BlankConfig>) {
  const { turn, config, item } = context
  const number = questionNumber(turn)
  const last = turn.revealed && !moreAfter(turn.results.length + (turn.kind === 'flip' ? 1 : 0), config)
  const showNext = turn.revealed && turn.kind !== 'flip'
  return (
    // min-h-0: the question fills the play screen's height and no more (ADR 0013).
    <section className="flex min-h-0 flex-1 flex-col gap-4 p-4">
      <header className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xl font-semibold">{config.teams[context.current]}</p>
          <p className="text-sm text-muted-foreground">{questionCount(turn, config)}</p>
        </div>
        {context.turnEndsAt !== null && !last && <Countdown endsAt={context.turnEndsAt} onTimeUp={() => send({ type: 'time_up' })} />}
      </header>
      {item && (
        // A new key for each question, so each one fades in and a typed answer starts with an empty box.
        <div key={number} className="flex min-h-0 flex-1 flex-col gap-4 animate-fade-in motion-reduce:animate-none">
          {turn.kind === 'choice' && (
            <MultipleChoice
              label="Pick the answer"
              question={item.prompt}
              subtitle={item.subtitle}
              options={turn.options}
              answer={turn.options.indexOf(item.answer)}
              picked={turn.picked}
              onPick={(index) => send({ type: 'answer', index })}
            />
          )}
          {/* The back is the sentence with its gap filled, or the answer to a prompt with no gap. */}
          {turn.kind === 'flip' && (
            <FlipCard
              label={item.subtitle}
              front={item.prompt}
              back={splitGap(item.prompt) ? fillGap(item.prompt, item.answer) : item.answer}
              flipped={turn.revealed}
              onFlip={() => send({ type: 'flip' })}
              onKnew={() => send({ type: 'knew' })}
              onNotYet={() => send({ type: 'not_yet' })}
            />
          )}
          {turn.kind === 'typed' && (
            <TypedAnswer
              label="Write the answer"
              prompt={item.prompt}
              subtitle={item.subtitle}
              answers={typedAnswers(item)}
              given={turn.given}
              judgement={turn.judgement}
              onSubmit={(text) => send({ type: 'submit', text })}
              onPass={() => send({ type: 'pass' })}
            />
          )}
          {showNext && (
            <Button size="lg" onClick={() => send({ type: 'continue' })}>
              {last ? 'End turn' : 'Next question'}
            </Button>
          )}
        </div>
      )}
    </section>
  )
}
