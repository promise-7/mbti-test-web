import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, Zap, SkipForward } from 'lucide-react'
import questions from '../data/questions.json'

const STORAGE_KEY = 'mbti_answers'
const SCALE_LABELS = ['非常同意', '同意', '略微同意', '中立', '略微不同意', '不同意', '非常不同意']
const SCALE_VALUES = [3, 2, 1, 0, -1, -2, -3]
const SCALE_SIZES = ['w-14 h-14', 'w-12 h-12', 'w-10 h-10', 'w-9 h-9', 'w-10 h-10', 'w-12 h-12', 'w-14 h-14']

export default function TestPage() {
  const navigate = useNavigate()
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
  const question = questions[currentIndex]
  const progress = Object.keys(answers).length / total

  // Persist answers
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(answers))
  }, [answers])

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const key = parseInt(e.key)
      if (key >= 1 && key <= 7) {
        handleAnswer(SCALE_VALUES[key - 1])
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  })

  const handleAnswer = useCallback(
    (value: number) => {
      if (animating) return
      setAnswers((prev) => ({ ...prev, [question.id]: value }))
      if (currentIndex < total - 1) {
        setDirection('next')
        setAnimating(true)
        setTimeout(() => {
          setCurrentIndex((i) => i + 1)
          setAnimating(false)
        }, 300)
      } else {
        // All questions answered
        navigate('/result')
      }
    },
    [animating, currentIndex, total, question.id, navigate]
  )

  const goBack = () => {
    if (currentIndex > 0 && !animating) {
      setDirection('prev')
      setAnimating(true)
      setTimeout(() => {
        setCurrentIndex((i) => i - 1)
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

  const dimensionColors: Record<string, string> = {
    EI: '#6366f1',
    SN: '#8b5cf6',
    TF: '#ec4899',
    JP: '#14b8a6',
    AT: '#f59e0b',
  }

  return (
    <div className="min-h-screen relative overflow-hidden flex flex-col">
      {/* Background */}
      <div className="fixed inset-0 bg-gradient-to-br from-gray-950 via-slate-900 to-gray-950" />

      <div className="relative z-10 flex flex-col flex-1 max-w-2xl mx-auto w-full px-4 py-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={goBack}
            disabled={currentIndex === 0}
            className="flex items-center gap-1 text-sm text-gray-400 hover:text-white disabled:opacity-30 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            上一题
          </button>
          <span className="text-sm text-gray-400 font-mono">
            {currentIndex + 1} / {total}
          </span>
          <button
            onClick={handleDebugFill}
            className="flex items-center gap-1 text-xs text-gray-600 hover:text-gray-400 transition-colors px-2 py-1 rounded-lg hover:bg-white/5"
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
              background: `linear-gradient(90deg, ${dimensionColors[question.dimension]}, ${dimensionColors[question.dimension]}cc)`,
            }}
          />
        </div>

        {/* Question Area */}
        <div className="flex-1 flex flex-col items-center justify-center">
          {/* Dimension Tag */}
          <div
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium mb-6"
            style={{
              backgroundColor: dimensionColors[question.dimension] + '20',
              color: dimensionColors[question.dimension],
            }}
          >
            <Zap className="w-3 h-3" />
            {question.dimension === 'EI'
              ? '外向 / 内向'
              : question.dimension === 'SN'
                ? '直觉 / 实感'
                : question.dimension === 'TF'
                  ? '理智 / 情感'
                  : question.dimension === 'JP'
                    ? '计划 / 展望'
                    : '坚决 / 动荡'}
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
                          backgroundColor: dimensionColors[question.dimension],
                          boxShadow: `0 0 20px ${dimensionColors[question.dimension]}40`,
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
