import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { loadFont } from './utils/FontUtil'
// bundled with the app, as in the globe app
import '@fontsource/b612-mono/400.css'
import '@fontsource/b612-mono/700.css'

// start loading the font right away, canvas text does not wait for it
loadFont();

createRoot(document.getElementById('root')!).render(
  <App />
)
