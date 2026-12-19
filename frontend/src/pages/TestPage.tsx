import { useState, useEffect, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, Zap, SkipForward } from 'lucide-react'
import baseQuestions from '../data/questions.json'
import extraQuestions64 from '../data/questions64.json'

const STORAGE_KEY = 'mbti_answers'
const MODE_STORAGE_KEY = 'mbti_mode'
const SCALE_LABELS = ['非常同意', '同意', '略微同意', '中立', '略微不同意', '不同意', '非常不同意']
const SCALE_VALUES = [3, 2, 1, 0, -1, -2, -3]
const SCALE_SIZES = [
  'w-11 h-11 sm:w-14 sm:h-14',
  'w-9 h-9 sm:w-12 sm:h-12',
  'w-8 h-8 sm:w-10 sm:h-10',
  'w-7 h-7 sm:w-9 sm:h-9',
  'w-8 h-8 sm:w-10 sm:h-10',
  'w-9 h-9 sm:w-12 sm:h-12',
  'w-11 h-11 sm:w-14 sm:h-14',
]

const DIMENSION_LABELS: Record<string, string> = {
  EI: '外向 / 内向',
  SN: '直觉 / 实感',
  TF: '理智 / 情感',
  JP: '计划 / 展望',
  AT: '坚决 / 动荡',
  AO: '果断 / 纠结',
  HC: '温暖 / 高冷',
}

const DIMENSION_COLORS: Record<string, string> = {
  EI: '#6366f1',
  SN: '#8b5cf6',
  TF: '#ec4899',
  JP: '#14b8a6',
  AT: '#f59e0b',
  AO: '#10b981',
  HC: '#f43f5e',
}

function getScaleStyle(idx: number, isSelected: boolean): React.CSSProperties {
  if (idx < 3) {
    // Agree side: Emerald / Mint green
    const color = idx === 0 ? '#10b981' : idx === 1 ? '#2dd4bf' : '#34d399'
    return isSelected
      ? {
          backgroundColor: color,
          borderColor: color,
          boxShadow: `0 0 22px ${color}66`,
          color: '#042f2e',
        }
      : {
          borderColor: `${color}88`,
          color: `${color}cc`,
        }
  }
  if (idx === 3) {
    // Neutral: Silver / Slate
    return isSelected
      ? {
          backgroundColor: '#cbd5e1',
          borderColor: '#cbd5e1',
          boxShadow: '0 0 18px rgba(203, 213, 225, 0.45)',
          color: '#0f172a',
        }
      : {
          borderColor: 'rgba(148, 163, 184, 0.55)',
          color: 'rgba(203, 213, 225, 0.7)',
        }
  }
  // Disagree side: Indigo / Violet
  const color = idx === 4 ? '#a78bfa' : idx === 5 ? '#8b5cf6' : '#7c3aed'
  return isSelected
    ? {
        backgroundColor: color,
        borderColor: color,
        boxShadow: `0 0 22px ${color}66`,
        color: '#ffffff',
      }
    : {
        borderColor: `${color}88`,
        color: `${color}cc`,
      }
}

export default function TestPage() {
  const navigate = useNavigate()
  const [mode] = useState<'16' | '64'>(() => {
    try {
      return localStorage.getItem(MODE_STORAGE_KEY) === '16' ? '16' : '64'
    } catch {
      return '64'
    }
  })

  const questions = useMemo(
    () => (mode === '64' ? [...baseQuestions, ...extraQuestions64] : baseQuestions),
    [mode]
  )

  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<number, number>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      return saved ? JSON.parse(saved) : {}
    } catch {
      return {}
    }
  })
  const [animating, setAnimating] = useState(false)
  const [direction, setDirection] = useState<'next' | 'prev'>('next')

  const total = questions.length
  const safeIndex = Math.min(currentIndex, total - 1)
  const question = questions[safeIndex]
  const answeredCount = questions.filter((q) => answers[q.id] !== undefined).length
  const progress = answeredCount / total

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(answers))
  }, [answers])

  const handleAnswer = useCallback(
    (value: number) => {
      if (animating) return
      setAnswers((prev) => ({ ...prev, [question.id]: value }))
      if (safeIndex < total - 1) {
        setDirection('next')
        setAnimating(true)
        setTimeout(() => {
          setCurrentIndex((i) => Math.min(i + 1, total - 1))
          setAnimating(false)
        }, 280)
      } else {
        navigate('/result')
      }
    },
    [animating, safeIndex, total, question.id, navigate]
  )

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const key = parseInt(e.key)
      if (key >= 1 && key <= 7) {
        handleAnswer(SCALE_VALUES[key - 1])
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [handleAnswer])

  const goBack = () => {
    if (safeIndex > 0 && !animating) {
      setDirection('prev')
      setAnimating(true)
      setTimeout(() => {
        setCurrentIndex((i) => Math.max(0, i - 1))
        setAnimating(false)
      }, 280)
    }
  }

  const handleDebugFill = () => {
    const filled: Record<number, number> = {}
    questions.forEach((q) => {
      const random = SCALE_VALUES[Math.floor(Math.random() * SCALE_VALUES.length)]
      filled[q.id] = random
    })
    setAnswers(filled)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filled))
    navigate('/result')
  }

  const currentColor = DIMENSION_COLORS[question.dimension] || '#6366f1'

  return (
    <div className="min-h-screen relative overflow-hidden flex flex-col">
      {/* Background with soft radial ambient glows */}
      <div className="fixed inset-0 bg-gradient-to-br from-gray-950 via-slate-950 to-gray-950" />
      <div
        className="fixed inset-0 pointer-events-none opacity-45"
        style={{
          background:
            'radial-gradient(circle at 25% 30%, rgba(16, 185, 129, 0.12) 0%, transparent 45%), radial-gradient(circle at 75% 70%, rgba(139, 92, 246, 0.16) 0%, transparent 48%)',
        }}
      />

      <div className="relative z-10 flex flex-col flex-1 max-w-3xl mx-auto w-full px-4 sm:px-6 py-5">
        {/* Top Navigation Bar */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <button
            onClick={goBack}
            disabled={safeIndex === 0}
            className="flex items-center gap-1 text-sm text-gray-400 hover:text-white disabled:opacity-30 transition-colors px-2 py-1 rounded-lg hover:bg-white/5"
          >
            <ChevronLeft className="w-4 h-4" />
            上一题
          </button>

          <div className="flex items-center gap-2.5">
            <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-white/[0.06] text-gray-300 border border-white/10">
              {mode === '64' ? '新版 64 型' : '经典 16 型'}
            </span>
            <span className="text-sm text-gray-300 font-mono tabular-nums leading-none">
              <strong className="text-white">{safeIndex + 1}</strong>
              <span className="text-gray-500 mx-1">/</span>
              <span className="text-gray-400">{total}</span>
            </span>
          </div>

          <button
            onClick={handleDebugFill}
            className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-300 transition-colors px-2 py-1 rounded-lg hover:bg-white/5"
            title="调试用：随机填写所有答案"
          >
            <SkipForward className="w-3.5 h-3.5" />
            快速模拟
          </button>
        </div>

        {/* Slim Glowing Gradient Progress Bar */}
        <div className="w-full h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-all duration-500 ease-out"
            style={{
              width: `${Math.max(progress * 100, 1.5)}%`,
              boxShadow: '0 0 12px rgba(56, 189, 248, 0.55)',
            }}
          />
        </div>

        {/* Centered Glassmorphism Question Card */}
        <div className="min-h-[calc(100vh-110px)] flex flex-col justify-center py-6">
          <div className="relative bg-white/[0.03] backdrop-blur-xl border border-white/[0.08] rounded-3xl p-6 sm:p-10 md:p-12 shadow-2xl overflow-hidden">
            {/* Subtle radial glow behind card content */}
            <div
              className="absolute inset-0 pointer-events-none opacity-30 transition-all duration-500"
              style={{
                background: `radial-gradient(circle at 50% 15%, ${currentColor}38 0%, transparent 60%)`,
              }}
            />

            <div className="relative z-10 flex flex-col items-center">
              {/* Dimension Tag */}
              <div
                className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-medium mb-7 border"
                style={{
                  backgroundColor: `${currentColor}1c`,
                  borderColor: `${currentColor}40`,
                  color: currentColor,
                }}
              >
                <Zap className="w-3 h-3" />
                {DIMENSION_LABELS[question.dimension] || question.dimension}
              </div>

              {/* Question Text */}
              <div
                className={`w-full max-w-xl min-h-[5.5rem] flex items-center justify-center mb-10 sm:mb-12 transition-all duration-250 ${
                  animating
                    ? direction === 'next'
                      ? 'opacity-0 -translate-x-6'
                      : 'opacity-0 translate-x-6'
                    : 'opacity-100 translate-x-0'
                }`}
              >
                <h2 className="text-xl sm:text-2xl font-medium text-center text-white leading-relaxed text-balance">
                  {question.text}
                </h2>
              </div>

              {/* 7-Column CSS Grid: Circles + Strictly Aligned Labels */}
              <div className="grid grid-cols-7 gap-y-3 gap-x-1 sm:gap-x-3 items-center justify-items-center w-full max-w-xl mx-auto">
                {SCALE_VALUES.map((value, idx) => {
                  const isSelected = answers[question.id] === value
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleAnswer(value)}
                      className={`${SCALE_SIZES[idx]} rounded-full border-2 transition-all duration-200 hover:scale-110 active:scale-95 flex items-center justify-center bg-transparent cursor-pointer`}
                      style={getScaleStyle(idx, isSelected)}
                      title={SCALE_LABELS[idx]}
                      aria-label={SCALE_LABELS[idx]}
                    >
                      <span className="text-xs sm:text-sm font-mono font-semibold select-none">
                        {idx + 1}
                      </span>
                    </button>
                  )
                })}

                <span className="col-start-1 text-center whitespace-nowrap text-[11px] sm:text-xs font-medium text-emerald-400/90 mt-1">
                  非常同意
                </span>
                <span className="col-start-4 text-center whitespace-nowrap text-[11px] sm:text-xs font-medium text-slate-400 mt-1">
                  中立
                </span>
                <span className="col-start-7 text-center whitespace-nowrap text-[11px] sm:text-xs font-medium text-violet-400/90 mt-1">
                  非常不同意
                </span>
              </div>
            </div>
          </div>

          {/* Footer hint */}
          <div className="text-center mt-5 text-xs text-gray-500">
            按键盘 <kbd className="px-1.5 py-0.5 rounded bg-white/8 text-gray-300 font-mono">1</kbd> –{' '}
            <kbd className="px-1.5 py-0.5 rounded bg-white/8 text-gray-300 font-mono">7</kbd> 快速作答，自动切换下一题
          </div>
        </div>
      </div>
    </div>
  )
}
