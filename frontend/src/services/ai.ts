import { getAIConfig } from './aiConfig'

export interface ScoresPayload {
  EI: number
  SN: number
  TF: number
  JP: number
  AT: number
}

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

interface StreamOptions {
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>
  onChunk: (text: string) => void
  signal?: AbortSignal
}

function formatAIError(err: unknown, status?: number): string {
  if (status === 401 || status === 403) {
    return 'API Key 无效或没有权限（HTTP ' + status + '）。请点击右上角「AI 接口设置」检查您的 API Key。'
  }
  if (status === 404) {
    return '接口地址或模型名称有误（HTTP 404）。请点击「AI 接口设置」检查 Base URL 与 Model Name。'
  }
  if (status === 429) {
    return '请求过于频繁或账户额度已耗尽（HTTP 429），请稍后再试或更换 API Key。'
  }
  if (status && status >= 500) {
    return `模型服务暂时不可用（HTTP ${status}），请稍后重试。`
  }

  const msg = err instanceof Error ? err.message : String(err)
  if (err instanceof TypeError || /failed to fetch|networkerror|load failed/i.test(msg)) {
    return (
      '网络请求失败：可能受到浏览器跨域（CORS）限制、网络断开，或当前接口仅限特定网络（如校园网）访问。' +
      '请点击右上角「AI 接口设置」检查 Base URL，或更换支持浏览器跨域访问的公共模型接口（如 DeepSeek 官方 https://api.deepseek.com/v1 或硅基流动 https://api.siliconflow.cn/v1）。'
    )
  }
  return `请求失败：${msg}`
}

async function streamChatCompletion({ messages, onChunk, signal }: StreamOptions): Promise<void> {
  const config = getAIConfig()

  if (!config.apiKey) {
    throw new Error('尚未配置 API Key。请点击右上角「AI 接口设置」填写您的模型 API Key 后再试。')
  }

  const endpoint = `${config.baseUrl.replace(/\/+$/, '')}/chat/completions`

  let res: Response
  try {
    res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        messages,
        stream: true,
      }),
      signal,
    })
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') return
    throw new Error(formatAIError(err))
  }

  if (!res.ok) {
    let detail = ''
    try {
      const errJson = await res.json()
      detail = errJson?.error?.message || ''
    } catch {
      // ignore non-json error body
    }
    const baseMsg = formatAIError(new Error(detail || res.statusText), res.status)
    throw new Error(detail ? `${baseMsg}（${detail}）` : baseMsg)
  }

  if (!res.body) {
    throw new Error('模型接口未返回流式数据体，请检查接口兼容性。')
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder('utf-8')
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''

    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed || !trimmed.startsWith('data:')) continue
      const dataStr = trimmed.slice(5).trim()
      if (dataStr === '[DONE]') return

      try {
        const parsed = JSON.parse(dataStr)
        const content = parsed?.choices?.[0]?.delta?.content
        if (typeof content === 'string' && content.length > 0) {
          onChunk(content)
        }
      } catch {
        // Ignore partial or non-JSON SSE lines
      }
    }
  }
}

export async function streamAIReport(params: {
  scores: ScoresPayload
  type: string
  typeName: string
  onChunk: (text: string) => void
  signal?: AbortSignal
}): Promise<void> {
  const { scores, type, typeName, onChunk, signal } = params

  const systemPrompt =
    '你是一位专业的MBTI人格分析专家，拥有心理学和认知科学背景。' +
    '请根据用户的MBTI类型和各维度得分，用中文Markdown格式撰写一份深度、结构化的性格分析报告。' +
    '报告必须包含以下章节：\n' +
    '1. ## 核心性格画像\n' +
    '2. ## 认知功能深度解析\n' +
    '3. ## 学业与职业发展建议\n' +
    '4. ## 人际关系与协作盲区\n' +
    '5. ## 情绪管理与成长建议\n\n' +
    '请确保分析具有个性化深度，结合具体维度得分进行差异化解读，' +
    '避免空泛的通用描述。语言温暖专业，适当使用比喻和案例。'

  const userContent =
    `我的MBTI类型是 **${type}**（${typeName}），各维度得分如下：\n` +
    `- E/I 外向倾向: ${scores.EI}%\n` +
    `- S/N 直觉倾向: ${scores.SN}%\n` +
    `- T/F 理智倾向: ${scores.TF}%\n` +
    `- J/P 计划倾向: ${scores.JP}%\n` +
    `- A/T 坚决倾向: ${scores.AT}%\n\n` +
    '请为我生成深度性格分析报告。'

  await streamChatCompletion({
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userContent },
    ],
    onChunk,
    signal,
  })
}

export async function streamAIChat(params: {
  message: string
  scores: ScoresPayload
  type: string
  history: ChatMessage[]
  onChunk: (text: string) => void
  signal?: AbortSignal
}): Promise<void> {
  const { message, scores, type, history, onChunk, signal } = params

  const systemPrompt =
    `你是一位贴心的性格教练。用户的MBTI类型是 ${type}，` +
    `各维度得分为 EI=${scores.EI}%, SN=${scores.SN}%, ` +
    `TF=${scores.TF}%, JP=${scores.JP}%, AT=${scores.AT}%。\n` +
    '请根据用户的性格特点，用中文回答他们的追问，给出具体的、个性化的建议。' +
    '回答要实用、有温度，可以结合案例说明。'

  const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
    { role: 'system', content: systemPrompt },
    ...history.map((m) => ({ role: m.role, content: m.content })),
    { role: 'user', content: message },
  ]

  await streamChatCompletion({ messages, onChunk, signal })
}
