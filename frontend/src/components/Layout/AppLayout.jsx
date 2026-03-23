import { NavLink, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import styles from './Layout.module.css'

const nav = [
  { to: '/app', label: 'Dashboard', icon: '▦', end: true },
  { to: '/app/debug', label: 'Circuit Debugger', icon: '🔍' },
  { to: '/app/components', label: 'Component Selector', icon: '🧩' },
  { to: '/app/spice', label: 'SPICE Generator', icon: '⚡' },
  { to: '/app/history', label: 'History', icon: '🕐' },
  { to: '/app/builder', label: 'Circuit Builder', icon: '🏗' },
]

export default function AppLayout({ children }) {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <span className={styles.brandIcon}>⚡</span>
          <span className={styles.brandText}>CircuitMind</span>
          <span className={styles.brandBadge}>AI</span>
        </div>

        <nav className={styles.nav}>
          {nav.map(({ to, label, icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `${styles.navItem} ${isActive ? styles.active : ''}`
              }
            >
              <span className={styles.navIcon}>{icon}</span>
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className={styles.userSection}>
          <div className={styles.userInfo}>
            <div className={styles.avatar}>
              {user?.name?.[0]?.toUpperCase() || 'U'}
            </div>
            <div>
              <div className={styles.userName}>{user?.name}</div>
              <div className={styles.userEmail}>{user?.email}</div>
            </div>
          </div>
          <button className={styles.logoutBtn} onClick={handleLogout}>
            Sign out
          </button>
        </div>
      </aside>

      <main className={styles.main}>
        {children}
      </main>
    </div>
  )
}
