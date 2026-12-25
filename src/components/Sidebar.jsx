import { NavLink } from 'react-router-dom'
import { links } from './navLinks'
import logoMark from '../assets/logo-mark.png'

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark">
          <img src={logoMark} alt="" />
        </div>
        <div className="brand-copy">
          <strong>DOC INTELLIGENCE</strong>
          <span>Analyse locale</span>
        </div>
      </div>

      <nav className="nav-list" aria-label="Navigation principale">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <strong>Confidentialité</strong>
        Les documents restent dans ce navigateur. Aucun envoi vers un service externe.
      </div>
    </aside>
  )
}
