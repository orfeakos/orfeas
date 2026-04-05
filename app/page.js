'use client'
import { useState, useEffect, useCallback, useRef } from "react"

const CHAPTERS = [
  "Πρόβλημα","Αλγόριθμος - Δομή Ακολουθίας","Δομή Επιλογής",
  "Δομή Επανάληψης","Πίνακες","Υποπρογράμματα","Στοίβα - Ουρά",
  "Λίστες - Δέντρα - Γράφοι","Αντικειμενοστραφής Προγραμματισμός",
  "Εκσφαλμάτωση","Εισαγωγή στον Προγραμματισμό",
]
const IC = ["🧩","⚙️","🔀","🔄","📊","📦","📚","🌳","🎯","🐛","💻"]
const DF = { easy:{bg:"#22c55e",l:"Εύκολο"}, medium:{bg:"#f59e0b",l:"Μέτριο"}, hard:{bg:"#ef4444",l:"Δύσκολο"} }
const MODES = [
  {id:"classic",label:"Κλασικό",icon:"🎮",desc:"10 ερωτήσεις",count:10},
  {id:"marathon",label:"Μαραθώνιος",icon:"🏃",desc:"25 ερωτήσεις",count:25},
  {id:"blitz",label:"Blitz",icon:"⚡",desc:"15 ερωτ. · 20'' timer",count:15,timer:20},
  {id:"endless",label:"Ατέρμων",icon:"♾️",desc:"Μέχρι 3 λάθη",count:999,lives:3},
]

function shuffle(a){const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b}

export default function Page() {
  const [qs, setQs] = useState([])
  const [loading, setLoading] = useState(true)
  const [screen, setScreen] = useState("home")
  const [selCh, setSelCh] = useState(new Set(CHAPTERS))
  const [selDiff, setSelDiff] = useState(new Set(["easy","medium","hard"]))
  const [selMode, setSelMode] = useState("classic")
  const [selTypes, setSelTypes] = useState(new Set(["true_false","mcq","short_answer"]))
  const [quiz, setQuiz] = useState([])
  const [idx, setIdx] = useState(0)
  const [score, setScore] = useState(0)
  const [streak, setStreak] = useState(0)
  const [bestStreak, setBest] = useState(0)
  const [lives, setLives] = useState(3)
  const [answers, setAnswers] = useState([])
  const [shown, setShown] = useState(false)
  const [picked, setPicked] = useState(null)
  const [txt, setTxt] = useState("")
  const [tLeft, setTLeft] = useState(null)
  const [totTime, setTotTime] = useState(0)
  const [hs, setHs] = useState([])
  const [combo, setCombo] = useState(0)
  const [anim, setAnim] = useState("")
  const tRef = useRef(null)
  const startRef = useRef(null)

  // Load questions from bundled JSON
  useEffect(() => {
    fetch('/questions.json')
      .then(r => r.json())
      .then(data => { setQs(data); setLoading(false) })
      .catch(() => setLoading(false))
    // Load high scores from localStorage
    try {
      const saved = localStorage.getItem('qm_hs')
      if (saved) setHs(JSON.parse(saved))
    } catch {}
  }, [])

  // Timer
  useEffect(() => {
    if (tLeft === null || tLeft <= 0 || shown) return
    tRef.current = setTimeout(() => setTLeft(t => t - 1), 1000)
    return () => clearTimeout(tRef.current)
  }, [tLeft, shown])

  useEffect(() => {
    if (tLeft === 0 && !shown) doAnswer(null, true)
  }, [tLeft, shown])

  useEffect(() => {
    if (screen === "playing" && !startRef.current) startRef.current = Date.now()
    if (screen === "results" && startRef.current) {
      setTotTime(Math.floor((Date.now() - startRef.current) / 1000))
      startRef.current = null
    }
  }, [screen])

  const startQuiz = () => {
    const f = qs.filter(q => selCh.has(q.chapter) && selDiff.has(q.difficulty) && selTypes.has(q.type))
    if (!f.length) { alert("Δεν βρέθηκαν ερωτήσεις με αυτά τα φίλτρα!"); return }
    const m = MODES.find(x => x.id === selMode)
    const p = shuffle(f).slice(0, Math.min(m.count, f.length))
    setQuiz(p); setIdx(0); setScore(0); setStreak(0); setBest(0); setLives(m.lives || 999)
    setAnswers([]); setShown(false); setPicked(null); setTxt(""); setCombo(0)
    setTLeft(m.timer || null); startRef.current = null; setScreen("playing")
  }

  const doAnswer = (ans, timeout = false) => {
    if (shown) return
    const q = quiz[idx]; let ok = false
    if (timeout) ok = false
    else if (q.type === "true_false") ok = ans === q.answer
    else if (q.type === "mcq") ok = ans === q.answer
    else {
      const n = s => s.toLowerCase().trim().replace(/\s+/g, " ")
      ok = n(ans || "").length > 0 && (n(q.answer).includes(n(ans)) || n(ans).includes(n(q.answer).substring(0, 20)))
    }

    if (ok) {
      const ns = streak + 1; const mul = Math.min(1 + Math.floor(ns / 3) * 0.5, 3)
      const pts = Math.round((q.difficulty === "hard" ? 30 : q.difficulty === "medium" ? 20 : 10) * mul)
      setScore(s => s + pts); setStreak(ns); setBest(b => Math.max(b, ns)); setCombo(pts)
      setAnim("correct"); setTimeout(() => setAnim(""), 500)
    } else {
      setStreak(0); setCombo(0); setAnim("wrong"); setTimeout(() => setAnim(""), 400)
      const m = MODES.find(x => x.id === selMode); if (m.lives) setLives(l => l - 1)
    }
    setAnswers(a => [...a, { question: q, userAnswer: ans || "(χρόνος)", correct: ok }])
    setPicked(ans); setShown(true)
  }

  const next = () => {
    const m = MODES.find(x => x.id === selMode)
    const last = answers[answers.length - 1]
    if (m.lives && !last?.correct && lives <= 1) { setLives(0); setScreen("results"); return }
    if (idx + 1 >= quiz.length) { setScreen("results"); return }
    setIdx(i => i + 1); setShown(false); setPicked(null); setTxt("")
    if (m.timer) setTLeft(m.timer)
  }

  // Save high scores
  useEffect(() => {
    if (screen !== "results") return
    const e = { score, mode: selMode, date: new Date().toLocaleDateString("el-GR"), correct: answers.filter(a => a.correct).length, total: answers.length }
    const n = [...hs, e].sort((a, b) => b.score - a.score).slice(0, 10)
    setHs(n)
    try { localStorage.setItem('qm_hs', JSON.stringify(n)) } catch {}
  }, [screen])

  const q = quiz[idx]
  const mode = MODES.find(x => x.id === selMode)
  const prog = quiz.length > 0 ? ((idx + 1) / quiz.length) * 100 : 0

  // Loading
  if (loading) return (
    <div className="page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 48, marginBottom: 12, animation: 'spin 1s linear infinite' }}>🧠</div>
        <p style={{ color: '#64748b', fontSize: 15 }}>Φόρτωση ερωτήσεων...</p>
      </div>
    </div>
  )

  // ──── HOME ────
  if (screen === "home") return (
    <div className="page">
      <div className="container" style={{ textAlign: 'center', paddingTop: 48 }}>
        <div style={{ fontSize: 56, marginBottom: 8 }}>🧠</div>
        <h1 className="logo">Quiz<span style={{ color: '#2563eb' }}>Master</span></h1>
        <p className="sub">Πληροφορική Γ' Λυκείου</p>
        <p className="tag">1000 ερωτήσεις · 11 κεφάλαια · 3 επίπεδα</p>

        <div className="stats-row">
          {[[qs.length, "Ερωτήσεις"], [new Set(qs.map(q => q.chapter)).size, "Κεφάλαια"], [hs[0]?.score || "—", "Best"]].map(([n, l], i) => (
            <div key={i} className="stat-box">
              <div className="stat-num">{n}</div>
              <div className="stat-label">{l}</div>
            </div>
          ))}
        </div>

        <button className="btn-primary btn-lg" onClick={() => setScreen("setup")}>
          ▶ Παίξε τώρα
        </button>

        {hs.length > 0 && (
          <div style={{ marginTop: 36, textAlign: 'left' }}>
            <h3 style={{ fontSize: 14, color: '#2563eb', marginBottom: 10, fontWeight: 700 }}>🏆 Top Scores</h3>
            {hs.slice(0, 5).map((h, i) => (
              <div key={i} className="hs-row">
                <span style={{ color: '#2563eb', fontWeight: 700, width: 24 }}>#{i + 1}</span>
                <span style={{ fontWeight: 700, flex: 1 }}>{h.score} pts</span>
                <span style={{ color: '#94a3b8', fontSize: 12 }}>{h.correct}/{h.total} · {h.date}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )

  // ──── SETUP ────
  if (screen === "setup") return (
    <div className="page">
      <div className="container" style={{ paddingTop: 20 }}>
        <button className="btn-back" onClick={() => setScreen("home")}>← Πίσω</button>
        <h2 style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', margin: '0 0 20px' }}>Ρυθμίσεις</h2>

        <Section title="🎮 Mode">
          <div className="mode-grid">
            {MODES.map(m => (
              <button key={m.id} onClick={() => setSelMode(m.id)} className={`mode-card ${selMode === m.id ? 'active' : ''}`}>
                <span style={{ fontSize: 24 }}>{m.icon}</span>
                <span className="mode-label">{m.label}</span>
                <span className="mode-desc">{m.desc}</span>
              </button>
            ))}
          </div>
        </Section>

        <Section title="📝 Τύπος">
          <div className="chip-row">
            {[["true_false", "Σωστό/Λάθος"], ["mcq", "Πολλαπλής"], ["short_answer", "Σύντομης"]].map(([id, l]) => (
              <button key={id} className={`chip ${selTypes.has(id) ? 'on' : ''}`} onClick={() => { const s = new Set(selTypes); s.has(id) ? s.delete(id) : s.add(id); if (s.size) setSelTypes(s) }}>{l}</button>
            ))}
          </div>
        </Section>

        <Section title="📈 Δυσκολία">
          <div className="chip-row">
            {Object.entries(DF).map(([k, v]) => (
              <button key={k} className={`chip ${selDiff.has(k) ? 'on' : ''}`} style={selDiff.has(k) ? { background: v.bg, borderColor: v.bg } : {}} onClick={() => { const s = new Set(selDiff); s.has(k) ? s.delete(k) : s.add(k); if (s.size) setSelDiff(s) }}>{v.l}</button>
            ))}
          </div>
        </Section>

        <Section title="📖 Κεφάλαια">
          <button className="btn-text" onClick={() => setSelCh(selCh.size === CHAPTERS.length ? new Set() : new Set(CHAPTERS))}>
            {selCh.size === CHAPTERS.length ? "✓ Επιλέχθηκαν όλα" : "Επιλογή όλων"}
          </button>
          <div className="chapter-grid">
            {CHAPTERS.map((ch, i) => (
              <button key={ch} onClick={() => { const s = new Set(selCh); s.has(ch) ? s.delete(ch) : s.add(ch); setSelCh(s) }}
                className={`ch-btn ${selCh.has(ch) ? 'active' : ''}`}>
                <span>{IC[i]}</span>
                <span>{ch.length > 26 ? ch.substring(0, 26) + "…" : ch}</span>
              </button>
            ))}
          </div>
        </Section>

        <button className="btn-primary btn-lg btn-full" onClick={startQuiz}>🚀 Ξεκίνα!</button>
      </div>
    </div>
  )

  // ──── PLAYING ────
  if (screen === "playing" && q) {
    const isOk = shown && answers[answers.length - 1]?.correct
    return (
      <div className="page">
        <div className={`container play-container ${anim}`}>
          {/* Top bar */}
          <div className="top-bar">
            <button className="btn-x" onClick={() => { if (confirm("Σίγουρα;")) setScreen("home") }}>✕</button>
            <div className="prog-wrap"><div className="prog-fill" style={{ width: `${prog}%` }} /></div>
            <div className="score-display">
              <span className="score-pts">{score}</span>
              <span className="score-lbl">pts</span>
            </div>
          </div>

          {/* Info */}
          <div className="info-row">
            <span className="badge" style={{ background: DF[q.difficulty].bg, color: '#fff' }}>{DF[q.difficulty].l}</span>
            <span style={{ fontSize: 12, color: '#94a3b8' }}>{idx + 1}/{quiz.length}</span>
            {mode.lives && <span style={{ fontSize: 14 }}>{"❤️".repeat(Math.max(lives, 0))}{"🖤".repeat(Math.max(0, (mode.lives || 3) - Math.max(lives, 0)))}</span>}
            {streak >= 3 && <span className="badge streak-badge">🔥 {streak}x</span>}
            {tLeft !== null && <span className="badge timer-badge" style={{ background: tLeft <= 5 ? '#ef4444' : '#2563eb', marginLeft: 'auto' }}>⏱ {tLeft}s</span>}
          </div>

          {/* Question */}
          <div className="q-card">
            <div className="q-chapter">{IC[CHAPTERS.indexOf(q.chapter)]} {q.chapter}</div>
            <div className="q-text">{q.question}</div>
          </div>

          {/* True/False */}
          {q.type === "true_false" && (
            <div className="tf-grid">
              {["true", "false"].map(v => {
                const sel = picked === v, right = shown && q.answer === v, wrong = shown && sel && q.answer !== v
                return <button key={v} disabled={shown} onClick={() => !shown && doAnswer(v)}
                  className={`ans-btn ${right ? 'ok' : ''} ${wrong ? 'no' : ''} ${sel && !shown ? 'sel' : ''}`}
                  style={{ opacity: shown && !right && !wrong ? 0.4 : 1 }}>
                  {v === "true" ? "✓ Σωστό" : "✗ Λάθος"}
                </button>
              })}
            </div>
          )}

          {/* MCQ */}
          {q.type === "mcq" && q.options && (
            <div className="mcq-list">
              {q.options.map((o, i) => {
                const letter = o.charAt(0), sel = picked === letter, right = shown && q.answer === letter, wrong = shown && sel && q.answer !== letter
                return <button key={i} disabled={shown} onClick={() => !shown && doAnswer(letter)}
                  className={`ans-btn mcq-btn ${right ? 'ok' : ''} ${wrong ? 'no' : ''} ${sel && !shown ? 'sel' : ''}`}
                  style={{ opacity: shown && !right && !wrong ? 0.45 : 1 }}>
                  <span className={`mcq-letter ${right ? 'ok' : ''} ${wrong ? 'no' : ''}`}>{letter}</span>
                  <span>{o.substring(3)}</span>
                </button>
              })}
            </div>
          )}

          {/* Short Answer */}
          {q.type === "short_answer" && (
            <div className="sa-area">
              <input className="sa-input" placeholder="Γράψε την απάντηση..." value={txt}
                onChange={e => setTxt(e.target.value)} disabled={shown}
                onKeyDown={e => e.key === "Enter" && !shown && txt.trim() && doAnswer(txt)} />
              {!shown && <button className="btn-primary" style={{ opacity: txt.trim() ? 1 : 0.4 }}
                disabled={!txt.trim()} onClick={() => txt.trim() && doAnswer(txt)}>Υποβολή →</button>}
            </div>
          )}

          {/* Feedback */}
          {shown && (
            <div className={`feedback ${isOk ? 'ok' : 'no'}`}>
              <div className="feedback-head">
                <span style={{ fontSize: 22 }}>{isOk ? "✅" : "❌"}</span>
                <span className={`feedback-title ${isOk ? 'ok' : 'no'}`}>
                  {isOk ? (combo ? `Σωστό! +${combo}` : "Σωστό!") : "Λάθος!"}
                </span>
              </div>
              {!isOk && <div className="correct-ans"><strong>Σωστή:</strong> {q.answer}</div>}
              {q.explanation && <div className="explanation">{q.explanation}</div>}
              <button className="btn-primary btn-full" onClick={next}>
                {idx + 1 >= quiz.length ? "Αποτελέσματα →" : "Επόμενη →"}
              </button>
            </div>
          )}
        </div>
      </div>
    )
  }

  // ──── RESULTS ────
  if (screen === "results") {
    const ok = answers.filter(a => a.correct).length, tot = answers.length, pct = tot ? Math.round(ok / tot * 100) : 0
    const gr = pct >= 90 ? "🏆" : pct >= 70 ? "🥇" : pct >= 50 ? "🥈" : "🥉"
    const msg = pct >= 90 ? "Εξαιρετικά!" : pct >= 70 ? "Πολύ καλά!" : pct >= 50 ? "Καλή προσπάθεια!" : "Χρειάζεται διάβασμα!"
    return (
      <div className="page">
        <div className="container" style={{ paddingTop: 32 }}>
          <div style={{ textAlign: 'center', marginBottom: 28 }}>
            <div style={{ fontSize: 64 }}>{gr}</div>
            <h2 style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', margin: '4px 0' }}>{msg}</h2>
            <div className="result-pct">{pct}%</div>
          </div>
          <div className="result-stats">
            {[[score, "Πόντοι"], [`${ok}/${tot}`, "Σωστές"], [bestStreak, "Streak"], [totTime > 60 ? `${Math.floor(totTime / 60)}:${String(totTime % 60).padStart(2, "0")}` : `${totTime}s`, "Χρόνος"]].map(([n, l], i) => (
              <div key={i} className="result-stat">
                <div className="stat-num">{n}</div>
                <div className="stat-label">{l}</div>
              </div>
            ))}
          </div>

          <h3 style={{ fontSize: 14, color: '#2563eb', marginBottom: 8 }}>📋 Αναλυτικά</h3>
          <div className="review-list">
            {answers.map((a, i) => (
              <details key={i} className={`review-item ${a.correct ? 'ok' : 'no'}`}>
                <summary className="review-summary">
                  {a.correct ? "✅" : "❌"}
                  <span style={{ flex: 1 }}>{a.question.question.substring(0, 70)}{a.question.question.length > 70 ? "…" : ""}</span>
                </summary>
                <div className="review-detail">
                  <div><b>Εσύ:</b> {a.userAnswer}</div>
                  <div><b>Σωστή:</b> {a.question.answer}</div>
                  {a.question.explanation && <div className="review-expl">{a.question.explanation}</div>}
                </div>
              </details>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
            <button className="btn-primary btn-lg" style={{ flex: 1 }} onClick={() => setScreen("setup")}>🔄 Ξανά</button>
            <button className="btn-secondary" style={{ flex: 1 }} onClick={() => setScreen("home")}>🏠 Αρχική</button>
          </div>
        </div>
      </div>
    )
  }

  return null
}

function Section({ title, children }) {
  return <div style={{ marginBottom: 20 }}><h3 className="section-title">{title}</h3>{children}</div>
}
