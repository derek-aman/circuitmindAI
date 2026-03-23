import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import styles from './Dashboard.module.css'

const modules = [
  {
    to: '/app/debug',
    icon: '🔍',
    title: 'Circuit Debugger',
    desc: 'Paste a netlist or describe your circuit. Get severity-tagged faults, root cause analysis, and specific fixes.',
    tag: 'Most used',
    tagColor: 'accent',
  },
  {
    to: '/app/components',
    icon: '🧩',
    title: 'Component Selector',
    desc: 'Enter your specs — voltage, current, package. Get ranked component recommendations with real part numbers.',
    tag: 'New',
    tagColor: 'success',
  },
  {
    to: '/app/spice',
    icon: '⚡',
    title: 'SPICE Generator',
    desc: 'Describe your circuit in plain English. Get simulation-ready LTspice / NgSpice netlists instantly.',
    tag: null,
    tagColor: null,
  },
]

export default function Dashboard() {
  const { user } = useAuthStore()
  const navigate = useNavigate()
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.greeting}>
          {greeting}, {user?.name?.split(' ')[0]} 👋
        </h1>
        <p className={styles.sub}>
          What are you working on today?
        </p>
      </div>

      <div className={styles.grid}>
        {modules.map((m) => (
          <button
            key={m.to}
            className={styles.card}
            onClick={() => navigate(m.to)}
          >
            <div className={styles.cardTop}>
              <span className={styles.cardIcon}>{m.icon}</span>
              {m.tag && (
                <span className={`${styles.tag} ${styles[m.tagColor]}`}>
                  {m.tag}
                </span>
              )}
            </div>
            <h2 className={styles.cardTitle}>{m.title}</h2>
            <p className={styles.cardDesc}>{m.desc}</p>
            <span className={styles.cardArrow}>→</span>
          </button>
        ))}
      </div>

      <div className={styles.tipBox}>
        <span className={styles.tipLabel}>💡 Pro tip</span>
        <span className={styles.tipText}>
          Use the Circuit Debugger first — its output feeds directly into the Component Selector and SPICE Generator for a complete workflow.
        </span>
      </div>
    </div>
  )
}
