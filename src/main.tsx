import '@fontsource/atkinson-hyperlegible/400.css'
import '@fontsource/atkinson-hyperlegible/700.css'
import '@fontsource/vt323/400.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router'
import { AppProvider } from './AppContext'
import './index.css'
import { AdminLogin } from './pages/AdminLogin'
import { Detail } from './pages/Detail'
import { NotFound } from './pages/NotFound'
import { Sea } from './pages/Sea'
import { Submit } from './pages/Submit'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AppProvider>
        <Routes>
          <Route path="/" element={<Sea />}>
            <Route path="new" element={<Submit />} />
            <Route path="c/:id" element={<Detail />} />
            <Route path="admin" element={<AdminLogin />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </AppProvider>
    </BrowserRouter>
  </StrictMode>,
)
