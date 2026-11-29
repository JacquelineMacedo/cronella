// Editor Monaco (o mesmo componente do VS Code) carregando um arquivo real do repositório.
// O script de gravação usa window.typeText(...) para reencenar a escrita de um trecho real.
import * as monaco from 'monaco-editor'
import editorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker'
import tsWorker from 'monaco-editor/esm/vs/language/typescript/ts.worker?worker'

self.MonacoEnvironment = { getWorker: (_, label) => (label === 'typescript' || label === 'javascript' ? new tsWorker() : new editorWorker()) }

const params = new URLSearchParams(location.search)
const file = params.get('file')            // caminho relativo à raiz do repo
const fontSize = Number(params.get('font') ?? 15)
const lang = file.endsWith('.java') ? 'java' : file.endsWith('.tsx') || file.endsWith('.ts') ? 'typescript' : 'plaintext'

document.getElementById('tab').textContent = file.split('/').pop()
document.getElementById('crumbs').textContent = file.split('/').join('  ›  ')
document.getElementById('lang').textContent = lang === 'java' ? 'Java' : lang === 'typescript' ? 'TypeScript React' : ''

monaco.languages.typescript.typescriptDefaults.setDiagnosticsOptions({ noSemanticValidation: true, noSyntaxValidation: true })
monaco.languages.typescript.typescriptDefaults.setCompilerOptions({ jsx: monaco.languages.typescript.JsxEmit.React })

// ?raw: o Vite entrega o texto original do arquivo (sem transpilar .tsx)
const source = (await import(/* @vite-ignore */ '/@fs' + params.get('root') + '/' + file + '?raw')).default
window.fullSource = source

const editor = monaco.editor.create(document.getElementById('editor'), {
  value: '', language: lang, theme: 'vs-dark', fontSize, lineHeight: Math.round(fontSize * 1.5),
  fontFamily: 'Menlo, "DejaVu Sans Mono", monospace', minimap: { enabled: false }, wordWrap: 'on', wrappingIndent: 'none',
  autoClosingBrackets: 'never', autoClosingQuotes: 'never', autoIndent: 'none', formatOnType: false,
  quickSuggestions: false, suggestOnTriggerCharacters: false, parameterHints: { enabled: false },
  scrollBeyondLastLine: false, renderLineHighlight: 'line', cursorBlinking: 'solid', cursorWidth: 3,
  padding: { top: 12 }, lineNumbersMinChars: 3, glyphMargin: false, folding: false, automaticLayout: true,
})
window.editor = editor

/** Mostra o arquivo até o marcador, deixando o cursor pronto para digitar o trecho seguinte. */
window.prepare = (startMarker, endMarker) => {
  const start = source.indexOf(startMarker)
  const end = endMarker ? source.indexOf(endMarker, start) + endMarker.length : source.length
  if (start < 0 || end < start) throw new Error('marcador não encontrado')
  const before = source.slice(0, start), segment = source.slice(start, end), after = source.slice(end)
  editor.setValue(before + after)
  const pos = editor.getModel().getPositionAt(before.length)
  editor.setPosition(pos); editor.revealPositionInCenter(pos); editor.focus()
  return segment
}

window.typeChunk = (text) => {
  editor.trigger('keyboard', 'type', { text })
  editor.revealPositionInCenterIfOutsideViewport(editor.getPosition())
}
window.ready = true
