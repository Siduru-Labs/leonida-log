import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import App from './App'
import type { View } from './pages'

export { PAGES, SITE } from './pages'
export const render = (view: View) => renderToString(<StrictMode><App initialView={view} /></StrictMode>)
