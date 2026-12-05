import { useState, useEffect } from 'react'
import { X, Settings, Eye, EyeOff, RotateCcw, Check } from 'lucide-react'
import {
  getAIConfig,
  saveAIConfig,
  resetAIConfig,
  DEFAULT_AI_CONFIG,
  type AIConfig,
} from '../services/aiConfig'

interface AISettingsModalProps {
  open: boolean
  onClose: () => void
  onSaved?: (config: AIConfig) => void
  accentColor?: string
}

const PRESETS = [
  {
    label: '江苏师大模型广场',
    baseUrl: 'https://model.jsnu.edu.cn/v1',
    model: 'deepseek-v4-flash',
  },
  {
    label: 'DeepSeek 官方',
    baseUrl: 'https://api.deepseek.com/v1',
    model: 'deepseek-chat',
  },
  {
    label: '硅基流动 SiliconFlow',
    baseUrl: 'https://api.siliconflow.cn/v1',
    model: 'deepseek-ai/DeepSeek-V3',
  },
]

export default function AISettingsModal({
  open,
  onClose,
  onSaved,
  accentColor = '#6366f1',
}: AISettingsModalProps) {
  const [baseUrl, setBaseUrl] = useState(DEFAULT_AI_CONFIG.baseUrl)
  const [apiKey, setApiKey] = useState('')
  const [model, setModel] = useState(DEFAULT_AI_CONFIG.model)
  const [showKey, setShowKey] = useState(false)
  const [savedTip, setSavedTip] = useState(false)

  useEffect(() => {
    if (open) {
      const cfg = getAIConfig()
      setBaseUrl(cfg.baseUrl)
      setApiKey(cfg.apiKey)
      setModel(cfg.model)
      setSavedTip(false)
    }
  }, [open])

  if (!open) return null

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    const saved = saveAIConfig({ baseUrl, apiKey, model })
    setSavedTip(true)
    onSaved?.(saved)
    setTimeout(() => {
      onClose()
    }, 350)
  }

  const handleReset = () => {
    const def = resetAIConfig()
    setBaseUrl(def.baseUrl)
    setApiKey(def.apiKey)
    setModel(def.model)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4">
      <div className="glass-strong w-full max-w-lg p-6 md:p-7 relative shadow-2xl border border-white/15">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
          aria-label="关闭"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5 mb-2">
          <Settings className="w-5 h-5" style={{ color: accentColor }} />
          <h3 className="text-lg font-bold text-white">AI 接口设置</h3>
        </div>
        <p className="text-xs text-gray-400 mb-5 leading-relaxed">
          配置仅保存在当前浏览器的本地存储（localStorage）中，不会上传至任何第三方服务器。
        </p>

        {/* Quick Presets */}
        <div className="mb-5">
          <div className="text-xs text-gray-400 mb-2">快速填入常用兼容接口：</div>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setBaseUrl(p.baseUrl)
                  setModel(p.model)
                }}
                className="text-xs px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/12 border border-white/10 text-gray-300 transition-colors"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1.5">Base URL</label>
            <input
              type="url"
              required
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="https://model.jsnu.edu.cn/v1"
              className="w-full bg-white/5 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-white/40"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1.5">API Key</label>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="sk-..."
                className="w-full bg-white/5 border border-white/15 rounded-xl px-3.5 py-2.5 pr-10 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-white/40"
              />
              <button
                type="button"
                onClick={() => setShowKey((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                aria-label={showKey ? '隐藏 Key' : '显示 Key'}
              >
                {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1.5">Model Name</label>
            <input
              type="text"
              required
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="deepseek-v4-flash"
              className="w-full bg-white/5 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-white/40"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-white px-3 py-2 rounded-lg hover:bg-white/5 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              恢复默认
            </button>

            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white transition-all hover:opacity-90"
              style={{ backgroundColor: accentColor }}
            >
              {savedTip ? (
                <>
                  <Check className="w-4 h-4" />
                  已保存
                </>
              ) : (
                '保存配置'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
