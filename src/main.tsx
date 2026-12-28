import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Analytics, type BeforeSendEvent } from '@vercel/analytics/react'
import App from './App'
import { viewAt } from './pages'
import './styles.css'

// Sign-in links land here with tokens in the URL, so only the bare page address is ever sent.
const barePage = (event: BeforeSendEvent): BeforeSendEvent => {
  const { origin, pathname } = new URL(event.url)
  return { ...event, url: origin + pathname }
}

createRoot(document.getElementById('root')!).render(<StrictMode><App initialView={viewAt(window.location.pathname)} /><Analytics beforeSend={barePage} /></StrictMode>)
