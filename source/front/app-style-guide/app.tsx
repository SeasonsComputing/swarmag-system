/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Style guide application                                                      ║
║ swarmAg style guide application entrypoint.                                  ║
╚══════════════════════════════════════════════════════════════════════════════╝
*/

import './style-guide-config.ts'

import { onSettled } from '@solid-js'
import { render } from '@solidjs/web'
import { StyleGuide } from './style-guide.tsx'

const App = () => {
  onSettled(() => {
    document.body.style.opacity = '1'
  })
  return <StyleGuide />
}

render(() => <App />, document.getElementById('root')!)
