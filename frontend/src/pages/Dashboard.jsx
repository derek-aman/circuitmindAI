import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import styles from './Dashboard.module.css'

const modules = [
  {
    to: '/app/debug',
    icon: '🔍',
    title: 'Circuit Debugger',
    desc: 'Describe your circuit — get severity-tagged faults, root cause analysis, and specific component fixes.',
    tag: 'Core',
    color: 'blue',
    stat: 'Fault detection',
  },
  {
    to: '/app/components',
    icon: '🧩',
    title: 'Component Selector',
    desc: 'Enter specs — voltage, current, package. Get 3 ranked components with real part numbers and Digi-Key links.',
    tag: null,
    color: 'amber',
    stat: 'Real part numbers',
  },
  {
    to: '/app/spice',
    icon: '⚡',
    title: 'SPICE Generator',
    desc: 'Plain English → simulation-ready LTspice netlist. Download .cir file directly.',
    tag: null,
    color: 'green',
    stat: 'LTspice ready',
  },
  {
    to: '/app/builder',
    icon: '🏗',
    title: 'Circuit Builder',
    desc: 'Prompt → schematic diagram + waveform simulation. Four tabs: Diagram, Sim, SPICE, Theory.',
    tag: 'New',
    color: 'purple',
    stat: 'AI-generated diagrams',
  },
  {
    to: '/app/analyzer',
    icon: '🔬',
    title: 'Schematic Analyzer',
    desc: 'Upload any circuit image — AI identifies components, flags issues, scores your design.',
    tag: 'New',
    color: 'coral',
    stat: 'Vision AI powered',
  },
]

const COLORS = {
  blue:   { accent: '#4f9cf9', dim: 'rgba(79,156,249,0.08)',  border: 'rgba(79,156,249,0.2)'  },
  amber:  { accent: '#f59e0b', dim: 'rgba(245,158,11,0.08)',  border: 'rgba(245,158,11,0.2)'  },
  green:  { accent: '#4ade80', dim: 'rgba(74,222,128,0.08)',  border: 'rgba(74,222,128,0.2)'  },
  purple: { accent: '#a78bfa', dim: 'rgba(167,139,250,0.08)', border: 'rgba(167,139,250,0.2)' },
  coral:  { accent: '#fb7185', dim: 'rgba(251,113,133,0.08)', border: 'rgba(251,113,133,0.2)' },
}

export default function Dashboard() {
  const { user } = useAuthStore()
  const navigate = useNavigate()
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <div className={styles.greetingRow}>
            <span className={styles.greetingText}>{greeting},</span>
            <span className={styles.userName}>{user?.name?.split(' ')[0]}</span>
          </div>
          <p className={styles.sub}>CircuitMind AI — 5 tools, one workflow</p>
        </div>
        <div className={styles.statusPill}>
          <span className={styles.statusDot} />
          All systems online
        </div>
      </div>

      <div className={styles.grid}>
        {modules.map((m, i) => {
          const c = COLORS[m.color]
          return (
            <button
              key={m.to}
              className={styles.card}
              onClick={() => navigate(m.to)}
              style={{ '--card-accent': c.accent, '--card-dim': c.dim, '--card-border': c.border, animationDelay: `${i * 0.07}s` }}
            >
              <div className={styles.cardTop}>
                <div className={styles.iconWrap} style={{ background: c.dim, border: `1px solid ${c.border}` }}>
                  <span className={styles.cardIcon}>{m.icon}</span>
                </div>
                {m.tag && (
                  <span className={styles.tag} style={{ color: c.accent, background: c.dim, border: `1px solid ${c.border}` }}>
                    {m.tag}
                  </span>
                )}
              </div>
              <h2 className={styles.cardTitle}>{m.title}</h2>
              <p className={styles.cardDesc}>{m.desc}</p>
              <div className={styles.cardFooter}>
                <span className={styles.statText} style={{ color: c.accent }}>{m.stat}</span>
                <span className={styles.arrow} style={{ color: c.accent }}>→</span>
              </div>
              <div className={styles.hoverLine} style={{ background: c.accent }} />
            </button>
          )
        })}
      </div>

      <div className={styles.workflow}>
        <div className={styles.workflowLabel}>Recommended workflow</div>
        <div className={styles.workflowSteps}>
          {[
            { icon: '🔬', label: 'Analyze' },
            { icon: '🔍', label: 'Debug' },
            { icon: '🧩', label: 'Components' },
            { icon: '🏗', label: 'Build' },
            { icon: '⚡', label: 'SPICE' },
          ].map((s, i) => (
            <div key={i} className={styles.workflowItem}>
              <div className={styles.workflowStep}>
                <span className={styles.workflowIcon}>{s.icon}</span>
                <span className={styles.workflowStepLabel}>{s.label}</span>
              </div>
              {i < 4 && <span className={styles.workflowArrow}>→</span>}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}