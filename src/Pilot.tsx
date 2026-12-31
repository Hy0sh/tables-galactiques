import { useEffect } from 'react'
import { Drawing, Rows } from './Drawing'
import { METHODS, waysFor, type Galaxy, type Method } from './game'
import { AvatarPicker } from './Profiles'
import type { Profile } from './save'

const GROUPS = [
  { galaxy: 'mult', title: 'Aide pour les multiplications', sample: { a: 7, b: 6, galaxy: 'mult' } },
  { galaxy: 'add', title: 'Aide pour les additions', sample: { a: 8, b: 9, galaxy: 'add' } },
] as const

type Props = { player: Profile; onChange: (player: Profile) => void; onBack: () => void }

export function Pilot({ player, onChange, onBack }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onBack() }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [onBack])

  const choose = (galaxy: Galaxy, id: Method | '') => onChange({ ...player, help: { ...player.help, [galaxy]: id } })

  return (
    <div className="profiles pilot">
      <h1>Profil de {player.name}</h1>
      <AvatarPicker avatar={player.avatar} onPick={(avatar) => onChange({ ...player, avatar })} />
      <div className="helps">
        {GROUPS.map(({ galaxy, title, sample }) => (
          <fieldset key={galaxy}>
            <legend>{title}</legend>
            {[{ id: '' as const, name: 'La plus simple' }, ...METHODS[galaxy]].map(({ id, name }) => {
              const way = waysFor(sample).find((w) => w.id === id)
              return (
                <label key={id}>
                  <input type="radio" name={galaxy} checked={player.help[galaxy] === id} onChange={() => choose(galaxy, id)} />
                  <span><b>{name}</b><br />{way ? way.text : 'Le jeu choisit selon l\'opération'}</span>
                  <span className="drawing">
                    {galaxy === 'mult' && (id === 'split' || id === 'double')
                      ? <Rows {...sample} cut={id === 'split' ? 5 : 3} />
                      : way && <Drawing way={way} question={sample} />}
                  </span>
                </label>
              )
            })}
          </fieldset>
        ))}
      </div>
      <label className="show-table">
        <input type="checkbox" checked={player.showTable} onChange={(e) => onChange({ ...player, showTable: e.target.checked })} />
        Afficher la table pendant la course, jusqu'à la première étoile
      </label>
      <div className="actions"><button className="go" onClick={onBack}>Retour à la carte</button></div>
    </div>
  )
}
