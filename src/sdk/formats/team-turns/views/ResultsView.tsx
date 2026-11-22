import type { MachineEvent } from '../../../machine/types'
import { useFeedback } from '../../../feedback/feedback'
import { Leaderboard, rank } from '../../../interactions/Leaderboard'
import { useOnce } from '../../../interactions/useOnce'
import type { TeamTurnsConfig } from '../config'
import type { TeamTurnsViewProps } from './types'

/**
 * The format's default `results` view: who won, and the standings. In Free Play (ADR 0019), the player's score. It
 * celebrates as it appears (ADR 0022), so a refresh on the results celebrates again.
 */
export function ResultsView<Item, Turn, Event extends MachineEvent, Config extends TeamTurnsConfig>({
  context,
}: TeamTurnsViewProps<Item, Turn, Event, Config>) {
  const { play, celebrate } = useFeedback()
  // The end of the game (ADR 0022): a fanfare, and confetti for a winner, or for any score in Free Play.
  useOnce(() => {
    play('fanfare')
    if (!context.config.solo || context.scores[0] > 0) celebrate()
  })
  if (context.config.solo) {
    const score = context.scores[0]
    return (
      <section className="flex flex-col items-center gap-4 p-6 pt-12 text-center">
        <h2 className="text-3xl font-bold">Your score</h2>
        <p className="text-7xl font-bold text-primary tabular-nums">{score}</p>
        <p className="text-xl text-muted-foreground">{score === 1 ? 'point' : 'points'}</p>
      </section>
    )
  }
  const entries = context.config.teams.map((name, team) => ({ name, score: context.scores[team] }))
  const winners = rank(entries).filter((entry) => entry.place === 1)
  const headline = winners.length === 1 ? `${winners[0].name} won!` : "It's a tie!"

  return (
    <section className="flex flex-col items-center gap-8 p-6 pt-12">
      <h2 className="text-center text-5xl font-bold text-balance">{headline}</h2>
      <Leaderboard entries={entries} />
    </section>
  )
}
