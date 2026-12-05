import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Brain, Sparkles, Users, Shield, Compass, ArrowRight, Zap, Settings } from 'lucide-react'
import AISettingsModal from '../components/AISettingsModal'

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
  const [settingsOpen, setSettingsOpen] = useState(false)

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Top-right AI Settings button */}
      <div className="relative z-20 max-w-5xl mx-auto px-4 pt-5 flex justify-end">
        <button
          onClick={() => setSettingsOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 glass text-xs md:text-sm text-gray-300 hover:text-white hover:bg-white/10 transition-colors"
        >
          <Settings className="w-4 h-4 text-indigo-400" />
          AI 接口设置
        </button>
      </div>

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
          <p className="text-sm text-gray-500 max-w-xl mx-auto mb-12">
            包含 A/T 人格亚型分析 · AI 个性化深度解读 · 荣格八维认知雷达图
          </p>

          <button
            onClick={() => navigate('/test')}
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

      <AISettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  )
}
