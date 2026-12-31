import { Planet, Star, WORLDS } from './art'
import { asText, MIX, reached, RULES, solve, starsFor, type Galaxy, type Result } from './game'

type Props = {
  galaxy: Galaxy
  table: number
  result: Result
  best: boolean
  wasAwake: boolean
  unlocked?: string
  onReplay: () => void
  onMap: () => void
}

export function Results({ galaxy, table, result, best, wasAwake, unlocked, onReplay, onMap }: Props) {
  const count = reached(result.solved, galaxy, table)
  const stars = starsFor(count, galaxy)
  const missing = (RULES[galaxy].goals[stars] ?? 0) - count
  const { name } = WORLDS[table]
  const title = wasAwake ? 'Course terminée !' : stars ? `${name} est ${table === MIX ? 'réveillé' : 'réveillée'} !` : `${name} dort encore`
  return (
    <div className="results">
      <div className="hero"><Planet table={table} awake={wasAwake || stars > 0} /></div>
      <section>
        <h1>{title}</h1>
        <div className="won" role="img" aria-label={`${stars} étoiles sur 3`}>
          {[1, 2, 3].map((n) => <Star key={n} on={stars >= n} />)}
        </div>
        <p className="points">{result.score} points{best && result.score > 0 && <mark>Nouveau record</mark>}</p>
        <p>
          {result.correct} bonne{result.correct > 1 ? 's' : ''} réponse{result.correct > 1 ? 's' : ''}.
          {missing > 0 && (stars || table === MIX
            ? ` Encore ${missing} pour l'étoile suivante.`
            : ` Encore ${missing} opération${missing > 1 ? 's' : ''} pour finir la table.`)}
        </p>
        {unlocked && <p className="unlock">Vaisseau débloqué : {unlocked}</p>}
        {result.missed.length > 0 && (
          <>
            <h2>À revoir</h2>
            <ul>{result.missed.slice(0, 5).map((m) => <li key={asText(m)}>{asText(m)} = {solve(m)}</li>)}</ul>
          </>
        )}
        <div className="actions">
          <button className="go" autoFocus onClick={onReplay}>Rejouer</button>
          <button className="plain" onClick={onMap}>Retour à la carte</button>
        </div>
      </section>
    </div>
  )
}
