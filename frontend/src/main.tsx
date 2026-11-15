import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ZoneProvider } from './context/ZoneContext'
import App from './App'
import './styles/global.css'

const queryClient = new QueryClient()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <ZoneProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </ZoneProvider>
    </QueryClientProvider>
  </React.StrictMode>,
)