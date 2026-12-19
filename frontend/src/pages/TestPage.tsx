import { useState, useEffect, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, Zap, SkipForward } from 'lucide-react'
import baseQuestions from '../data/questions.json'
import extraQuestions64 from '../data/questions64.json'

const STORAGE_KEY = 'mbti_answers'
const MODE_STORAGE_KEY = 'mbti_mode'
const SCALE_LABELS = ['非常同意', '同意', '略微同意', '中立', '略微不同意', '不同意', '非常不同意']
const SCALE_VALUES = [3, 2, 1, 0, -1, -2, -3]
const SCALE_SIZES = ['w-14 h-14', 'w-12 h-12', 'w-10 h-10', 'w-9 h-9', 'w-10 h-10', 'w-12 h-12', 'w-14 h-14']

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
        }, 300)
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
      }, 300)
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
      {/* Background */}
      <div className="fixed inset-0 bg-gradient-to-br from-gray-950 via-slate-900 to-gray-950" />

      <div className="relative z-10 flex flex-col flex-1 max-w-2xl mx-auto w-full px-4 py-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={goBack}
            disabled={safeIndex === 0}
            className="flex items-center gap-1 text-sm text-gray-400 hover:text-white disabled:opacity-30 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            上一题
          </button>
          <div className="flex items-center gap-2">
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/8 text-gray-300 border border-white/10">
              {mode === '64' ? '新版 64 型' : '经典 16 型'}
            </span>
            <span className="text-sm text-gray-400 font-mono">
              {safeIndex + 1} / {total}
            </span>
          </div>
          <button
            onClick={handleDebugFill}
            className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-300 transition-colors px-2 py-1 rounded-lg hover:bg-white/5"
            title="调试用：随机填写所有答案"
          >
            <SkipForward className="w-3 h-3" />
            快速模拟
          </button>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-1.5 bg-white/5 rounded-full mb-10 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500 ease-out"
            style={{
              width: `${progress * 100}%`,
              background: `linear-gradient(90deg, ${currentColor}, ${currentColor}cc)`,
            }}
          />
        </div>

        {/* Question Area */}
        <div className="flex-1 flex flex-col items-center justify-center">
          {/* Dimension Tag */}
          <div
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium mb-6"
            style={{
              backgroundColor: currentColor + '20',
              color: currentColor,
            }}
          >
            <Zap className="w-3 h-3" />
            {DIMENSION_LABELS[question.dimension] || question.dimension}
          </div>

          {/* Question Text */}
          <div
            className={`transition-all duration-300 ${
              animating
                ? direction === 'next'
                  ? 'opacity-0 -translate-x-8'
                  : 'opacity-0 translate-x-8'
                : 'opacity-100 translate-x-0'
            }`}
          >
            <h2 className="text-xl md:text-2xl font-medium text-center leading-relaxed mb-12 max-w-lg">
              {question.text}
            </h2>
          </div>

          {/* Likert Scale */}
          <div className="flex items-center justify-center gap-3 md:gap-4 mb-8">
            {SCALE_VALUES.map((value, idx) => {
              const isSelected = answers[question.id] === value
              return (
                <button
                  key={idx}
                  onClick={() => handleAnswer(value)}
                  className={`${SCALE_SIZES[idx]} rounded-full border-2 transition-all duration-200 hover:scale-110 active:scale-95 flex items-center justify-center ${
                    isSelected
                      ? 'border-transparent scale-110'
                      : 'border-white/20 hover:border-white/40 bg-transparent'
                  }`}
                  style={
                    isSelected
                      ? {
                          backgroundColor: currentColor,
                          boxShadow: `0 0 20px ${currentColor}40`,
                        }
                      : undefined
                  }
                  title={SCALE_LABELS[idx]}
                >
                  <span className="text-xs font-mono opacity-50">{idx + 1}</span>
                </button>
              )
            })}
          </div>

          {/* Scale Labels */}
          <div className="flex justify-between w-full max-w-md text-xs text-gray-500">
            <span>非常同意</span>
            <span>中立</span>
            <span>非常不同意</span>
          </div>
        </div>

        {/* Footer hint */}
        <div className="text-center py-4 text-xs text-gray-600">按键盘 1-7 快速作答</div>
      </div>
    </div>
  )
}
