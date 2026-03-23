import { useState } from 'react'
import toast from 'react-hot-toast'
import api from '../utils/api'
import styles from './BuilderPage.module.css'

const EXAMPLES = [
  { label: 'RC low-pass filter', prompt: 'RC low pass filter with R=10kΩ and C=100nF for audio signals' },
  { label: '555 astable oscillator', prompt: '555 timer astable oscillator with R1=1kΩ, R2=10kΩ, C=10µF running at 9V' },
  { label: 'Voltage divider', prompt: 'Voltage divider with R1=10kΩ and R2=10kΩ from a 5V supply' },
  { label: 'RC charging circuit', prompt: 'RC charging circuit with R=4.7kΩ and C=470µF connected to 5V DC source' },
  { label: 'LED with resistor', prompt: 'LED circuit with current limiting resistor R=330Ω connected to 5V, forward voltage 2V' },
]

function SimulationChart({ data }) {
  if (!data) return null

  const { x, y, x_label, y_label, annotations, x_log } = data
  const W = 600, H = 220
  const PAD = { top: 20, right: 20, bottom: 50, left: 55 }
  const chartW = W - PAD.left - PAD.right
  const chartH = H - PAD.top - PAD.bottom

  const xMin = Math.min(...x), xMax = Math.max(...x)
  const yMin = Math.min(...y), yMax = Math.max(...y)
  const yRange = yMax - yMin || 1

  const toSvgX = (val) => {
    if (x_log) {
      const logMin = Math.log10(xMin || 1)
      const logMax = Math.log10(xMax)
      return PAD.left + ((Math.log10(val) - logMin) / (logMax - logMin)) * chartW
    }
    return PAD.left + ((val - xMin) / (xMax - xMin || 1)) * chartW
  }

  const toSvgY = (val) =>
    PAD.top + chartH - ((val - yMin) / yRange) * chartH

  const pathD = x
    .map((xi, i) => `${i === 0 ? 'M' : 'L'}${toSvgX(xi).toFixed(1)},${toSvgY(y[i]).toFixed(1)}`)
    .join(' ')

  // X axis ticks
  const xTicks = x_log
    ? [1, 10, 100, 1000, 10000, 100000].filter(v => v >= xMin && v <= xMax)
    : Array.from({ length: 5 }, (_, i) => xMin + (i / 4) * (xMax - xMin))

  const yTicks = Array.from({ length: 5 }, (_, i) => yMin + (i / 4) * yRange)

  const fmtX = (v) => {
    if (v >= 1000) return (v / 1000).toFixed(0) + 'k'
    return v.toFixed(v < 1 ? 3 : v < 10 ? 2 : 1)
  }
  const fmtY = (v) => v.toFixed(1)

  return (
    <div className={styles.chartWrap}>
      <svg width="100%" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet">
        {/* Grid lines */}
        {yTicks.map((v, i) => (
          <line
            key={i}
            x1={PAD.left} y1={toSvgY(v)}
            x2={PAD.left + chartW} y2={toSvgY(v)}
            stroke="#2a2a2e" strokeWidth="1"
          />
        ))}

        {/* Y axis labels */}
        {yTicks.map((v, i) => (
          <text key={i} x={PAD.left - 6} y={toSvgY(v) + 4}
            textAnchor="end" fontSize="10" fill="#55555a">
            {fmtY(v)}
          </text>
        ))}

        {/* X axis ticks */}
        {xTicks.map((v, i) => (
          <g key={i}>
            <line
              x1={toSvgX(v)} y1={PAD.top + chartH}
              x2={toSvgX(v)} y2={PAD.top + chartH + 4}
              stroke="#55555a" strokeWidth="1"
            />
            <text x={toSvgX(v)} y={PAD.top + chartH + 16}
              textAnchor="middle" fontSize="10" fill="#55555a">
              {fmtX(v)}
            </text>
          </g>
        ))}

        {/* Axes */}
        <line x1={PAD.left} y1={PAD.top} x2={PAD.left} y2={PAD.top + chartH}
          stroke="#3a3a3e" strokeWidth="1" />
        <line x1={PAD.left} y1={PAD.top + chartH} x2={PAD.left + chartW} y2={PAD.top + chartH}
          stroke="#3a3a3e" strokeWidth="1" />

        {/* Axis labels */}
        <text x={PAD.left + chartW / 2} y={H - 6}
          textAnchor="middle" fontSize="11" fill="#8a8a90">{x_label}</text>
        <text x={14} y={PAD.top + chartH / 2}
          textAnchor="middle" fontSize="11" fill="#8a8a90"
          transform={`rotate(-90, 14, ${PAD.top + chartH / 2})`}>{y_label}</text>

        {/* Plot line */}
        <path d={pathD} fill="none" stroke="#4f9cf9" strokeWidth="2" strokeLinejoin="round" />

        {/* Annotations */}
        {annotations?.map((ann, i) => {
          const ax = toSvgX(ann.x), ay = toSvgY(ann.y)
          return (
            <g key={i}>
              <circle cx={ax} cy={ay} r="4" fill="#4ade80" />
              <text x={ax + 8} y={ay - 6} fontSize="10" fill="#4ade80">{ann.text}</text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

export default function BuilderPage() {
  const [prompt, setPrompt] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [tab, setTab] = useState('diagram')

  const build = async () => {
    if (!prompt.trim() || prompt.trim().length < 10) {
      toast.error('Describe your circuit in more detail')
      return
    }
    setLoading(true)
    setResult(null)
    try {
      const res = await api.post('/builder/build', { prompt, simulation: true })
      setResult(res.data)
      setTab('diagram')
      toast.success('Circuit generated!')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Generation failed. Try again.')
    } finally {
      setLoading(false)
    }
  }

  const copySpice = () => {
    if (result?.circuit?.spice_netlist) {
      navigator.clipboard.writeText(result.circuit.spice_netlist)
      toast.success('SPICE netlist copied!')
    }
  }

  const downloadSvg = () => {
    if (!result?.svg) return
    const blob = new Blob([result.svg], { type: 'image/svg+xml' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${result.circuit.title?.replace(/\s+/g, '_') || 'circuit'}.svg`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('SVG downloaded!')
  }

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div className={styles.pageIcon}>🏗</div>
        <div>
          <h1 className={styles.pageTitle}>Circuit Builder</h1>
          <p className={styles.pageSub}>Describe any circuit — AI generates diagram + simulation</p>
        </div>
        <div className={styles.betaBadge}>NEW</div>
      </div>

      <div className={styles.examples}>
        {EXAMPLES.map((ex) => (
          <button key={ex.label} className={styles.exBtn} onClick={() => setPrompt(ex.prompt)}>
            {ex.label}
          </button>
        ))}
      </div>

      <div className={styles.inputCard}>
        <textarea
          className={styles.textarea}
          placeholder={`Describe the circuit you want to build...\n\nExamples:\n• "RC low pass filter with R=10kΩ and C=100nF"\n• "555 timer astable oscillator at 1kHz"\n• "Voltage divider giving 3.3V from 5V supply"`}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          maxLength={500}
        />
        <div className={styles.inputFooter}>
          <span className={styles.charCount}>{prompt.length} / 500</span>
          <button className={styles.buildBtn} onClick={build} disabled={loading}>
            {loading ? (
              <span className={styles.loadingRow}>
                <span className={styles.spinner} />
                Building circuit...
              </span>
            ) : '⚡ Build circuit'}
          </button>
        </div>
      </div>

      {loading && (
        <div className={styles.loadingCard}>
          <div className={styles.loadingSteps}>
            {['Parsing circuit description...', 'Generating diagram...', 'Running simulation...'].map((s, i) => (
              <div key={i} className={styles.loadingStep}>
                <span className={styles.stepDot} style={{ animationDelay: `${i * 0.4}s` }} />
                <span>{s}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {result && (
        <div className={styles.results}>
          {/* Header */}
          <div className={styles.circuitHeader}>
            <div>
              <div className={styles.circuitTitle}>{result.circuit.title}</div>
              <div className={styles.circuitDesc}>{result.circuit.description}</div>
            </div>
            <div className={styles.simType}>
              {result.simulation?.type || 'transient'} sim
            </div>
          </div>

          {/* Tabs */}
          <div className={styles.tabs}>
            {['diagram', 'simulation', 'spice', 'theory'].map((t) => (
              <button
                key={t}
                className={`${styles.tab} ${tab === t ? styles.tabActive : ''}`}
                onClick={() => setTab(t)}
              >
                {t === 'diagram' && '📐 Diagram'}
                {t === 'simulation' && '📈 Simulation'}
                {t === 'spice' && '⚡ SPICE'}
                {t === 'theory' && '📚 Theory'}
              </button>
            ))}
          </div>

          {/* Diagram tab */}
          {tab === 'diagram' && (
            <div className={styles.tabContent}>
              <div className={styles.diagramWrap}>
                <div
                  className={styles.svgContainer}
                  dangerouslySetInnerHTML={{ __html: result.svg }}
                />
              </div>
              <div className={styles.compList}>
                <div className={styles.compHeader}>Components</div>
                {result.circuit.components?.map((c) => (
                  <div key={c.id} className={styles.compRow}>
                    <span className={styles.compId}>{c.id}</span>
                    <span className={styles.compVal}>{c.value}</span>
                    <span className={styles.compNote}>{c.note}</span>
                  </div>
                ))}
              </div>
              <div className={styles.actionRow}>
                <button className={styles.actionBtn} onClick={downloadSvg}>Download SVG</button>
              </div>
            </div>
          )}

          {/* Simulation tab */}
          {tab === 'simulation' && (
            <div className={styles.tabContent}>
              {result.simulation ? (
                <>
                  <SimulationChart data={result.simulation} />
                  <div className={styles.simInfo}>
                    <span className={styles.simLabel}>Analysis type</span>
                    <span className={styles.simVal}>{result.simulation.type}</span>
                    <span className={styles.simLabel}>X axis</span>
                    <span className={styles.simVal}>{result.simulation.x_label}</span>
                    <span className={styles.simLabel}>Y axis</span>
                    <span className={styles.simVal}>{result.simulation.y_label}</span>
                  </div>
                </>
              ) : (
                <div className={styles.noSim}>Simulation not available for this circuit type</div>
              )}
            </div>
          )}

          {/* SPICE tab */}
          {tab === 'spice' && (
            <div className={styles.tabContent}>
              <pre className={styles.spiceBlock}>{result.circuit.spice_netlist}</pre>
              <div className={styles.actionRow}>
                <button className={styles.actionBtn} onClick={copySpice}>Copy netlist</button>
              </div>
            </div>
          )}

          {/* Theory tab */}
          {tab === 'theory' && (
            <div className={styles.tabContent}>
              <div className={styles.theoryText}>{result.circuit.theory}</div>
              <div className={styles.connectionsBox}>
                <div className={styles.connectionsLabel}>How it connects</div>
                <div className={styles.connectionsText}>{result.circuit.connections}</div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
