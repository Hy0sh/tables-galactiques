import { useState } from 'react'
import { Planet, WORLDS } from './art'
import { MIX, TABLES, type Galaxy } from './game'
import { allStars, type Profile } from './save'

// shortcut: the grid holds ten tiles, add scrolling if more players are ever needed.
const MAX_PROFILES = 9
const AVATARS = TABLES.filter((t) => t !== MIX)

export function AvatarPicker({ avatar, onPick }: { avatar: number; onPick: (avatar: number) => void }) {
  return (
    <fieldset className="avatars">
      <legend>Choisis ta planète</legend>
      {AVATARS.map((t) => (
        <label key={t}>
          <input type="radio" name="avatar" checked={avatar === t} onChange={() => onPick(t)} aria-label={WORLDS[t].name} />
          <Planet table={t} awake={avatar === t} bare />
        </label>
      ))}
    </fieldset>
  )
}

type Props = {
  profiles: Profile[]
  onPick: (id: string) => void
  onCreate: (name: string, avatar: number, galaxy: Galaxy) => void
}

export function Profiles({ profiles, onPick, onCreate }: Props) {
  const [creating, setCreating] = useState(profiles.length === 0)
  const [name, setName] = useState('')
  const [avatar, setAvatar] = useState(AVATARS[0])
  const [galaxy, setGalaxy] = useState<Galaxy>('mult')
  const clean = name.trim()
  const taken = profiles.some((p) => p.name.toLowerCase() === clean.toLowerCase())

  if (creating)
    return (
      <form className="profiles" onSubmit={(e) => { e.preventDefault(); if (clean && !taken) onCreate(clean, avatar, galaxy) }}>
        <h1>Nouveau pilote</h1>
        <label className="pilot-name">
          Ton prénom ou ton surnom
          <input autoFocus required maxLength={12} autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <p className="warning" role="alert">{taken && 'Ce nom est déjà pris, choisis-en un autre.'}</p>
        <AvatarPicker avatar={avatar} onPick={setAvatar} />
        <div className="galaxies" role="group" aria-label="Avec quoi veux-tu commencer ?">
          <button type="button" aria-pressed={galaxy === 'mult'} onClick={() => setGalaxy('mult')}><b aria-hidden="true">×</b>Multiplications</button>
          <button type="button" aria-pressed={galaxy === 'add'} onClick={() => setGalaxy('add')}><b aria-hidden="true">+</b>Additions</button>
        </div>
        <div className="actions">
          <button className="go" disabled={!clean || taken}>Créer mon profil</button>
          {profiles.length > 0 && <button type="button" className="plain" onClick={() => setCreating(false)}>Annuler</button>}
        </div>
      </form>
    )

  return (
    <div className="profiles">
      <h1>Qui pilote ?</h1>
      <div className="pilots">
        {profiles.map((p, i) => (
          <button key={p.id} autoFocus={i === 0} onClick={() => onPick(p.id)}>
            <Planet table={p.avatar} awake bare />
            <b>{p.name}</b>
            <span>{allStars(p)} étoile{allStars(p) > 1 ? 's' : ''}</span>
          </button>
        ))}
        {profiles.length < MAX_PROFILES && (
          <button onClick={() => setCreating(true)}>
            <span className="plus" aria-hidden="true">+</span>
            <b>Nouveau pilote</b>
          </button>
        )}
      </div>
    </div>
  )
}
