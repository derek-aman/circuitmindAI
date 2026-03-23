import { useState } from 'react'
import toast from 'react-hot-toast'
import api from '../utils/api'
import styles from './ToolPage.module.css'

const COMPONENT_TYPES = [
  'MOSFET', 'BJT Transistor', 'Op-Amp', 'Voltage Regulator',
  'Capacitor', 'Inductor', 'Diode', 'Zener Diode', 'IGBT',
  'Microcontroller', 'Gate Driver', 'Op-Amp', 'Comparator',
]

export default function ComponentSelectorPage() {
  const [form, setForm] = useState({ component_type: '', requirements: '', application: '' })
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)

  const search = async () => {
    if (!form.component_type || !form.requirements.trim()) {
      toast.error('Fill in component type and requirements')
      return
    }
    setLoading(true)
    setResult(null)
    try {
      const res = await api.post('/components/search', form)
      setResult(res.data)
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Search failed. Try again.')
    } finally {
      setLoading(false)
    }
  }

  const rankColors = ['#fbbf24', '#8a8a90', '#cd7c4f']

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div className={styles.pageIcon}>🧩</div>
        <div>
          <h1 className={styles.pageTitle}>Component Selector</h1>
          <p className={styles.pageSub}>Describe what you need — get ranked real-world components</p>
        </div>
      </div>

      <div className={styles.inputCard}>
        <div className={styles.formRow}>
          <div className={styles.formGroup}>
            <label className={styles.label}>Component type</label>
            <select
              className={styles.select}
              value={form.component_type}
              onChange={(e) => setForm({ ...form, component_type: e.target.value })}
            >
              <option value="">Select type...</option>
              {COMPONENT_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div className={styles.formGroup} style={{ flex: 2 }}>
            <label className={styles.label}>Application (optional)</label>
            <input
              className={styles.input}
              placeholder="e.g. 12V buck converter, audio amplifier..."
              value={form.application}
              onChange={(e) => setForm({ ...form, application: e.target.value })}
            />
          </div>
        </div>

        <div className={styles.formGroup}>
          <label className={styles.label}>Requirements</label>
          <textarea
            className={styles.textarea}
            style={{ minHeight: 90 }}
            placeholder="e.g. Vds >= 40V, Id >= 10A, Rds(on) < 50mΩ, TO-220 package, switching frequency 100kHz"
            value={form.requirements}
            onChange={(e) => setForm({ ...form, requirements: e.target.value })}
          />
        </div>

        <div className={styles.inputFooter}>
          <span />
          <button className={styles.analyzeBtn} onClick={search} disabled={loading}>
            {loading ? (
              <span className={styles.loadingRow}>
                <span className={styles.spinner} />
                Searching...
              </span>
            ) : 'Find components →'}
          </button>
        </div>
      </div>

      {result && (
        <div className={styles.results}>
          <div className={styles.resultCard}>
            <div className={styles.cardHeader}>
              <span className={styles.cardDot} style={{ background: '#4f9cf9' }} />
              <span className={styles.cardLabel}>Query</span>
            </div>
            <p className={styles.summaryText}>{result.query_summary}</p>
          </div>

          <div className={styles.compGrid}>
            {result.recommendations?.map((rec, i) => (
              <div key={i} className={`${styles.compCard} ${i === 0 ? styles.compCardTop : ''}`}>
                <div className={styles.compRank} style={{ color: rankColors[i] }}>
                  #{rec.rank}
                </div>
                <div className={styles.compHeader}>
                  <span className={styles.partNumber}>{rec.part_number}</span>
                  <span className={styles.manufacturer}>{rec.manufacturer}</span>
                </div>
                <p className={styles.compDesc}>{rec.description}</p>

                <div className={styles.specGrid}>
                  {Object.entries(rec.key_specs || {}).map(([k, v]) => (
                    <div key={k} className={styles.specItem}>
                      <span className={styles.specKey}>{k}</span>
                      <span className={styles.specVal}>{v}</span>
                    </div>
                  ))}
                </div>

                <div className={styles.compWhy}>
                  <span className={styles.whyLabel}>Why →</span> {rec.why_recommended}
                </div>
                <div className={styles.compTradeoff}>
                  <span className={styles.tradeoffLabel}>Tradeoff →</span> {rec.tradeoffs}
                </div>

                <div className={styles.compFooter}>
                  <span className={styles.price}>{rec.approx_price_inr}</span>
                  <a
                    href={`https://www.digikey.in/en/products/filter?keywords=${encodeURIComponent(rec.buy_link_query)}`}
                    target="_blank"
                    rel="noreferrer"
                    className={styles.buyBtn}
                  >
                    Search Digi-Key →
                  </a>
                </div>
              </div>
            ))}
          </div>

          {result.selection_tip && (
            <div className={styles.verdictCard}>
              <span className={styles.verdictIcon}>💡</span>
              <span className={styles.verdictText}>{result.selection_tip}</span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
