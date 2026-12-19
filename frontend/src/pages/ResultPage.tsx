import { useState, useMemo, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import ReactECharts from 'echarts-for-react'
import {
  Sparkles,
  Download,
  RotateCcw,
  Home,
  Brain,
  Loader2,
  Award,
  Activity,
  Briefcase,
  Heart,
  CheckCircle2,
  AlertTriangle,
  Sliders,
  Layers,
  Users,
  X,
  Flame,
  ShieldAlert,
} from 'lucide-react'
import baseQuestions from '../data/questions.json'
import extraQuestions64 from '../data/questions64.json'
import personalities from '../data/personalities.json'
import { MBTI_REPORTS, buildDimensionAdjustmentText } from '../data/mbtiReports'
import {
  SUBTYPE_LETTERS,
  SUBTYPE_COMBOS,
  type AOPole,
  type HCPole,
  type SubtypeComboKey,
} from '../data/subtypeReports'
import { getCompatibilityList, type CompatibilityResult } from '../data/compatibility'
import { generatePosterBlob } from '../services/poster'

const STORAGE_KEY = 'mbti_answers'
const MODE_STORAGE_KEY = 'mbti_mode'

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
  key: 'EI' | 'SN' | 'TF' | 'JP' | 'AT' | 'AO' | 'HC'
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

function getScoreBadgeClass(score: number): string {
  if (score >= 88) return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/35'
  if (score >= 73) return 'bg-sky-500/20 text-sky-300 border-sky-500/35'
  if (score >= 60) return 'bg-amber-500/20 text-amber-300 border-amber-500/35'
  return 'bg-rose-500/20 text-rose-300 border-rose-500/35'
}

function getDimensionBarTheme(
  key: DimensionResult['key'],
  leftWins: boolean
): { gradient: string; glow: string; badgeText: string; badgeBg: string; badgeBorder: string } {
  switch (key) {
    case 'EI':
      return {
        gradient: 'from-cyan-500 to-blue-400',
        glow: '0 0 12px rgba(34, 211, 238, 0.35)',
        badgeText: 'text-cyan-300',
        badgeBg: 'bg-cyan-500/12',
        badgeBorder: 'border-cyan-400/30',
      }
    case 'SN':
      return {
        gradient: 'from-amber-500 to-yellow-300',
        glow: '0 0 12px rgba(251, 191, 36, 0.35)',
        badgeText: 'text-amber-300',
        badgeBg: 'bg-amber-500/12',
        badgeBorder: 'border-amber-400/30',
      }
    case 'TF':
      return {
        gradient: 'from-emerald-500 to-teal-300',
        glow: '0 0 12px rgba(16, 185, 129, 0.35)',
        badgeText: 'text-emerald-300',
        badgeBg: 'bg-emerald-500/12',
        badgeBorder: 'border-emerald-400/30',
      }
    case 'JP':
      return {
        gradient: 'from-violet-500 to-fuchsia-400',
        glow: '0 0 12px rgba(139, 92, 246, 0.35)',
        badgeText: 'text-violet-300',
        badgeBg: 'bg-violet-500/12',
        badgeBorder: 'border-violet-400/30',
      }
    case 'AO':
      return {
        gradient: 'from-indigo-400 to-purple-400',
        glow: '0 0 10px rgba(129, 140, 248, 0.35)',
        badgeText: 'text-indigo-300',
        badgeBg: 'bg-indigo-500/12',
        badgeBorder: 'border-indigo-400/30',
      }
    case 'HC':
      return leftWins
        ? {
            gradient: 'from-rose-400 to-amber-300',
            glow: '0 0 10px rgba(251, 113, 133, 0.32)',
            badgeText: 'text-rose-200',
            badgeBg: 'bg-rose-400/12',
            badgeBorder: 'border-rose-300/30',
          }
        : {
            gradient: 'from-sky-400 to-indigo-400',
            glow: '0 0 10px rgba(56, 189, 248, 0.32)',
            badgeText: 'text-sky-200',
            badgeBg: 'bg-sky-400/12',
            badgeBorder: 'border-sky-300/30',
          }
    case 'AT':
    default:
      return {
        gradient: 'from-slate-400 to-cyan-300',
        glow: '0 0 10px rgba(148, 163, 184, 0.3)',
        badgeText: 'text-slate-200',
        badgeBg: 'bg-slate-400/12',
        badgeBorder: 'border-slate-300/25',
      }
  }
}

export default function ResultPage() {
  const navigate = useNavigate()
  const [mode] = useState<'16' | '64'>(() => {
    try {
      return localStorage.getItem(MODE_STORAGE_KEY) === '16' ? '16' : '64'
    } catch {
      return '64'
    }
  })

  const [answers] = useState<Record<number, number>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      return saved ? JSON.parse(saved) : {}
    } catch {
      return {}
    }
  })

  const [posterLoading, setPosterLoading] = useState(false)
  const [compatFilter, setCompatFilter] = useState<'all' | 'high' | 'challenge'>('all')
  const [selectedMatch, setSelectedMatch] = useState<CompatibilityResult | null>(null)

  useEffect(() => {
    if (!selectedMatch) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedMatch(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [selectedMatch])

  const hasAnswers = Object.keys(answers).length > 0

  const analysis = useMemo(() => {
    const rawSums: Record<'EI' | 'SN' | 'TF' | 'JP' | 'AT' | 'AO' | 'HC', number> = {
      EI: 0,
      SN: 0,
      TF: 0,
      JP: 0,
      AT: 0,
      AO: 0,
      HC: 0,
    }

    for (const q of baseQuestions) {
      const val = answers[q.id] ?? 0
      const dim = q.dimension as 'EI' | 'SN' | 'TF' | 'JP' | 'AT'
      rawSums[dim] += val * q.direction
    }

    for (const q of extraQuestions64) {
      const val = answers[q.id] ?? 0
      const dim = q.dimension as 'AO' | 'HC'
      rawSums[dim] += val * q.direction
    }

    const toPct = (sum: number, maxAbs: number) =>
      Math.min(99, Math.max(1, Math.round(((sum + maxAbs) / (maxAbs * 2)) * 100)))

    const pctE = toPct(rawSums.EI, 30)
    const pctI = 100 - pctE

    const pctN = toPct(rawSums.SN, 30)
    const pctS = 100 - pctN

    const pctT = toPct(rawSums.TF, 30)
    const pctF = 100 - pctT

    const pctJ = toPct(rawSums.JP, 30)
    const pctP = 100 - pctJ

    const pctA = toPct(rawSums.AT, 30)
    const pctTurb = 100 - pctA

    const pctAO_A = toPct(rawSums.AO, 18)
    const pctAO_O = 100 - pctAO_A

    const pctHC_H = toPct(rawSums.HC, 18)
    const pctHC_C = 100 - pctHC_H

    const code4 =
      (pctE >= 50 ? 'E' : 'I') +
      (pctS > 50 ? 'S' : 'N') +
      (pctT >= 50 ? 'T' : 'F') +
      (pctJ >= 50 ? 'J' : 'P')

    const subtype16: 'A' | 'T' = pctA >= 50 ? 'A' : 'T'
    const aoPole: AOPole = pctAO_A >= 50 ? 'A' : 'O'
    const hcPole: HCPole = pctHC_H >= 50 ? 'H' : 'C'
    const comboKey = `${aoPole}${hcPole}` as SubtypeComboKey

    const fullType = mode === '64' ? `${code4}-${comboKey}` : `${code4}-${subtype16}`

    const personality: Personality =
      (personalities as Personality[]).find((p) => p.code === code4) ||
      (personalities as Personality[])[0]

    const makeDim = (
      key: DimensionResult['key'],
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

    if (mode === '64') {
      dimensions.push(
        makeDim('AO', '果断', 'A', '纠结', 'O', pctAO_A, pctAO_O),
        makeDim('HC', '温暖', 'H', '高冷', 'C', pctHC_H, pctHC_C)
      )
    }

    const posterScores = {
      EI: pctE,
      SN: pctN,
      TF: pctT,
      JP: pctJ,
      AT: mode === '64' ? pctAO_A : pctA,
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

    const report = MBTI_REPORTS[code4] || MBTI_REPORTS.INTJ
    const dimensionNotes = buildDimensionAdjustmentText(posterScores, subtype16)
    const comboReport = SUBTYPE_COMBOS[comboKey]
    const aoReport = SUBTYPE_LETTERS[aoPole]
    const hcReport = SUBTYPE_LETTERS[hcPole]

    const compatibility = getCompatibilityList(
      code4,
      mode === '64' ? { ao: aoPole, hc: hcPole } : undefined
    )

    return {
      code4,
      subtype16,
      aoPole,
      hcPole,
      comboKey,
      fullType,
      personality,
      dimensions,
      posterScores,
      jungFunctions,
      report,
      dimensionNotes,
      comboReport,
      aoReport,
      hcReport,
      compatibility,
    }
  }, [answers, mode])

  const {
    fullType,
    personality,
    dimensions,
    posterScores,
    jungFunctions,
    report,
    dimensionNotes,
    comboReport,
    aoReport,
    hcReport,
    compatibility,
  } = analysis
  const campColor = personality.campColor

  const filteredMatches = useMemo(() => {
    if (compatFilter === 'high') {
      return compatibility.all16.filter((m) => m.score >= 73)
    }
    if (compatFilter === 'challenge') {
      return compatibility.all16.filter((m) => m.score < 68)
    }
    return compatibility.all16
  }, [compatibility.all16, compatFilter])

  const handleDownloadPoster = async () => {
    setPosterLoading(true)
    try {
      const blob = await generatePosterBlob({
        type: fullType,
        typeName: personality.name_cn,
        scores: posterScores,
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
            请先完成性格测评题，或使用答题页右上角的「快速模拟」体验结果看板。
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
                className="w-48 h-48 md:w-56 md:h-56 rounded-3xl flex items-center justify-center p-3 relative overflow-hidden border border-white/10 bg-white/[0.03] shadow-2xl"
                style={{
                  boxShadow: `0 20px 50px -12px ${campColor}45`,
                }}
              >
                <div
                  className="absolute inset-0 opacity-60 pointer-events-none"
                  style={{
                    background: `radial-gradient(circle at 50% 55%, ${campColor}40 0%, transparent 72%)`,
                  }}
                />
                <img
                  src={`./avatars/${personality.code.toLowerCase()}.svg`}
                  alt={personality.code}
                  className="relative z-10 w-full h-full object-contain drop-shadow-[0_12px_20px_rgba(0,0,0,0.45)] transition-transform duration-300 hover:scale-105"
                />
              </div>
            </div>

            <div className="flex-1 text-center md:text-left">
              <div className="flex flex-wrap justify-center md:justify-start items-center gap-2 mb-3">
                <div
                  className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium"
                  style={{ backgroundColor: `${campColor}25`, color: campColor }}
                >
                  <Award className="w-3.5 h-3.5" />
                  <span>
                    {mode === '64'
                      ? `新版 64 型 · ${aoReport.name} / ${hcReport.name}`
                      : analysis.subtype16 === 'A'
                        ? '经典 16 型 · 坚决型 (-A)'
                        : '经典 16 型 · 动荡型 (-T)'}
                  </span>
                </div>
                {mode === '64' && (
                  <span
                    className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border"
                    style={{
                      backgroundColor: `${comboReport.color}20`,
                      color: comboReport.color,
                      borderColor: `${comboReport.color}40`,
                    }}
                  >
                    {comboReport.title}
                  </span>
                )}
              </div>

              <div className="flex flex-col md:flex-row md:items-baseline gap-2 md:gap-4 mb-2">
                <h1 className="text-4xl md:text-5xl font-extrabold tracking-wider" style={{ color: campColor }}>
                  {fullType}
                </h1>
                <span className="text-2xl md:text-3xl font-bold text-white">{personality.name_cn}</span>
              </div>

              <p className="text-sm md:text-base font-medium text-gray-300 mb-4">{report.tagline}</p>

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

        {/* 1. Dimension Percentage Bars (Core + Subtype) */}
        <div className="glass p-6 md:p-8">
          <div className="flex items-center gap-2 mb-6">
            <Activity className="w-5 h-5" style={{ color: campColor }} />
            <h2 className="text-xl font-bold">
              {mode === '64' ? '人格维度倾向光谱（含 64 型子维度）' : '五维人格倾向光谱'}
            </h2>
          </div>

          <div className="space-y-5">
            {dimensions.map((d) => {
              const leftWins = d.leftPct >= d.rightPct
              const isSubtype = d.key === 'AO' || d.key === 'HC'
              const theme = getDimensionBarTheme(d.key, leftWins)
              return (
                <div
                  key={d.key}
                  className={isSubtype ? 'space-y-1.5 pt-2 border-t border-white/[0.06] first:border-t-0' : 'space-y-2'}
                >
                  <div className={`flex items-center justify-between ${isSubtype ? 'text-xs' : 'text-sm'}`}>
                    <div className="flex items-center gap-2">
                      <span className={leftWins ? 'font-bold text-white' : 'text-gray-400'}>
                        {d.leftCode} · {d.leftLabel}
                      </span>
                      <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-white/[0.05] text-gray-300 tabular-nums">
                        {d.leftPct}%
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {isSubtype && (
                        <span className="bg-white/[0.06] text-slate-300 border border-white/10 text-[11px] px-2 py-0.5 rounded-full">
                          64型子维度
                        </span>
                      )}
                      {d.isEdge && (
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-500/12 text-amber-300 border border-amber-400/25">
                          边缘摇摆
                        </span>
                      )}
                      {d.isStrong && (
                        <span
                          className={`text-[11px] px-2 py-0.5 rounded-full border ${theme.badgeBg} ${theme.badgeText} ${theme.badgeBorder}`}
                        >
                          显著特质
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-white/[0.05] text-gray-300 tabular-nums">
                        {d.rightPct}%
                      </span>
                      <span className={!leftWins ? 'font-bold text-white' : 'text-gray-400'}>
                        {d.rightLabel} · {d.rightCode}
                      </span>
                    </div>
                  </div>

                  <div
                    className={`w-full bg-white/[0.06] rounded-full overflow-hidden flex ${
                      isSubtype ? 'h-2' : 'h-2.5'
                    }`}
                  >
                    <div
                      className={`h-full transition-all duration-700 ${
                        leftWins ? `bg-gradient-to-r ${theme.gradient} rounded-l-full` : 'bg-transparent'
                      }`}
                      style={{
                        width: `${d.leftPct}%`,
                        boxShadow: leftWins ? theme.glow : undefined,
                      }}
                    />
                    <div
                      className={`h-full transition-all duration-700 ${
                        !leftWins ? `bg-gradient-to-r ${theme.gradient} rounded-r-full` : 'bg-transparent'
                      }`}
                      style={{
                        width: `${d.rightPct}%`,
                        boxShadow: !leftWins ? theme.glow : undefined,
                      }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* 2. Deep Personality Report (Main Report Front-and-Center!) */}
        <div className="glass p-6 md:p-8 space-y-8">
          <div className="flex items-center gap-2 border-b border-white/10 pb-4">
            <Sparkles className="w-5 h-5" style={{ color: campColor }} />
            <h2 className="text-xl font-bold">深度性格解析报告</h2>
          </div>

          <div>
            <h3 className="text-base font-bold text-white mb-3">性格底色与思维模式</h3>
            <p className="text-sm md:text-base text-gray-300 leading-relaxed">{report.overview}</p>
          </div>

          <div className="p-5 rounded-2xl bg-white/5 border border-white/10 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Sliders className="w-4 h-4" style={{ color: campColor }} />
              <span>维度能量倾向个性化解读</span>
            </div>
            <div className="space-y-2.5">
              {dimensionNotes.map((note, idx) => (
                <p key={idx} className="text-xs md:text-sm text-gray-300 leading-relaxed">
                  {note}
                </p>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-5 rounded-2xl bg-emerald-500/5 border border-emerald-500/20">
              <div className="flex items-center gap-2 text-base font-bold text-emerald-300 mb-4">
                <CheckCircle2 className="w-5 h-5" />
                <span>核心优势</span>
              </div>
              <ul className="space-y-2.5 text-sm text-gray-300">
                {report.strengths.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2 leading-relaxed">
                    <span className="text-emerald-400 mt-1">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-5 rounded-2xl bg-amber-500/5 border border-amber-500/20">
              <div className="flex items-center gap-2 text-base font-bold text-amber-300 mb-4">
                <AlertTriangle className="w-5 h-5" />
                <span>潜在盲点与成长建议</span>
              </div>
              <ul className="space-y-2.5 text-sm text-gray-300">
                {report.blindspots.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2 leading-relaxed">
                    <span className="text-amber-400 mt-1">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-5 rounded-2xl bg-white/5 border border-white/10 space-y-3">
              <div className="flex items-center gap-2 text-base font-bold text-white">
                <Briefcase className="w-5 h-5" style={{ color: campColor }} />
                <span>职场与学业适配方向</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {report.career.fields.map((f) => (
                  <span
                    key={f}
                    className="text-xs px-2.5 py-1 rounded-full bg-white/8 text-gray-200 border border-white/10"
                  >
                    {f}
                  </span>
                ))}
              </div>
              <p className="text-xs md:text-sm text-gray-300 leading-relaxed">
                <strong className="text-white">团队角色：</strong>
                {report.career.teamRole}
              </p>
              <p className="text-xs md:text-sm text-gray-300 leading-relaxed">
                <strong className="text-white">发展建议：</strong>
                {report.career.growthPath}
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-white/5 border border-white/10 space-y-3">
              <div className="flex items-center gap-2 text-base font-bold text-white">
                <Heart className="w-5 h-5" style={{ color: campColor }} />
                <span>人际与情感相处模式</span>
              </div>
              <p className="text-xs md:text-sm text-gray-300 leading-relaxed">
                <strong className="text-white">社交舒适区：</strong>
                {report.relationships.socialZone}
              </p>
              <p className="text-xs md:text-sm text-gray-300 leading-relaxed">
                <strong className="text-white">理想搭档 / 伴侣：</strong>
                {report.relationships.idealPartner}
              </p>
            </div>
          </div>
        </div>

        {/* 3. 64-Type Subtype Deep Dive Card */}
        {mode === '64' && (
          <div
            className="glass p-6 md:p-8 space-y-6 border"
            style={{ borderColor: `${comboReport.color}40` }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5" style={{ color: comboReport.color }} />
                <h2 className="text-xl font-bold">子维度深度解读（A/O & H/C）</h2>
              </div>
              <span
                className="text-xs font-semibold px-3 py-1 rounded-full border"
                style={{
                  backgroundColor: `${comboReport.color}20`,
                  color: comboReport.color,
                  borderColor: `${comboReport.color}45`,
                }}
              >
                {comboReport.title}
              </span>
            </div>

            <p className="text-sm md:text-base text-gray-300 leading-relaxed">{comboReport.summary}</p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold" style={{ color: aoReport.color }}>
                    {aoReport.code} · {aoReport.name}
                  </span>
                  <span className="text-xs text-gray-400">{aoReport.tagline}</span>
                </div>
                <p className="text-xs md:text-sm text-gray-300 leading-relaxed">{aoReport.description}</p>
                <p className="text-xs text-gray-400 pt-1 border-t border-white/8">💡 {aoReport.tip}</p>
              </div>

              <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold" style={{ color: hcReport.color }}>
                    {hcReport.code} · {hcReport.name}
                  </span>
                  <span className="text-xs text-gray-400">{hcReport.tagline}</span>
                </div>
                <p className="text-xs md:text-sm text-gray-300 leading-relaxed">{hcReport.description}</p>
                <p className="text-xs text-gray-400 pt-1 border-t border-white/8">💡 {hcReport.tip}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs md:text-sm text-gray-300">
              <div className="p-4 rounded-xl bg-white/[0.03] border border-white/8">
                <div className="font-semibold text-white mb-1.5">职场风格微调</div>
                <p className="leading-relaxed">{comboReport.workStyle}</p>
              </div>
              <div className="p-4 rounded-xl bg-white/[0.03] border border-white/8">
                <div className="font-semibold text-white mb-1.5">情绪内耗与社交建议</div>
                <p className="leading-relaxed">{comboReport.advice}</p>
              </div>
            </div>
          </div>
        )}

        {/* 4. Jung 8 Cognitive Functions */}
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

        {/* Personality Compatibility Map */}
        <div className="glass p-6 md:p-8 space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5" style={{ color: campColor }} />
              <h2 className="text-xl font-bold">人格匹配图谱</h2>
            </div>
            <span className="text-xs text-gray-400">点击任意人格卡片查看双人详细相处攻略</span>
          </div>

          {/* Top 3 Best */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-emerald-300">
              <Flame className="w-4 h-4" />
              <span>Top 3 最匹配人格 · 灵魂共振</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {compatibility.top3Best.map((item, idx) => (
                <button
                  key={item.targetCode}
                  type="button"
                  onClick={() => setSelectedMatch(item)}
                  className="text-left p-4 rounded-2xl bg-emerald-500/8 hover:bg-emerald-500/14 border border-emerald-500/25 transition-all hover:-translate-y-1 flex flex-col items-center gap-2 relative overflow-hidden"
                >
                  <span className="absolute top-2.5 left-3 text-[11px] font-mono text-emerald-300/80">
                    #{idx + 1}
                  </span>
                  <span className={`absolute top-2.5 right-2.5 text-[11px] px-2 py-0.5 rounded-full border ${getScoreBadgeClass(item.score)}`}>
                    {item.score}%
                  </span>
                  <img
                    src={`./avatars/${item.targetCode.toLowerCase()}.svg`}
                    alt={item.targetCode}
                    className="w-20 h-20 object-contain mt-3 drop-shadow-lg"
                  />
                  <div className="text-center">
                    <div className="font-bold text-white tracking-wider">{item.targetCode}</div>
                    <div className="text-xs text-gray-400 mb-1.5">{item.targetName}</div>
                    <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200">
                      {item.label}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Top 3 Worst */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-rose-300">
              <ShieldAlert className="w-4 h-4" />
              <span>Top 3 最不匹配人格 · 磨合挑战</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {compatibility.top3Worst.map((item) => (
                <button
                  key={item.targetCode}
                  type="button"
                  onClick={() => setSelectedMatch(item)}
                  className="text-left p-4 rounded-2xl bg-rose-500/6 hover:bg-rose-500/12 border border-rose-500/20 transition-all hover:-translate-y-1 flex flex-col items-center gap-2 relative overflow-hidden"
                >
                  <span className={`absolute top-2.5 right-2.5 text-[11px] px-2 py-0.5 rounded-full border ${getScoreBadgeClass(item.score)}`}>
                    {item.score}%
                  </span>
                  <img
                    src={`./avatars/${item.targetCode.toLowerCase()}.svg`}
                    alt={item.targetCode}
                    className="w-20 h-20 object-contain mt-3 drop-shadow-lg"
                  />
                  <div className="text-center">
                    <div className="font-bold text-white tracking-wider">{item.targetCode}</div>
                    <div className="text-xs text-gray-400 mb-1.5">{item.targetName}</div>
                    <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-200">
                      {item.label}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* All 16 Matrix */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-white">全部 16 型匹配关系矩阵</h3>
              <div className="inline-flex p-1 rounded-full bg-white/6 border border-white/10">
                {(
                  [
                    ['all', '全部'],
                    ['high', '高契合'],
                    ['challenge', '需磨合'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setCompatFilter(key)}
                    className={`px-3 py-1 rounded-full text-xs transition-colors ${
                      compatFilter === key
                        ? 'bg-white/15 text-white font-medium'
                        : 'text-gray-400 hover:text-gray-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {filteredMatches.map((item) => (
                <button
                  key={item.targetCode}
                  type="button"
                  onClick={() => setSelectedMatch(item)}
                  className="p-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 transition-all flex items-center gap-3 text-left"
                >
                  <img
                    src={`./avatars/${item.targetCode.toLowerCase()}.svg`}
                    alt={item.targetCode}
                    className="w-11 h-11 object-contain shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-bold text-sm text-white">{item.targetCode}</span>
                      <span className="font-mono text-xs text-gray-300">{item.score}%</span>
                    </div>
                    <div className="text-[11px] text-gray-400 truncate">{item.label}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Actions */}
        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          <button
            onClick={() => {
              localStorage.removeItem(STORAGE_KEY)
              navigate('/test')
            }}
            className="inline-flex items-center gap-2 px-6 py-3 glass text-sm font-medium text-gray-200 hover:text-white hover:bg-white/10 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            重新测试
          </button>
          <button
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 px-6 py-3 glass text-sm font-medium text-gray-200 hover:text-white hover:bg-white/10 transition-colors"
          >
            <Home className="w-4 h-4" />
            返回首页图鉴
          </button>
        </div>
      </div>

      {/* Dual Compatibility Detail Modal — Wide Bento Grid */}
      {selectedMatch && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-3 sm:p-6"
          onClick={() => setSelectedMatch(null)}
        >
          <div
            className="glass-strong w-full max-w-5xl p-5 sm:p-7 md:p-8 relative shadow-2xl border border-white/15 space-y-5 max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedMatch(null)}
              className="absolute top-4 right-4 p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
              aria-label="关闭（ESC）"
              title="关闭（ESC）"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Title */}
            <div className="flex flex-wrap items-center gap-3 pr-10 border-b border-white/10 pb-3">
              <Users className="w-5 h-5" style={{ color: campColor }} />
              <h3 className="text-lg md:text-xl font-bold text-white">双人深度匹配报告</h3>
              <span
                className={`text-xs px-3 py-0.5 rounded-full border ${getScoreBadgeClass(
                  selectedMatch.score
                )}`}
              >
                {selectedMatch.label}
              </span>
            </div>

            {/* Hero Overview: Horizontal Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center bg-white/[0.03] border border-white/10 rounded-2xl p-5">
              {/* Left: Dual Avatars + Center Score */}
              <div className="lg:col-span-5 flex items-center justify-around gap-3">
                <div className="flex flex-col items-center">
                  <img
                    src={`./avatars/${personality.code.toLowerCase()}.svg`}
                    alt={personality.code}
                    className="w-20 h-20 md:w-24 md:h-24 object-contain drop-shadow-xl"
                  />
                  <span className="font-bold text-sm md:text-base mt-1.5" style={{ color: campColor }}>
                    {fullType}
                  </span>
                  <span className="text-xs text-gray-400">{personality.name_cn}</span>
                </div>

                <div className="flex flex-col items-center gap-1">
                  <Heart className="w-6 h-6 text-rose-400" />
                  <span className="font-mono text-3xl md:text-4xl font-extrabold tracking-tight text-white">
                    {selectedMatch.score}%
                  </span>
                  <span className="text-[11px] text-gray-400">综合契合度</span>
                </div>

                <div className="flex flex-col items-center">
                  <img
                    src={`./avatars/${selectedMatch.targetCode.toLowerCase()}.svg`}
                    alt={selectedMatch.targetCode}
                    className="w-20 h-20 md:w-24 md:h-24 object-contain drop-shadow-xl"
                  />
                  <span className="font-bold text-sm md:text-base mt-1.5" style={{ color: selectedMatch.campColor }}>
                    {selectedMatch.targetCode}
                  </span>
                  <span className="text-xs text-gray-400">{selectedMatch.targetName}</span>
                </div>
              </div>

              {/* Right: One-liner + 3 Sub-score Bars */}
              <div className="lg:col-span-7 space-y-4">
                <p className="text-sm md:text-base italic text-gray-200 bg-white/[0.04] border border-white/10 rounded-xl px-4 py-3 leading-relaxed">
                  💞「{selectedMatch.oneLiner}」
                </p>

                <div className="space-y-2.5">
                  {[
                    { label: '恋爱 / 情感契合度', value: selectedMatch.subScores.romance, color: '#f43f5e' },
                    { label: '日常沟通顺畅度', value: selectedMatch.subScores.communication, color: '#38bdf8' },
                    { label: '工作 / 学业搭档度', value: selectedMatch.subScores.work, color: '#10b981' },
                  ].map((bar) => (
                    <div key={bar.label} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-gray-300">{bar.label}</span>
                        <span className="font-mono font-bold text-white">{bar.value}%</span>
                      </div>
                      <div className="h-2.5 w-full bg-white/10 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{ width: `${bar.value}%`, backgroundColor: bar.color }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 2×2 Bento Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Top-Left: Highlights (Emerald) */}
              <div className="p-5 rounded-2xl bg-emerald-500/8 border border-emerald-500/25 space-y-3">
                <div className="font-bold text-emerald-300 flex items-center gap-2 text-base">
                  <Sparkles className="w-5 h-5" />
                  <span>相处亮点与互补优势</span>
                </div>
                <ul className="space-y-2.5 text-xs md:text-sm text-gray-200 leading-relaxed">
                  {selectedMatch.highlights.map((h, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-emerald-400 mt-1 shrink-0">•</span>
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Top-Right: Frictions (Amber) */}
              <div className="p-5 rounded-2xl bg-amber-500/8 border border-amber-500/25 space-y-3">
                <div className="font-bold text-amber-300 flex items-center gap-2 text-base">
                  <AlertTriangle className="w-5 h-5" />
                  <span>潜在摩擦与典型吵架剧本</span>
                </div>
                <ul className="space-y-2.5 text-xs md:text-sm text-gray-200 leading-relaxed">
                  {selectedMatch.frictions.map((f, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-amber-400 mt-1 shrink-0">•</span>
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Bottom-Left: Advice & Tags (Sky / Indigo) */}
              <div className="p-5 rounded-2xl bg-sky-500/8 border border-sky-500/25 space-y-3">
                <div className="font-bold text-sky-300 flex items-center gap-2 text-base">
                  <Sliders className="w-5 h-5" />
                  <span>分角色升级攻略与避坑金句</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {selectedMatch.advice.tags.map((tag) => (
                    <span
                      key={tag}
                      className="text-xs px-2.5 py-1 rounded-full bg-sky-500/15 text-sky-200 border border-sky-500/30"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
                <div className="space-y-2 text-xs md:text-sm text-gray-200 leading-relaxed">
                  <p>
                    <strong className="text-white">给 {fullType} 的建议：</strong>
                    {selectedMatch.advice.forMe}
                  </p>
                  <p>
                    <strong className="text-white">给 {selectedMatch.targetCode} 的建议：</strong>
                    {selectedMatch.advice.forTarget}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-white/[0.05] border-l-2 border-sky-400 text-xs md:text-sm text-gray-200 leading-relaxed">
                  <span className="font-semibold text-white">💬 沟通避坑金句：</span>
                  {selectedMatch.advice.goldenQuote}
                </div>
              </div>

              {/* Bottom-Right: 64-Type Subtype Guide (Pink / Cyan) */}
              <div className="p-5 rounded-2xl bg-fuchsia-500/8 border border-fuchsia-500/25 space-y-3">
                <div className="font-bold text-fuchsia-300 flex items-center gap-2 text-base">
                  <Layers className="w-5 h-5" />
                  <span>64 型子维度互动指南（A/O & H/C）</span>
                </div>
                <div className="space-y-3 text-xs md:text-sm text-gray-200 leading-relaxed">
                  <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10">
                    <div className="font-semibold text-cyan-300 mb-1">⏱ 行动节奏匹配（A/O）</div>
                    <p>{selectedMatch.subtypeGuide.actionRhythm}</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10">
                    <div className="font-semibold text-pink-300 mb-1">🌡 社交温度匹配（H/C）</div>
                    <p>{selectedMatch.subtypeGuide.socialTemp}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Full-Width Bottom Card: 3 Scenarios */}
            <div className="p-5 rounded-2xl bg-white/[0.04] border border-white/12 space-y-3">
              <div className="font-bold text-white flex items-center gap-2 text-base">
                <Users className="w-5 h-5" style={{ color: campColor }} />
                <span>恋爱 / 友情 / 合作 三大场景速查</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs md:text-sm text-gray-200 leading-relaxed">
                <div className="p-4 rounded-xl bg-rose-500/8 border border-rose-500/20">
                  <div className="font-semibold text-rose-300 mb-1.5">💖 恋人模式</div>
                  <p>{selectedMatch.scenarios.romance}</p>
                </div>
                <div className="p-4 rounded-xl bg-sky-500/8 border border-sky-500/20">
                  <div className="font-semibold text-sky-300 mb-1.5">🤝 室友 / 死党</div>
                  <p>{selectedMatch.scenarios.friendship}</p>
                </div>
                <div className="p-4 rounded-xl bg-emerald-500/8 border border-emerald-500/20">
                  <div className="font-semibold text-emerald-300 mb-1.5">🚀 项目搭档</div>
                  <p>{selectedMatch.scenarios.work}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
