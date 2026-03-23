import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import api from '../utils/api'
import styles from './HistoryPage.module.css'

const MODULE_CONFIG = {
  debugger:  { label: 'Debugger',  color: '#4f9cf9', icon: '🔍' },
  components:{ label: 'Components',color: '#f59e0b', icon: '🧩' },
  spice:     { label: 'SPICE',     color: '#4ade80', icon: '⚡' },
  builder:   { label: 'Builder',   color: '#a78bfa', icon: '🏗' },
  analyzer:  { label: 'Analyzer',  color: '#fb7185', icon: '🔬' },
}

const FILTERS = ['all', 'debugger', 'spice', 'builder', 'analyzer']

export default function HistoryPage() {
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [debug, spice] = await Promise.all([
          api.get('/debug/history'),
          api.get('/spice/history'),
        ])
        const combined = [
          ...debug.data.map(s => ({ ...s, module: 'debugger' })),
          ...spice.data.map(s => ({ ...s, module: 'spice' })),
        ].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        setSessions(combined)
      } catch (err) {
        toast.error('Could not load history')
      } finally {
        setLoading(false)
      }
    }
    fetchAll()
  }, [])

  const filtered = filter === 'all' ? sessions : sessions.filter(s => s.module === filter)

  const formatDate = (d) => {
    const date = new Date(d)
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) +
      ' · ' + date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
  }

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>History</h1>
          <p className={styles.sub}>Your past analysis sessions</p>
        </div>
        <div className={styles.filters}>
          {FILTERS.map(f => {
            const cfg = MODULE_CONFIG[f]
            return (
              <button
                key={f}
                className={`${styles.filterBtn} ${filter === f ? styles.filterActive : ''}`}
                style={filter === f && cfg ? { borderColor: cfg.color, color: cfg.color } : {}}
                onClick={() => setFilter(f)}
              >
                {f === 'all' ? 'All' : `${cfg?.icon} ${cfg?.label}`}
              </button>
            )
          })}
        </div>
      </div>

      {/* Stats row */}
      {!loading && sessions.length > 0 && (
        <div className={styles.statsRow}>
          {Object.entries(MODULE_CONFIG).map(([key, cfg]) => {
            const count = sessions.filter(s => s.module === key).length
            return (
              <div key={key} className={styles.statItem}>
                <span className={styles.statIcon} style={{ color: cfg.color }}>{cfg.icon}</span>
                <span className={styles.statCount}>{count}</span>
                <span className={styles.statLabel}>{cfg.label}</span>
              </div>
            )
          })}
        </div>
      )}

      {loading ? (
        <div className={styles.empty}>
          <span className={styles.loadingDots}>
            <span /><span /><span />
          </span>
          Loading sessions...
        </div>
      ) : filtered.length === 0 ? (
        <div className={styles.empty}>
          No {filter === 'all' ? '' : filter} sessions yet.
        </div>
      ) : (
        <div className={styles.list}>
          {filtered.map((s) => {
            const cfg = MODULE_CONFIG[s.module] || MODULE_CONFIG.debugger
            return (
              <div key={s.id} className={styles.item}>
                <div
                  className={styles.itemIconWrap}
                  style={{ background: `${cfg.color}15`, border: `1px solid ${cfg.color}30` }}
                >
                  <span className={styles.itemIcon}>{cfg.icon}</span>
                </div>
                <div className={styles.itemBody}>
                  <div className={styles.itemDesc}>{s.circuit_description}</div>
                  <div className={styles.itemMeta}>{s.verdict || s.title || ''}</div>
                </div>
                <div className={styles.itemRight}>
                  <span
                    className={styles.moduleBadge}
                    style={{ color: cfg.color, background: `${cfg.color}15`, border: `1px solid ${cfg.color}25` }}
                  >
                    {cfg.label}
                  </span>
                  <span className={styles.itemDate}>{formatDate(s.created_at)}</span>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}