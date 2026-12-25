import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import MobileNav from './components/MobileNav'
import SplashScreen from './components/SplashScreen'
import { DocumentsProvider } from './context/DocumentsContext'
import Library from './pages/Library'
import Quiz from './pages/Quiz'
import Assistant from './pages/Assistant'
import Analysis from './pages/Analysis'
import Settings from './pages/Settings'

export default function App() {
  return (
    <HashRouter>
      <DocumentsProvider>
        <SplashScreen />
        <div className="app-shell">
          <Sidebar />
          <div className="app-main">
            <Routes>
              <Route path="/" element={<Navigate to="/bibliotheque" replace />} />
              <Route path="/quiz" element={<Quiz />} />
              <Route path="/bibliotheque" element={<Library />} />
              <Route path="/assistant" element={<Assistant />} />
              <Route path="/analyse" element={<Analysis />} />
              <Route path="/parametres" element={<Settings />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <MobileNav />
          </div>
        </div>
      </DocumentsProvider>
    </HashRouter>
  )
}
