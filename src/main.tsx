import { createRoot } from 'react-dom/client'
import '@fontsource/lilita-one'
import '@fontsource-variable/grandstander'
import './styles.css'
import { App } from './App'
import { loadProfiles } from './save'

const root = createRoot(document.getElementById('root')!)
loadProfiles().then(
  (profiles) => root.render(<App saved={profiles} />),
  (error) => root.render(<p className="fatal">Impossible de lire la sauvegarde : {String(error)}</p>),
)
