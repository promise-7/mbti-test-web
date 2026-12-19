import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Brain, Sparkles, Users, Shield, Compass, ArrowRight, Zap } from 'lucide-react'

const MODE_STORAGE_KEY = 'mbti_mode'

const camps = [
  {
    name: '分析家',
    nameEn: 'Analysts',
    color: '#88619A',
    icon: Brain,
    types: ['INTJ', 'INTP', 'ENTJ', 'ENTP'],
    desc: '理性思考，战略规划',
  },
  {
    name: '外交家',
    nameEn: 'Diplomats',
    color: '#33A474',
    icon: Users,
    types: ['INFJ', 'INFP', 'ENFJ', 'ENFP'],
    desc: '共情理解，价值引领',
  },
  {
    name: '守护者',
    nameEn: 'Sentinels',
    color: '#4298B4',
    icon: Shield,
    types: ['ISTJ', 'ISFJ', 'ESTJ', 'ESFJ'],
    desc: '可靠务实，坚守秩序',
  },
  {
    name: '探险家',
    nameEn: 'Explorers',
    color: '#E4AE3A',
    icon: Compass,
    types: ['ISTP', 'ISFP', 'ESTP', 'ESFP'],
    desc: '灵活大胆，享受当下',
  },
]

export default function HomePage() {
  const navigate = useNavigate()
  const [mode, setMode] = useState<'16' | '64'>(() => {
    try {
      const saved = localStorage.getItem(MODE_STORAGE_KEY)
      return saved === '16' ? '16' : '64'
    } catch {
      return '64'
    }
  })

  const handleModeChange = (next: '16' | '64') => {
    setMode(next)
    try {
      localStorage.setItem(MODE_STORAGE_KEY, next)
    } catch {
      // ignore storage errors
    }
  }

  const handleStart = () => {
    try {
      localStorage.setItem(MODE_STORAGE_KEY, mode)
    } catch {
      // ignore storage errors
    }
    navigate('/test')
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Background */}
      <div className="fixed inset-0 bg-gradient-to-br from-gray-950 via-indigo-950/40 to-gray-950" />
      <div className="fixed inset-0">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-500/8 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/8 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 max-w-5xl mx-auto px-4 py-12 md:py-20">
        {/* Hero */}
        <div className="text-center mb-16 md:mb-24">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 glass text-sm text-indigo-300 mb-8">
            <Sparkles className="w-4 h-4" />
            <span>基于荣格认知功能理论 · 50题深度测评</span>
          </div>

          <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold mb-6 tracking-tight">
            <span className="bg-gradient-to-r from-white via-indigo-200 to-purple-200 bg-clip-text text-transparent">
              MBTI 深度性格测评
            </span>
          </h1>

          <p className="text-lg md:text-xl text-gray-400 max-w-2xl mx-auto mb-4 leading-relaxed">
            探索你的 16 型人格密码，解锁认知功能图谱
          </p>
          <p className="text-sm text-gray-500 max-w-xl mx-auto mb-8">
            支持经典 16 型与新版 64 型切换 · 荣格八维认知雷达图 · 16×16 人格匹配图谱
          </p>

          {/* Segmented Control: 16 vs 64 Mode */}
          <div className="flex flex-col items-center mb-8">
            <div className="inline-flex p-1.5 rounded-full bg-white/6 border border-white/12 backdrop-blur-xl shadow-lg">
              <button
                type="button"
                onClick={() => handleModeChange('16')}
                className={`px-5 py-2 rounded-full text-sm font-medium transition-all duration-200 ${
                  mode === '16'
                    ? 'bg-white/15 text-white shadow-sm'
                    : 'text-gray-400 hover:text-gray-200'
                }`}
              >
                经典 16 型
              </button>
              <button
                type="button"
                onClick={() => handleModeChange('64')}
                className={`px-5 py-2 rounded-full text-sm font-medium transition-all duration-200 flex items-center gap-1.5 ${
                  mode === '64'
                    ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md shadow-indigo-500/25'
                    : 'text-gray-400 hover:text-gray-200'
                }`}
              >
                <span>新版 64 型</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-white/20 text-white leading-none">
                  推荐
                </span>
              </button>
            </div>
            <p className="text-xs text-gray-500 mt-3 tracking-wide">
              A果断 / O纠结 · H温暖 / C高冷
            </p>
          </div>

          <button
            onClick={handleStart}
            className="group inline-flex items-center gap-3 px-10 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 rounded-full text-lg font-semibold transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-indigo-500/25 active:scale-95"
          >
            <Zap className="w-5 h-5" />
            开始测评
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>

        {/* Camp Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
          {camps.map((camp) => {
            const Icon = camp.icon
            return (
              <div
                key={camp.nameEn}
                className="glass group hover:bg-white/8 transition-all duration-300 hover:-translate-y-1 p-6"
              >
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center mb-4 transition-transform group-hover:scale-110"
                  style={{ backgroundColor: camp.color + '20' }}
                >
                  <Icon className="w-6 h-6" style={{ color: camp.color }} />
                </div>
                <h3 className="text-lg font-semibold mb-1" style={{ color: camp.color }}>
                  {camp.name}
                </h3>
                <p className="text-xs text-gray-500 mb-3">{camp.nameEn}</p>
                <p className="text-sm text-gray-400 mb-4">{camp.desc}</p>
                <div className="flex flex-wrap gap-1.5">
                  {camp.types.map((t) => (
                    <span
                      key={t}
                      className="text-xs px-2 py-0.5 rounded-md font-mono"
                      style={{
                        backgroundColor: camp.color + '15',
                        color: camp.color,
                      }}
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            )
          })}
        </div>

        {/* Footer */}
        <div className="text-center mt-16 text-xs text-gray-600">
          <p>本测评仅供自我探索参考，不构成心理诊断依据</p>
        </div>
      </div>
    </div>
  )
}
