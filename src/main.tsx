import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { viewAt } from './pages'
import './styles.css'

createRoot(document.getElementById('root')!).render(<StrictMode><App initialView={viewAt(window.location.pathname)} /></StrictMode>)
