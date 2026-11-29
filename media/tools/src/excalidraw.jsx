// Abre um arquivo .excalidraw do repositório no próprio componente do Excalidraw (0.18).
import { createRoot } from 'react-dom/client'
import { Excalidraw } from '@excalidraw/excalidraw'
import '@excalidraw/excalidraw/index.css'

const params = new URLSearchParams(location.search)
const file = params.get('file') ?? 'docs/CRONELLA_ARQUITETURA_V2.excalidraw'
const data = await (await fetch('/@fs' + params.get('root') + '/' + file)).json()

function App() {
  return (
    <Excalidraw
      initialData={{ elements: data.elements, appState: { viewBackgroundColor: '#ffffff' }, files: data.files, scrollToContent: true }}
      viewModeEnabled
      zenModeEnabled
      excalidrawAPI={(api) => { window.excalidraw = api }}
      langCode="pt-BR"
    />
  )
}
createRoot(document.getElementById('root')).render(<App />)
