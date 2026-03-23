import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../utils/api'
import styles from './HistoryPage.module.css'

const MODULE_CONFIG = {
  debugger:   { label: 'Debugger',   color: '#f87171', icon: '🔍' },
  components: { label: 'Components', color: '#fbbf24', icon: '🧩' },
  spice:      { label: 'SPICE',      color: '#4ade80', icon: '⚡' },
}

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
          {['all', 'debugger', 'spice'].map(f => (
            <button
              key={f}
              className={`${styles.filterBtn} ${filter === f ? styles.filterActive : ''}`}
              onClick={() => setFilter(f)}
            >
              {f === 'all' ? 'All' : MODULE_CONFIG[f]?.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className={styles.empty}>Loading...</div>
      ) : filtered.length === 0 ? (
        <div className={styles.empty}>No sessions yet. Start analyzing circuits!</div>
      ) : (
        <div className={styles.list}>
          {filtered.map((s) => {
            const cfg = MODULE_CONFIG[s.module] || MODULE_CONFIG.debugger
            return (
              <div key={s.id} className={styles.item}>
                <div className={styles.itemIcon} style={{ color: cfg.color }}>
                  {cfg.icon}
                </div>
                <div className={styles.itemBody}>
                  <div className={styles.itemDesc}>{s.circuit_description}</div>
                  <div className={styles.itemMeta}>
                    {s.verdict || s.title || ''}
                  </div>
                </div>
                <div className={styles.itemRight}>
                  <span className={styles.moduleBadge} style={{ color: cfg.color }}>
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
