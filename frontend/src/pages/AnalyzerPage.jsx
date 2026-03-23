import { useState, useRef } from 'react'
import toast from 'react-hot-toast'
import api from '../utils/api'
import styles from './AnalyzerPage.module.css'

const SEVERITY_CONFIG = {
  critical: { color: '#f87171', bg: 'rgba(248,113,113,0.1)', label: 'Critical' },
  warning:  { color: '#fbbf24', bg: 'rgba(251,191,36,0.1)',  label: 'Warning'  },
  info:     { color: '#4f9cf9', bg: 'rgba(79,156,249,0.12)', label: 'Info'     },
}

const IMPACT_CONFIG = {
  high:   { color: '#4ade80', label: 'High impact'   },
  medium: { color: '#fbbf24', label: 'Medium impact' },
  low:    { color: '#8a8a90', label: 'Low impact'    },
}

const COMPLEXITY_CONFIG = {
  beginner:     { color: '#4ade80', bg: 'rgba(74,222,128,0.1)'  },
  intermediate: { color: '#fbbf24', bg: 'rgba(251,191,36,0.1)'  },
  advanced:     { color: '#f87171', bg: 'rgba(248,113,113,0.1)' },
}

export default function AnalyzerPage() {
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [tab, setTab] = useState('overview')
  const [dragOver, setDragOver] = useState(false)
  const fileRef = useRef()

  const handleFile = (f) => {
    if (!f) return
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
    if (!allowed.includes(f.type)) {
      toast.error('Only JPG, PNG, WebP, or PDF allowed')
      return
    }
    if (f.size > 10 * 1024 * 1024) {
      toast.error('Max file size is 10MB')
      return
    }
    setFile(f)
    setResult(null)
    if (f.type !== 'application/pdf') {
      const url = URL.createObjectURL(f)
      setPreview(url)
    } else {
      setPreview(null)
    }
  }

  const onDrop = (e) => {
    e.preventDefault()
    setDragOver(false)
    handleFile(e.dataTransfer.files[0])
  }

  const analyze = async () => {
    if (!file) {
      toast.error('Please upload a schematic first')
      return
    }
    setLoading(true)
    setResult(null)
    try {
      const formData = new FormData()
      formData.append('file', file)
      if (notes.trim()) formData.append('notes', notes)

      const res = await api.post('/analyze/schematic', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      setResult(res.data)
      setTab('overview')
      toast.success('Analysis complete!')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Analysis failed. Try again.')
    } finally {
      setLoading(false)
    }
  }

  const a = result?.analysis

  const scoreColor = (s) => {
    if (s >= 8) return '#4ade80'
    if (s >= 5) return '#fbbf24'
    return '#f87171'
  }

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div className={styles.pageIcon}>🔬</div>
        <div>
          <h1 className={styles.pageTitle}>Schematic Analyzer</h1>
          <p className={styles.pageSub}>Upload any circuit image or PDF — AI gives full analysis, faults & fixes</p>
        </div>
        <div className={styles.poweredBy}>Powered by Gemini Vision</div>
      </div>

      {/* Upload area */}
      <div
        className={`${styles.dropZone} ${dragOver ? styles.dragOver : ''} ${file ? styles.hasFile : ''}`}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        onClick={() => !file && fileRef.current.click()}
      >
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          style={{ display: 'none' }}
          onChange={(e) => handleFile(e.target.files[0])}
        />

        {file ? (
          <div className={styles.filePreview}>
            {preview ? (
              <img src={preview} alt="schematic" className={styles.previewImg} />
            ) : (
              <div className={styles.pdfPreview}>
                <span className={styles.pdfIcon}>📄</span>
                <span className={styles.pdfName}>{file.name}</span>
              </div>
            )}
            <button
              className={styles.removeBtn}
              onClick={(e) => { e.stopPropagation(); setFile(null); setPreview(null); setResult(null) }}
            >
              ✕ Remove
            </button>
          </div>
        ) : (
          <div className={styles.dropContent}>
            <div className={styles.dropIcon}>⬆</div>
            <div className={styles.dropText}>Drop schematic here or click to upload</div>
            <div className={styles.dropSub}>JPG, PNG, WebP, PDF · Max 10MB</div>
          </div>
        )}
      </div>

      {/* Optional notes */}
      {file && (
        <div className={styles.notesWrap}>
          <textarea
            className={styles.notesInput}
            placeholder="Optional: Any specific concerns? e.g. 'Check if MOSFET gate driver is correct' or 'Verify power supply stability'"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
          />
        </div>
      )}

      {/* Analyze button */}
      {file && (
        <button className={styles.analyzeBtn} onClick={analyze} disabled={loading}>
          {loading ? (
            <span className={styles.loadingRow}>
              <span className={styles.spinner} />
              Analyzing schematic...
            </span>
          ) : '🔬 Analyze schematic'}
        </button>
      )}

      {/* Loading steps */}
      {loading && (
        <div className={styles.loadingCard}>
          {['Reading circuit components...', 'Identifying potential issues...', 'Generating recommendations...'].map((s, i) => (
            <div key={i} className={styles.loadingStep}>
              <span className={styles.stepDot} style={{ animationDelay: `${i * 0.5}s` }} />
              <span>{s}</span>
            </div>
          ))}
        </div>
      )}

      {/* Results */}
      {a && (
        <div className={styles.results}>

          {/* Top summary bar */}
          <div className={styles.summaryBar}>
            <div className={styles.summaryLeft}>
              <div className={styles.circuitType}>{a.circuit_type}</div>
              <span
                className={styles.complexityBadge}
                style={{ color: COMPLEXITY_CONFIG[a.complexity]?.color, background: COMPLEXITY_CONFIG[a.complexity]?.bg }}
              >
                {a.complexity}
              </span>
            </div>
            <div className={styles.scoreWrap}>
              <div className={styles.scoreNum} style={{ color: scoreColor(a.design_score?.score) }}>
                {a.design_score?.score}
                <span className={styles.scoreOf}>/{a.design_score?.out_of}</span>
              </div>
              <div className={styles.scoreLabel}>Design score</div>
            </div>
          </div>

          {/* Tabs */}
          <div className={styles.tabs}>
            {[
              { id: 'overview',    label: '📋 Overview'     },
              { id: 'issues',      label: `⚠️ Issues (${a.potential_issues?.length || 0})` },
              { id: 'components',  label: `🧩 Components (${a.components_identified?.length || 0})` },
              { id: 'improvements',label: '💡 Improvements' },
              { id: 'tips',        label: '📚 Student Tips' },
            ].map((t) => (
              <button
                key={t.id}
                className={`${styles.tab} ${tab === t.id ? styles.tabActive : ''}`}
                onClick={() => setTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Overview tab */}
          {tab === 'overview' && (
            <div className={styles.tabContent}>
              <p className={styles.overviewText}>{a.overview}</p>

              <div className={styles.metaGrid}>
                <div className={styles.metaItem}>
                  <span className={styles.metaLabel}>Estimated cost</span>
                  <span className={styles.metaVal}>{a.estimated_cost_inr || 'N/A'}</span>
                </div>
                <div className={styles.metaItem}>
                  <span className={styles.metaLabel}>Components found</span>
                  <span className={styles.metaVal}>{a.components_identified?.length || 0}</span>
                </div>
                <div className={styles.metaItem}>
                  <span className={styles.metaLabel}>Issues found</span>
                  <span className={styles.metaVal} style={{ color: a.potential_issues?.length > 0 ? '#f87171' : '#4ade80' }}>
                    {a.potential_issues?.length || 0}
                  </span>
                </div>
                <div className={styles.metaItem}>
                  <span className={styles.metaLabel}>Score reasoning</span>
                  <span className={styles.metaVal} style={{ fontSize: 12 }}>{a.design_score?.reasoning}</span>
                </div>
              </div>

              {a.safety_concerns?.length > 0 && (
                <div className={styles.safetyBox}>
                  <div className={styles.safetyTitle}>⚡ Safety Concerns</div>
                  {a.safety_concerns.map((s, i) => (
                    <div key={i} className={styles.safetyItem}>→ {s}</div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Issues tab */}
          {tab === 'issues' && (
            <div className={styles.tabContent}>
              {a.potential_issues?.length === 0 ? (
                <div className={styles.emptyState}>✅ No issues found — circuit looks good!</div>
              ) : (
                a.potential_issues?.map((issue, i) => {
                  const cfg = SEVERITY_CONFIG[issue.severity] || SEVERITY_CONFIG.info
                  return (
                    <div key={i} className={styles.issueCard}>
                      <div className={styles.issueHeader}>
                        <span className={styles.severityBadge} style={{ color: cfg.color, background: cfg.bg }}>
                          {cfg.label}
                        </span>
                        <span className={styles.issueTitle}>{issue.issue}</span>
                      </div>
                      <div className={styles.issueDesc}>{issue.description}</div>
                      <div className={styles.issueFix}>
                        <span className={styles.fixLabel}>Fix →</span> {issue.fix}
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          )}

          {/* Components tab */}
          {tab === 'components' && (
            <div className={styles.tabContent}>
              <div className={styles.compTable}>
                <div className={styles.compTableHeader}>
                  <span>Component</span>
                  <span>Value</span>
                  <span>Qty</span>
                  <span>Purpose</span>
                </div>
                {a.components_identified?.map((c, i) => (
                  <div key={i} className={styles.compTableRow}>
                    <span className={styles.compName}>{c.component}</span>
                    <span className={styles.compValue}>{c.value || '—'}</span>
                    <span className={styles.compQty}>{c.quantity}</span>
                    <span className={styles.compPurpose}>{c.purpose}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Improvements tab */}
          {tab === 'improvements' && (
            <div className={styles.tabContent}>
              {a.improvements?.map((imp, i) => {
                const cfg = IMPACT_CONFIG[imp.impact] || IMPACT_CONFIG.medium
                return (
                  <div key={i} className={styles.improvCard}>
                    <div className={styles.improvHeader}>
                      <span className={styles.improvTitle}>{imp.title}</span>
                      <span className={styles.impactBadge} style={{ color: cfg.color }}>
                        {cfg.label}
                      </span>
                    </div>
                    <div className={styles.improvDesc}>{imp.description}</div>
                  </div>
                )
              })}
            </div>
          )}

          {/* Student Tips tab */}
          {tab === 'tips' && (
            <div className={styles.tabContent}>
              {a.student_tips?.map((tip, i) => (
                <div key={i} className={styles.tipCard}>
                  <span className={styles.tipNum}>{i + 1}</span>
                  <span className={styles.tipText}>{tip}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}