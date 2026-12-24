import { MotionConfig } from 'motion/react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router'
import { AppProvider } from './AppContext'
import { Layout } from './components/Layout'
import './index.css'
import { AdminLogin } from './pages/AdminLogin'
import { Board } from './pages/Board'
import { Detail } from './pages/Detail'
import { NotFound } from './pages/NotFound'
import { Submit } from './pages/Submit'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <AppProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Board />} />
              <Route path="new" element={<Submit />} />
              <Route path="c/:id" element={<Detail />} />
              <Route path="admin" element={<AdminLogin />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </AppProvider>
      </BrowserRouter>
    </MotionConfig>
  </StrictMode>,
)
