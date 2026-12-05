import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import ReactECharts from 'echarts-for-react'
import {
  Sparkles,
  Download,
  Send,
  RotateCcw,
  Home,
  Brain,
  MessageCircle,
  Loader2,
  AlertCircle,
  Award,
  Activity,
  Settings,
  RefreshCw,
} from 'lucide-react'
import questions from '../data/questions.json'
import personalities from '../data/personalities.json'
import AISettingsModal from '../components/AISettingsModal'
import { streamAIReport, streamAIChat, type ChatMessage } from '../services/ai'
import { generatePosterBlob } from '../services/poster'

const STORAGE_KEY = 'mbti_answers'

interface Personality {
  code: string
  name_cn: string
  camp: string
  campColor: string
  traits: string[]
  quote: string
  cognitiveStack: string[]
}

interface DimensionResult {
  key: 'EI' | 'SN' | 'TF' | 'JP' | 'AT'
  leftLabel: string
  leftCode: string
  rightLabel: string
  rightCode: string
  leftPct: number
  rightPct: number
  dominantCode: string
  dominantPct: number
  isEdge: boolean
  isStrong: boolean
}

const FUNCTION_DESC: Record<string, { name: string; desc: string }> = {
  Ni: { name: '内倾直觉 (Ni)', desc: '洞察事物深层本质、未来趋势与内在规律' },
  Ne: { name: '外倾直觉 (Ne)', desc: '发散联想、捕捉外部世界的新奇可能性' },
  Si: { name: '内倾实感 (Si)', desc: '依托过往经验、注重细节记忆与稳定秩序' },
  Se: { name: '外倾实感 (Se)', desc: '敏锐感知当下环境、行动力强且注重体验' },
  Ti: { name: '内倾思考 (Ti)', desc: '构建严密的内在逻辑框架与底层原理' },
  Te: { name: '外倾思考 (Te)', desc: '追求客观效率、系统化组织与目标达成' },
  Fi: { name: '内倾情感 (Fi)', desc: '坚守内在价值观、追求真实自我与深度共情' },
  Fe: { name: '外倾情感 (Fe)', desc: '体察群体情绪、维护人际和谐与情感连接' },
}

const STACK_ROLES = [
  '主导功能 · 核心驱动力',
  '辅助功能 · 平衡与支撑',
  '第三功能 · 潜在成长区',
  '劣势功能 · 盲区与突破口',
]

const QUICK_QUESTIONS = [
  '结合我的五维分数，我更适合考研深造还是直接工作？',
  '在团队协作中，我最容易忽略哪些沟通盲区？',
  '如何针对我的劣势认知功能进行日常自我提升？',
]

function renderMarkdownHtml(md: string): string {
  const escapeHtml = (str: string) =>
    str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

  const lines = md.split('\n')
  const htmlLines: string[] = []
  let inList = false

  for (const rawLine of lines) {
    let line = escapeHtml(rawLine)

    line = line
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')

    if (/^###\s+(.+)/.test(line)) {
      if (inList) {
        htmlLines.push('</ul>')
        inList = false
      }
      htmlLines.push(`<h3>${line.replace(/^###\s+/, '')}</h3>`)
    } else if (/^##\s+(.+)/.test(line)) {
      if (inList) {
        htmlLines.push('</ul>')
        inList = false
      }
      htmlLines.push(`<h2>${line.replace(/^##\s+/, '')}</h2>`)
    } else if (/^#\s+(.+)/.test(line)) {
      if (inList) {
        htmlLines.push('</ul>')
        inList = false
      }
      htmlLines.push(`<h1>${line.replace(/^#\s+/, '')}</h1>`)
    } else if (/^>\s+(.+)/.test(line)) {
      if (inList) {
        htmlLines.push('</ul>')
        inList = false
      }
      htmlLines.push(`<blockquote>${line.replace(/^>\s+/, '')}</blockquote>`)
    } else if (/^[-*]\s+(.+)/.test(line) || /^\d+\.\s+(.+)/.test(line)) {
      if (!inList) {
        htmlLines.push('<ul>')
        inList = true
      }
      const item = line.replace(/^[-*]\s+/, '').replace(/^\d+\.\s+/, '')
      htmlLines.push(`<li>${item}</li>`)
    } else if (line.trim() === '') {
      if (inList) {
        htmlLines.push('</ul>')
        inList = false
      }
    } else {
      if (inList) {
        htmlLines.push('</ul>')
        inList = false
      }
      htmlLines.push(`<p>${line}</p>`)
    }
  }
  if (inList) htmlLines.push('</ul>')
  return htmlLines.join('\n')
}

export default function ResultPage() {
  const navigate = useNavigate()
  const [answers] = useState<Record<number, number>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      return saved ? JSON.parse(saved) : {}
    } catch {
      return {}
    }
  })

  const [aiReport, setAiReport] = useState('')
  const [reportLoading, setReportLoading] = useState(false)
  const [reportError, setReportError] = useState('')

  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([])
  const [chatInput, setChatInput] = useState('')
  const [chatLoading, setChatLoading] = useState(false)
  const [posterLoading, setPosterLoading] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)

  const reportFetchedRef = useRef(false)
  const reportAbortRef = useRef<AbortController | null>(null)
  const chatEndRef = useRef<HTMLDivElement>(null)

  const hasAnswers = Object.keys(answers).length > 0

  const analysis = useMemo(() => {
    const rawSums: Record<'EI' | 'SN' | 'TF' | 'JP' | 'AT', number> = {
      EI: 0,
      SN: 0,
      TF: 0,
      JP: 0,
      AT: 0,
    }

    for (const q of questions) {
      const val = answers[q.id] ?? 0
      const dim = q.dimension as 'EI' | 'SN' | 'TF' | 'JP' | 'AT'
      rawSums[dim] += val * q.direction
    }

    const toPct = (sum: number) => Math.min(99, Math.max(1, Math.round(((sum + 30) / 60) * 100)))

    const pctE = toPct(rawSums.EI)
    const pctI = 100 - pctE

    const pctN = toPct(rawSums.SN)
    const pctS = 100 - pctN

    const pctT = toPct(rawSums.TF)
    const pctF = 100 - pctT

    const pctJ = toPct(rawSums.JP)
    const pctP = 100 - pctJ

    const pctA = toPct(rawSums.AT)
    const pctTurb = 100 - pctA

    const code4 =
      (pctE >= 50 ? 'E' : 'I') +
      (pctS > 50 ? 'S' : 'N') +
      (pctT >= 50 ? 'T' : 'F') +
      (pctJ >= 50 ? 'J' : 'P')

    const subtype = pctA >= 50 ? 'A' : 'T'
    const fullType = `${code4}-${subtype}`

    const personality: Personality =
      (personalities as Personality[]).find((p) => p.code === code4) ||
      (personalities as Personality[])[0]

    const makeDim = (
      key: 'EI' | 'SN' | 'TF' | 'JP' | 'AT',
      leftLabel: string,
      leftCode: string,
      rightLabel: string,
      rightCode: string,
      leftPct: number,
      rightPct: number
    ): DimensionResult => {
      const dominantPct = Math.max(leftPct, rightPct)
      const dominantCode = leftPct >= rightPct ? leftCode : rightCode
      return {
        key,
        leftLabel,
        leftCode,
        rightLabel,
        rightCode,
        leftPct,
        rightPct,
        dominantCode,
        dominantPct,
        isEdge: dominantPct <= 56,
        isStrong: dominantPct >= 75,
      }
    }

    const dimensions: DimensionResult[] = [
      makeDim('EI', '外向', 'E', '内向', 'I', pctE, pctI),
      makeDim('SN', '实感', 'S', '直觉', 'N', pctS, pctN),
      makeDim('TF', '理智', 'T', '情感', 'F', pctT, pctF),
      makeDim('JP', '计划', 'J', '展望', 'P', pctJ, pctP),
      makeDim('AT', '坚决', 'A', '动荡', 'T', pctA, pctTurb),
    ]

    const backendScores = {
      EI: pctE,
      SN: pctN,
      TF: pctT,
      JP: pctJ,
      AT: pctA,
    }

    const stackBonus: Record<string, number> = {}
    personality.cognitiveStack.forEach((fn, idx) => {
      stackBonus[fn] = [26, 18, 10, 2][idx] ?? 0
    })

    const clamp = (v: number) => Math.min(98, Math.max(18, Math.round(v)))
    const jungFunctions: Record<string, number> = {
      Ni: clamp(pctN * 0.45 + pctI * 0.25 + (stackBonus.Ni ?? 0)),
      Ne: clamp(pctN * 0.45 + pctE * 0.25 + (stackBonus.Ne ?? 0)),
      Si: clamp(pctS * 0.45 + pctI * 0.25 + (stackBonus.Si ?? 0)),
      Se: clamp(pctS * 0.45 + pctE * 0.25 + (stackBonus.Se ?? 0)),
      Ti: clamp(pctT * 0.45 + pctI * 0.25 + (stackBonus.Ti ?? 0)),
      Te: clamp(pctT * 0.45 + pctE * 0.25 + (stackBonus.Te ?? 0)),
      Fi: clamp(pctF * 0.45 + pctI * 0.25 + (stackBonus.Fi ?? 0)),
      Fe: clamp(pctF * 0.45 + pctE * 0.25 + (stackBonus.Fe ?? 0)),
    }

    return {
      code4,
      subtype,
      fullType,
      personality,
      dimensions,
      backendScores,
      jungFunctions,
    }
  }, [answers])

  const { fullType, personality, dimensions, backendScores, jungFunctions } = analysis
  const campColor = personality.campColor

  const generateReport = useCallback(async () => {
    reportAbortRef.current?.abort()
    const controller = new AbortController()
    reportAbortRef.current = controller

    setAiReport('')
    setReportError('')
    setReportLoading(true)

    try {
      await streamAIReport({
        scores: backendScores,
        type: fullType,
        typeName: personality.name_cn,
        onChunk: (text) => setAiReport((prev) => prev + text),
        signal: controller.signal,
      })
    } catch (err) {
      setReportError(err instanceof Error ? err.message : String(err))
    } finally {
      setReportLoading(false)
    }
  }, [backendScores, fullType, personality.name_cn])

  useEffect(() => {
    if (!hasAnswers || reportFetchedRef.current) return
    reportFetchedRef.current = true
    generateReport()
    return () => {
      reportAbortRef.current?.abort()
    }
  }, [hasAnswers, generateReport])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatHistory])

  const handleSendChat = async (questionText?: string) => {
    const msg = (questionText ?? chatInput).trim()
    if (!msg || chatLoading) return

    const prevHistory = [...chatHistory]
    setChatHistory([...prevHistory, { role: 'user', content: msg }, { role: 'assistant', content: '' }])
    if (!questionText) setChatInput('')
    setChatLoading(true)

    try {
      await streamAIChat({
        message: msg,
        scores: backendScores,
        type: fullType,
        history: prevHistory,
        onChunk: (text) => {
          setChatHistory((curr) => {
            const updated = [...curr]
            updated[updated.length - 1] = {
              role: 'assistant',
              content: updated[updated.length - 1].content + text,
            }
            return updated
          })
        },
      })
    } catch (err) {
      const errText = err instanceof Error ? err.message : String(err)
      setChatHistory((curr) => {
        const updated = [...curr]
        updated[updated.length - 1] = {
          role: 'assistant',
          content: errText,
        }
        return updated
      })
    } finally {
      setChatLoading(false)
    }
  }

  const handleDownloadPoster = async () => {
    setPosterLoading(true)
    try {
      const blob = await generatePosterBlob({
        type: fullType,
        typeName: personality.name_cn,
        scores: backendScores,
        traits: personality.traits,
        quote: personality.quote,
        campColor,
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `MBTI-${fullType}.png`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch (err) {
      alert(`海报生成失败：${err instanceof Error ? err.message : String(err)}`)
    } finally {
      setPosterLoading(false)
    }
  }

  const radarOption = useMemo(
    () => ({
      backgroundColor: 'transparent',
      radar: {
        indicator: ['Ni', 'Ne', 'Si', 'Se', 'Ti', 'Te', 'Fi', 'Fe'].map((fn) => ({
          name: fn,
          max: 100,
        })),
        radius: '68%',
        splitNumber: 4,
        axisName: {
          color: '#e5e7eb',
          fontSize: 13,
          fontWeight: 'bold',
        },
        splitLine: {
          lineStyle: { color: 'rgba(255,255,255,0.1)' },
        },
        splitArea: {
          areaStyle: { color: ['rgba(255,255,255,0.02)', 'rgba(255,255,255,0.05)'] },
        },
        axisLine: {
          lineStyle: { color: 'rgba(255,255,255,0.12)' },
        },
      },
      tooltip: {
        trigger: 'item',
        backgroundColor: 'rgba(17, 24, 39, 0.9)',
        borderColor: campColor,
        textStyle: { color: '#fff' },
      },
      series: [
        {
          type: 'radar',
          data: [
            {
              value: ['Ni', 'Ne', 'Si', 'Se', 'Ti', 'Te', 'Fi', 'Fe'].map((fn) => jungFunctions[fn]),
              name: `${fullType} 认知能量`,
              symbol: 'circle',
              symbolSize: 6,
              lineStyle: { color: campColor, width: 2.5 },
              itemStyle: { color: campColor },
              areaStyle: { color: `${campColor}45` },
            },
          ],
        },
      ],
    }),
    [campColor, fullType, jungFunctions]
  )

  if (!hasAnswers) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-950 px-4">
        <div className="glass p-8 max-w-md w-full text-center">
          <Brain className="w-12 h-12 text-indigo-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2">暂无测评数据</h2>
          <p className="text-sm text-gray-400 mb-6">
            请先完成 50 道性格测评题，或使用答题页右上角的「快速模拟」体验结果看板。
          </p>
          <button
            onClick={() => navigate('/test')}
            className="px-6 py-3 rounded-full bg-indigo-600 hover:bg-indigo-500 font-medium transition-colors"
          >
            前往答题
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen relative overflow-hidden pb-20">
      {/* Dynamic Camp Theme Background */}
      <div className="fixed inset-0 bg-gray-950" />
      <div
        className="fixed inset-0 opacity-25 transition-colors duration-700"
        style={{
          background: `radial-gradient(circle at 20% 15%, ${campColor}55 0%, transparent 50%), radial-gradient(circle at 80% 80%, ${campColor}40 0%, transparent 50%)`,
        }}
      />

      <div className="relative z-10 max-w-5xl mx-auto px-4 py-8 space-y-8">
        {/* Top Nav */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 px-4 py-2 glass text-sm text-gray-300 hover:text-white transition-colors"
          >
            <Home className="w-4 h-4" />
            返回首页
          </button>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => setSettingsOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 glass text-sm text-gray-300 hover:text-white transition-colors"
            >
              <Settings className="w-4 h-4" style={{ color: campColor }} />
              AI 接口设置
            </button>
            <button
              onClick={() => {
                localStorage.removeItem(STORAGE_KEY)
                navigate('/test')
              }}
              className="inline-flex items-center gap-2 px-4 py-2 glass text-sm text-gray-300 hover:text-white transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              重新测评
            </button>
            <button
              onClick={handleDownloadPoster}
              disabled={posterLoading}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-full text-sm font-semibold text-white transition-all hover:scale-105 active:scale-95 disabled:opacity-60"
              style={{
                backgroundColor: campColor,
                boxShadow: `0 4px 20px ${campColor}50`,
              }}
            >
              {posterLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              导出分享海报
            </button>
          </div>
        </div>

        {/* Core Profile Card */}
        <div
          className="glass-strong p-6 md:p-10 relative overflow-hidden"
          style={{ borderColor: `${campColor}45` }}
        >
          <div className="flex flex-col md:flex-row items-center gap-8">
            <div className="relative shrink-0">
              <div
                className="w-44 h-44 md:w-52 md:h-52 rounded-full flex items-center justify-center p-2"
                style={{
                  background: `radial-gradient(circle, ${campColor}35 0%, transparent 70%)`,
                }}
              >
                <img
                  src={`${import.meta.env.BASE_URL}avatars/${personality.code.toLowerCase()}.png`}
                  alt={personality.code}
                  className="w-full h-full object-contain drop-shadow-2xl"
                />
              </div>
            </div>

            <div className="flex-1 text-center md:text-left">
              <div
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium mb-3"
                style={{ backgroundColor: `${campColor}25`, color: campColor }}
              >
                <Award className="w-3.5 h-3.5" />
                <span>{analysis.subtype === 'A' ? '坚决型 (-A)' : '动荡型 (-T)'}</span>
              </div>

              <div className="flex flex-col md:flex-row md:items-baseline gap-2 md:gap-4 mb-4">
                <h1 className="text-4xl md:text-5xl font-extrabold tracking-wider" style={{ color: campColor }}>
                  {fullType}
                </h1>
                <span className="text-2xl md:text-3xl font-bold text-white">{personality.name_cn}</span>
              </div>

              <div className="flex flex-wrap justify-center md:justify-start gap-2 mb-5">
                {personality.traits.map((trait) => (
                  <span
                    key={trait}
                    className="px-3 py-1 rounded-full text-xs font-medium bg-white/10 border border-white/10 text-gray-200"
                  >
                    # {trait}
                  </span>
                ))}
              </div>

              <p
                className="text-gray-300 italic text-sm md:text-base leading-relaxed border-l-2 pl-4"
                style={{ borderColor: campColor }}
              >
                「{personality.quote}」
              </p>
            </div>
          </div>
        </div>

        {/* 5-Dimension Percentage Bars */}
        <div className="glass p-6 md:p-8">
          <div className="flex items-center gap-2 mb-6">
            <Activity className="w-5 h-5" style={{ color: campColor }} />
            <h2 className="text-xl font-bold">五维人格倾向光谱</h2>
          </div>

          <div className="space-y-6">
            {dimensions.map((d) => {
              const leftWins = d.leftPct >= d.rightPct
              return (
                <div key={d.key} className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <span className={leftWins ? 'font-bold text-white' : 'text-gray-400'}>
                        {d.leftCode} · {d.leftLabel}
                      </span>
                      <span className="font-mono text-xs px-2 py-0.5 rounded bg-white/5 text-gray-300">
                        {d.leftPct}%
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {d.isEdge && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                          边缘摇摆
                        </span>
                      )}
                      {d.isStrong && (
                        <span
                          className="text-xs px-2 py-0.5 rounded-full border"
                          style={{
                            backgroundColor: `${campColor}25`,
                            color: campColor,
                            borderColor: `${campColor}50`,
                          }}
                        >
                          显著特质
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs px-2 py-0.5 rounded bg-white/5 text-gray-300">
                        {d.rightPct}%
                      </span>
                      <span className={!leftWins ? 'font-bold text-white' : 'text-gray-400'}>
                        {d.rightLabel} · {d.rightCode}
                      </span>
                    </div>
                  </div>

                  <div className="h-3 w-full bg-white/8 rounded-full overflow-hidden flex">
                    <div
                      className="h-full transition-all duration-700"
                      style={{
                        width: `${d.leftPct}%`,
                        backgroundColor: leftWins ? campColor : 'rgba(255,255,255,0.18)',
                      }}
                    />
                    <div
                      className="h-full transition-all duration-700"
                      style={{
                        width: `${d.rightPct}%`,
                        backgroundColor: !leftWins ? campColor : 'rgba(255,255,255,0.12)',
                      }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Jung 8 Cognitive Functions */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="glass p-6 md:p-8 flex flex-col">
            <div className="flex items-center gap-2 mb-2">
              <Brain className="w-5 h-5" style={{ color: campColor }} />
              <h2 className="text-xl font-bold">荣格八维认知雷达图</h2>
            </div>
            <p className="text-xs text-gray-400 mb-4">基于四维得分与认知功能栈模型推算</p>
            <div className="flex-1 min-h-[300px]">
              <ReactECharts option={radarOption} style={{ height: '320px', width: '100%' }} />
            </div>
          </div>

          <div className="glass p-6 md:p-8">
            <h3 className="text-lg font-bold mb-4">核心认知功能栈解析</h3>
            <div className="space-y-4">
              {personality.cognitiveStack.map((fn, idx) => {
                const info = FUNCTION_DESC[fn]
                const score = jungFunctions[fn]
                return (
                  <div key={fn} className="p-4 rounded-xl bg-white/5 border border-white/8">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium" style={{ color: campColor }}>
                        {STACK_ROLES[idx]}
                      </span>
                      <span className="text-xs font-mono text-gray-400">能量 {score}</span>
                    </div>
                    <div className="font-semibold text-white mb-1">{info?.name ?? fn}</div>
                    <p className="text-xs text-gray-400 leading-relaxed">{info?.desc}</p>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* AI Deep Analysis */}
        <div className="glass p-6 md:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5" style={{ color: campColor }} />
              <h2 className="text-xl font-bold">AI 深度性格诊断报告</h2>
            </div>
            <div className="flex items-center gap-3">
              {reportLoading && (
                <span className="inline-flex items-center gap-1.5 text-xs text-gray-400">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  正在实时生成分析...
                </span>
              )}
              {!reportLoading && (
                <button
                  onClick={generateReport}
                  className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  重新生成
                </button>
              )}
            </div>
          </div>

          {reportError && (
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-sm mb-4 space-y-3">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <div className="leading-relaxed">{reportError}</div>
              </div>
              <div className="flex gap-2 pl-8">
                <button
                  onClick={() => setSettingsOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-amber-500/20 hover:bg-amber-500/30 text-amber-100 transition-colors"
                >
                  <Settings className="w-3.5 h-3.5" />
                  打开 AI 接口设置
                </button>
                <button
                  onClick={generateReport}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white/10 hover:bg-white/15 text-white transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  重试
                </button>
              </div>
            </div>
          )}

          {aiReport ? (
            <div
              className={`markdown-body text-gray-200 text-sm md:text-base ${reportLoading ? 'cursor-blink' : ''}`}
              dangerouslySetInnerHTML={{ __html: renderMarkdownHtml(aiReport) }}
            />
          ) : (
            !reportError && (
              <div className="flex items-center justify-center py-12 text-gray-400 gap-2 text-sm">
                <Loader2 className="w-5 h-5 animate-spin" />
                正在连接大模型生成深度诊断...
              </div>
            )
          )}
        </div>

        {/* AI Personality Coach Chat */}
        <div className="glass p-6 md:p-8">
          <div className="flex items-center gap-2 mb-4">
            <MessageCircle className="w-5 h-5" style={{ color: campColor }} />
            <h2 className="text-xl font-bold">向 AI 性格教练追问</h2>
          </div>
          <p className="text-xs text-gray-400 mb-4">
            教练已获取你的 {fullType} 类型及五维精确得分，可结合学业、求职或人际场景连续追问
          </p>

          <div className="flex flex-wrap gap-2 mb-5">
            {QUICK_QUESTIONS.map((q) => (
              <button
                key={q}
                onClick={() => handleSendChat(q)}
                disabled={chatLoading}
                className="text-xs px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/12 border border-white/10 text-gray-300 transition-colors disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>

          {chatHistory.length > 0 && (
            <div className="space-y-4 mb-5 max-h-96 overflow-y-auto pr-2">
              {chatHistory.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      m.role === 'user'
                        ? 'text-white'
                        : 'bg-white/8 border border-white/10 text-gray-200 markdown-body'
                    }`}
                    style={m.role === 'user' ? { backgroundColor: `${campColor}cc` } : undefined}
                  >
                    {m.role === 'user' ? (
                      m.content
                    ) : m.content ? (
                      <div dangerouslySetInnerHTML={{ __html: renderMarkdownHtml(m.content) }} />
                    ) : (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    )}
                  </div>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault()
              handleSendChat()
            }}
            className="flex gap-3"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="输入你的问题，例如：结合我的分数，我适合什么岗位？"
              className="flex-1 bg-white/5 border border-white/15 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-white/40"
            />
            <button
              type="submit"
              disabled={chatLoading || !chatInput.trim()}
              className="px-5 py-3 rounded-xl font-medium text-sm text-white inline-flex items-center gap-2 transition-all hover:opacity-90 disabled:opacity-40"
              style={{ backgroundColor: campColor }}
            >
              {chatLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              发送
            </button>
          </form>
        </div>
      </div>

      <AISettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        accentColor={campColor}
        onSaved={() => {
          if (!aiReport || reportError) {
            generateReport()
          }
        }}
      />
    </div>
  )
}
