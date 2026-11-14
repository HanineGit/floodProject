import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ZoneProvider } from './context/ZoneContext'
import App from './App'
import './styles/global.css'
import './index.css'  

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 60_000, retry: 1 } },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ZoneProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </ZoneProvider>
    </QueryClientProvider>
  </StrictMode>,
)