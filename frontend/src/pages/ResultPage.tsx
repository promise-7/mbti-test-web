import { useState, useMemo } from 'react'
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
} from 'lucide-react'
import questions from '../data/questions.json'
import personalities from '../data/personalities.json'
import { MBTI_REPORTS, buildDimensionAdjustmentText } from '../data/mbtiReports'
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
  const [posterLoading, setPosterLoading] = useState(false)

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

    const subtype: 'A' | 'T' = pctA >= 50 ? 'A' : 'T'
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

    const report = MBTI_REPORTS[code4] || MBTI_REPORTS.INTJ
    const dimensionNotes = buildDimensionAdjustmentText(backendScores, subtype)

    return {
      code4,
      subtype,
      fullType,
      personality,
      dimensions,
      backendScores,
      jungFunctions,
      report,
      dimensionNotes,
    }
  }, [answers])

  const { fullType, personality, dimensions, backendScores, jungFunctions, report, dimensionNotes } = analysis
  const campColor = personality.campColor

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
              <div
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium mb-3"
                style={{ backgroundColor: `${campColor}25`, color: campColor }}
              >
                <Award className="w-3.5 h-3.5" />
                <span>{analysis.subtype === 'A' ? '坚决型 (-A)' : '动荡型 (-T)'}</span>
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

        {/* Deep Personality Report (100% Local & Instant) */}
        <div className="glass p-6 md:p-8 space-y-8">
          <div className="flex items-center gap-2 border-b border-white/10 pb-4">
            <Sparkles className="w-5 h-5" style={{ color: campColor }} />
            <h2 className="text-xl font-bold">深度性格解析报告</h2>
          </div>

          {/* Overview */}
          <div>
            <h3 className="text-base font-bold text-white mb-3">性格底色与思维模式</h3>
            <p className="text-sm md:text-base text-gray-300 leading-relaxed">{report.overview}</p>
          </div>

          {/* Dynamic Dimension Adjustments */}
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

          {/* Strengths & Blindspots */}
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

          {/* Career & Relationships */}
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
    </div>
  )
}
