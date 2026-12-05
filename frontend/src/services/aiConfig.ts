export interface AIConfig {
  baseUrl: string
  apiKey: string
  model: string
}

const AI_CONFIG_STORAGE_KEY = 'mbti_ai_config'

export const DEFAULT_AI_CONFIG: AIConfig = {
  baseUrl: 'https://model.jsnu.edu.cn/v1',
  apiKey: import.meta.env.VITE_DEFAULT_API_KEY || '',
  model: 'deepseek-v4-flash',
}

export function getAIConfig(): AIConfig {
  try {
    const raw = localStorage.getItem(AI_CONFIG_STORAGE_KEY)
    if (!raw) return { ...DEFAULT_AI_CONFIG }
    const parsed = JSON.parse(raw) as Partial<AIConfig>
    return {
      baseUrl: parsed.baseUrl?.trim() || DEFAULT_AI_CONFIG.baseUrl,
      apiKey: parsed.apiKey !== undefined ? parsed.apiKey : DEFAULT_AI_CONFIG.apiKey,
      model: parsed.model?.trim() || DEFAULT_AI_CONFIG.model,
    }
  } catch {
    return { ...DEFAULT_AI_CONFIG }
  }
}

export function saveAIConfig(config: AIConfig): AIConfig {
  const normalized: AIConfig = {
    baseUrl: config.baseUrl.trim() || DEFAULT_AI_CONFIG.baseUrl,
    apiKey: config.apiKey.trim(),
    model: config.model.trim() || DEFAULT_AI_CONFIG.model,
  }
  localStorage.setItem(AI_CONFIG_STORAGE_KEY, JSON.stringify(normalized))
  return normalized
}

export function resetAIConfig(): AIConfig {
  localStorage.removeItem(AI_CONFIG_STORAGE_KEY)
  return { ...DEFAULT_AI_CONFIG }
}
