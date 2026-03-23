import { useState } from 'react'
import toast from 'react-hot-toast'
import api from '../utils/api'
import styles from './ToolPage.module.css'

const EXAMPLES = [
  { label: '555 astable oscillator', text: '555 timer in astable mode, R1=1kΩ, R2=10kΩ, C=10µF, VCC=9V. Generate transient analysis to see oscillation.' },
  { label: 'RC low-pass filter', text: 'RC low-pass filter with R=10kΩ and C=100nF for audio signals. AC analysis from 1Hz to 100kHz.' },
  { label: 'Buck converter', text: 'Basic buck converter: 12V input, 5V output, 1A load. MOSFET switch, 47µH inductor, 100µF output cap, Schottky diode. Switching at 100kHz.' },
  { label: 'Non-inverting op-amp', text: 'Non-inverting amplifier using LM741, gain of 10, single supply 12V, input signal 100mV 1kHz sine.' },
]

const SIMULATORS = ['LTspice', 'NgSpice', 'PSPICE']
const ANALYSES = ['Transient (.tran)', 'AC Sweep (.ac)', 'DC Sweep (.dc)', 'Operating Point (.op)']

export default function SpiceGenPage() {
  const [form, setForm] = useState({
    circuit_description: '',
    simulator: 'LTspice',
    include_analysis: 'transient',
  })
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)

  const generate = async () => {
    if (!form.circuit_description.trim() || form.circuit_description.trim().length < 20) {
      toast.error('Please describe your circuit in more detail')
      return
    }
    setLoading(true)
    setResult(null)
    try {
      const res = await api.post('/spice/generate', form)
      setResult(res.data)
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Generation failed. Try again.')
    } finally {
      setLoading(false)
    }
  }

  const copyNetlist = () => {
    if (result?.netlist) {
      navigator.clipboard.writeText(result.netlist)
      toast.success('Netlist copied!')
    }
  }

  const downloadNetlist = () => {
    if (!result?.netlist) return
    const blob = new Blob([result.netlist], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${result.title?.toLowerCase().replace(/\s+/g, '_') || 'circuit'}.cir`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Downloaded!')
  }

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div className={styles.pageIcon}>⚡</div>
        <div>
          <h1 className={styles.pageTitle}>SPICE Generator</h1>
          <p className={styles.pageSub}>Describe your circuit — get simulation-ready netlists</p>
        </div>
      </div>

      <div className={styles.examples}>
        {EXAMPLES.map((ex) => (
          <button
            key={ex.label}
            className={styles.exBtn}
            onClick={() => setForm({ ...form, circuit_description: ex.text })}
          >
            {ex.label}
          </button>
        ))}
      </div>

      <div className={styles.inputCard}>
        <div className={styles.formRow}>
          <div className={styles.formGroup}>
            <label className={styles.label}>Simulator</label>
            <select
              className={styles.select}
              value={form.simulator}
              onChange={(e) => setForm({ ...form, simulator: e.target.value })}
            >
              {SIMULATORS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className={styles.formGroup} style={{ flex: 2 }}>
            <label className={styles.label}>Analysis type</label>
            <select
              className={styles.select}
              value={form.include_analysis}
              onChange={(e) => setForm({ ...form, include_analysis: e.target.value })}
            >
              {ANALYSES.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
        </div>

        <div style={{ padding: '0 16px' }}>
          <div className={styles.formGroup}>
            <label className={styles.label}>Circuit description</label>
            <textarea
              className={styles.textarea}
              style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '10px 12px', minHeight: 110 }}
              placeholder="Describe your circuit with component values, topology, and what you want to simulate..."
              value={form.circuit_description}
              onChange={(e) => setForm({ ...form, circuit_description: e.target.value })}
              maxLength={2000}
            />
          </div>
        </div>

        <div className={styles.inputFooter}>
          <span className={styles.charCount}>{form.circuit_description.length} / 2000</span>
          <button className={styles.analyzeBtn} onClick={generate} disabled={loading}>
            {loading ? (
              <span className={styles.loadingRow}>
                <span className={styles.spinner} />
                Generating...
              </span>
            ) : 'Generate SPICE →'}
          </button>
        </div>
      </div>

      {result && (
        <div className={styles.results}>
          {/* Title + components used */}
          <div className={styles.resultCard}>
            <div className={styles.cardHeader}>
              <span className={styles.cardDot} style={{ background: '#4f9cf9' }} />
              <span className={styles.cardLabel}>{result.title}</span>
              <span className={styles.confidence}>{result.simulator}</span>
            </div>
            <div className={styles.infoRow}>
              {result.components_used?.map((c) => (
                <span key={c.ref} className={styles.infoChip} title={c.description}>
                  {c.ref} {c.value}
                </span>
              ))}
            </div>
            <div style={{ height: 8 }} />
          </div>

          {/* Netlist */}
          <div className={styles.resultCard}>
            <div className={styles.cardHeader}>
              <span className={styles.cardDot} style={{ background: '#4ade80' }} />
              <span className={styles.cardLabel}>Netlist</span>
              <button className={styles.copyBtn} onClick={copyNetlist}>Copy</button>
              <button className={styles.copyBtn} onClick={downloadNetlist} style={{ marginLeft: 6 }}>
                Download .cir
              </button>
            </div>
            <pre className={styles.spiceBlock}>{result.netlist}</pre>
          </div>

          {/* Simulation commands */}
          {result.simulation_commands?.length > 0 && (
            <div className={styles.resultCard}>
              <div className={styles.cardHeader}>
                <span className={styles.cardDot} style={{ background: '#fbbf24' }} />
                <span className={styles.cardLabel}>Simulation commands</span>
              </div>
              <pre className={styles.spiceBlock}>{result.simulation_commands.join('\n')}</pre>
            </div>
          )}

          {/* Notes */}
          {result.notes?.length > 0 && (
            <div className={styles.resultCard}>
              <div className={styles.cardHeader}>
                <span className={styles.cardDot} style={{ background: '#fbbf24' }} />
                <span className={styles.cardLabel}>Notes</span>
              </div>
              <div className={styles.notesList}>
                {result.notes.map((note, i) => (
                  <div key={i} className={styles.noteItem}>
                    <span className={styles.noteDot}>→</span>
                    <span>{note}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* How to run */}
          {result.how_to_run && (
            <div className={styles.verdictCard}>
              <span className={styles.verdictIcon}>🖥</span>
              <span className={styles.verdictText}>{result.how_to_run}</span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
