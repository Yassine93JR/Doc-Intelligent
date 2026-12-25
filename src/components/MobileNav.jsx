import { NavLink } from 'react-router-dom'
import { links } from './navLinks'

export default function MobileNav() {
  return (
    <nav className="mobile-nav" aria-label="Navigation mobile">
      {links.map(({ to, label, shortLabel, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
          aria-label={label}
        >
          <Icon size={16} />
          {shortLabel}
        </NavLink>
      ))}
    </nav>
  )
}
