import { useState } from 'react'
import toast from 'react-hot-toast'
import api from '../utils/api'
import styles from './ToolPage.module.css'

const EXAMPLES = [
  {
    label: '555 timer not oscillating',
    text: 'I have a 555 timer in astable mode with R1=1kΩ, R2=10kΩ, C=10µF connected to 9V. Pin 4 (reset) is floating. The LED on pin 3 via 330Ω resistor is not blinking at all.',
  },
  {
    label: 'MOSFET not switching',
    text: 'IRF540N MOSFET gate driven directly from a 3.3V MCU GPIO with a 10kΩ gate resistor. The MOSFET is not fully switching — drain shows ~4V instead of near 0V when on.',
  },
  {
    label: 'Op-amp comparator',
    text: 'LM741 op-amp as comparator, single supply 5V. Non-inverting input at 2.5V (resistor divider). Inverting input is a 0-5V sensor. Output not swinging to 5V.',
  },
  {
    label: 'Buck converter unstable',
    text: 'Buck converter: MOSFET switch, 47µH inductor, 100µF cap, diode, feedback via resistor divider to comparator. Input 12V, target 5V. Output oscillating around 3.8V.',
  },
]

const SEVERITY_CONFIG = {
  critical: { label: 'Critical', color: '#f87171', bg: 'rgba(248,113,113,0.1)', dot: '#f87171' },
  warning:  { label: 'Warning',  color: '#fbbf24', bg: 'rgba(251,191,36,0.1)',  dot: '#fbbf24' },
  info:     { label: 'Info',     color: '#4f9cf9', bg: 'rgba(79,156,249,0.12)', dot: '#4f9cf9' },
}

export default function DebuggerPage() {
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)

  const analyze = async () => {
    if (!input.trim() || input.trim().length < 20) {
      toast.error('Please describe your circuit in more detail')
      return
    }
    setLoading(true)
    setResult(null)
    try {
      const res = await api.post('/debug/analyze', { circuit_description: input })
      setResult(res.data)
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Analysis failed. Try again.')
    } finally {
      setLoading(false)
    }
  }

  const copySpice = () => {
    navigator.clipboard.writeText(result.spice_snippet)
    toast.success('SPICE copied!')
  }

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div className={styles.pageIcon}>🔍</div>
        <div>
          <h1 className={styles.pageTitle}>Circuit Debugger</h1>
          <p className={styles.pageSub}>Describe your circuit — get faults, root causes, and fixes</p>
        </div>
      </div>

      <div className={styles.examples}>
        {EXAMPLES.map((ex) => (
          <button key={ex.label} className={styles.exBtn} onClick={() => setInput(ex.text)}>
            {ex.label}
          </button>
        ))}
      </div>

      <div className={styles.inputCard}>
        <textarea
          className={styles.textarea}
          placeholder={`Describe your circuit in detail...\n\nInclude:\n• Component values (R, C, L, voltages)\n• What you expect vs what's happening\n• IC part numbers if any`}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={2000}
        />
        <div className={styles.inputFooter}>
          <span className={styles.charCount}>{input.length} / 2000</span>
          <button className={styles.analyzeBtn} onClick={analyze} disabled={loading}>
            {loading ? (
              <span className={styles.loadingRow}>
                <span className={styles.spinner} />
                Analyzing...
              </span>
            ) : 'Analyze circuit →'}
          </button>
        </div>
      </div>

      {result && (
        <div className={styles.results}>
          {/* Summary */}
          <div className={styles.resultCard}>
            <div className={styles.cardHeader}>
              <span className={styles.cardDot} style={{ background: '#4f9cf9' }} />
              <span className={styles.cardLabel}>Summary</span>
              <span className={styles.confidence} data-level={result.confidence}>
                {result.confidence} confidence
              </span>
            </div>
            <p className={styles.summaryText}>{result.summary}</p>
          </div>

          {/* Faults */}
          <div className={styles.resultCard}>
            <div className={styles.cardHeader}>
              <span className={styles.cardDot} style={{ background: '#f87171' }} />
              <span className={styles.cardLabel}>Faults detected</span>
              <span className={styles.faultCount}>{result.faults?.length} issue{result.faults?.length !== 1 ? 's' : ''}</span>
            </div>
            <div className={styles.faultList}>
              {result.faults?.map((fault, i) => {
                const cfg = SEVERITY_CONFIG[fault.severity] || SEVERITY_CONFIG.info
                return (
                  <div key={i} className={styles.faultItem}>
                    <span
                      className={styles.severityBadge}
                      style={{ color: cfg.color, background: cfg.bg }}
                    >
                      {cfg.label}
                    </span>
                    <div className={styles.faultTitle}>{fault.title}</div>
                    <div className={styles.faultDesc}>{fault.description}</div>
                    <div className={styles.faultFix}>
                      <span className={styles.fixLabel}>Fix →</span> {fault.fix}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* SPICE */}
          <div className={styles.resultCard}>
            <div className={styles.cardHeader}>
              <span className={styles.cardDot} style={{ background: '#4ade80' }} />
              <span className={styles.cardLabel}>SPICE snippet</span>
              <button className={styles.copyBtn} onClick={copySpice}>Copy</button>
            </div>
            <pre className={styles.spiceBlock}>{result.spice_snippet}</pre>
          </div>

          {/* Verdict */}
          <div className={styles.verdictCard}>
            <span className={styles.verdictIcon}>✓</span>
            <span className={styles.verdictText}>{result.verdict}</span>
          </div>
        </div>
      )}
    </div>
  )
}
