import personalities from './personalities.json'
import type { AOPole, HCPole } from './subtypeReports'

export interface CompatibilityResult {
  targetCode: string
  targetName: string
  campColor: string
  score: number
  label: '灵魂伴侣' | '黄金搭档' | '互补挚友' | '镜像同频' | '思维碰撞' | '磨合挑战'
  highlights: string
  friction: string
  advice: string
  subtypeTip?: string
}

interface PersonalityLite {
  code: string
  name_cn: string
  camp: string
  campColor: string
  cognitiveStack: string[]
}

const pList = personalities as PersonalityLite[]

function oppositeAttitude(fn: string): string {
  const base = fn[0]
  const att = fn[1] === 'i' ? 'e' : 'i'
  return `${base}${att}`
}

function getBaseFn(fn: string): string {
  return fn[0]
}

function computeScore(a: PersonalityLite, b: PersonalityLite): number {
  if (a.code === b.code) return 86

  const [a1, a2, a3, a4] = a.cognitiveStack
  const [b1, b2, b3, b4] = b.cognitiveStack

  let score = 62

  // 1. Classic Jungian golden pair: opposite attitude on dom & aux (e.g., Ni-Te & Ne-Ti, or Ni-Fe & Ne-Fi)
  if (b1 === oppositeAttitude(a1) && b2 === oppositeAttitude(a2)) score += 30
  // 2. Pedagogic / dual match: my dom matches their aux opposite or same
  if (b1 === oppositeAttitude(a2) && b2 === oppositeAttitude(a1)) score += 26
  // 3. Same dom & aux (mirror/kindred)
  if (b1 === a1 && b2 === a2) score += 20
  if (b1 === a2 && b2 === a1) score += 22

  // 4. Shared middle axis (same perceiving or judging preference)
  if (a.code[1] === b.code[1]) score += 9 // Both N or both S
  if (a.code[2] === b.code[2]) score += 5 // Both T or both F

  // 5. E/I balance bonus
  if (a.code[0] !== b.code[0]) score += 7

  // 6. J/P dynamic: same N + opposite J/P often forms classic spark
  if (a.code[1] === 'N' && b.code[1] === 'N' && a.code[3] !== b.code[3]) score += 8

  // 7. Same base function in dom/aux alignment
  if (getBaseFn(a1) === getBaseFn(b2) || getBaseFn(a2) === getBaseFn(b1)) score += 4

  // 8. Tension penalty: conflicting dominant/inferior or completely opposite axes
  const diffCount =
    (a.code[0] !== b.code[0] ? 1 : 0) +
    (a.code[1] !== b.code[1] ? 1 : 0) +
    (a.code[2] !== b.code[2] ? 1 : 0) +
    (a.code[3] !== b.code[3] ? 1 : 0)

  if (a.code[1] !== b.code[1] && a.code[2] !== b.code[2]) score -= 14
  if (a1 === b4 && a4 === b1) score -= 10
  if (a3 === b1 && a1 === b3) score -= 3
  if (diffCount === 4) score -= 8

  // Deterministic tiny variance so rankings feel crisp and varied
  const hash = (a.code.charCodeAt(0) + b.code.charCodeAt(1) + b.code.charCodeAt(2) * 2 + b.code.charCodeAt(3)) % 5
  score += hash - 2

  return Math.max(38, Math.min(97, Math.round(score)))
}

function getRelationLabel(
  a: PersonalityLite,
  b: PersonalityLite,
  score: number
): CompatibilityResult['label'] {
  if (a.code === b.code) return '镜像同频'
  if (score >= 90) return '灵魂伴侣'
  if (score >= 82) return '黄金搭档'
  if (score >= 73) return '互补挚友'
  if (score >= 60) return '思维碰撞'
  return '磨合挑战'
}

function getHighlights(a: PersonalityLite, b: PersonalityLite, label: CompatibilityResult['label']): string {
  if (a.code === b.code) {
    return `同为 ${a.name_cn}（${a.code}），你们无需过多解释就能秒懂彼此的笑点、底层逻辑与生活节奏，默契感与安全感极高。`
  }
  if (label === '灵魂伴侣') {
    return `${a.code}（${a.name_cn}）与 ${b.code}（${b.name_cn}）在核心认知功能上高度互补却又频率一致：一方提供灵感与方向，一方提供承托与深度，常常产生“终于遇到懂我的人”的强烈共振。`
  }
  if (label === '黄金搭档') {
    return `你们拥有相似的价值底座与互补的行动风格。${a.name_cn}擅长的盲区往往正是${b.name_cn}的舒适区，无论学习合作、创业搭档还是长期相处都非常省力高效。`
  }
  if (label === '互补挚友') {
    return `彼此既能找到共同话题，又能为对方打开全新的观察视角。你们在一起不容易觉得枯燥，能够在相互欣赏中稳定成长。`
  }
  if (label === '思维碰撞') {
    return `你们看问题的切入点颇具差异：一方更偏重当下或逻辑，一方更关注可能或感受。这种反差在头脑风暴或打破信息茧房时往往能激发出意外惊喜。`
  }
  return `虽然初期容易觉得彼此“不在一个频道”，但对方身上恰好藏着你最稀缺的能力拼图。一旦跨越磨合期，彼此能带来极强的成长突破。`
}

function getFriction(a: PersonalityLite, b: PersonalityLite): string {
  const parts: string[] = []
  if (a.code[1] !== b.code[1]) {
    parts.push('一个关注宏观趋势与抽象可能，一个看重具体事实与眼下细节，容易觉得对方“太飘”或“太碎”')
  }
  if (a.code[2] !== b.code[2]) {
    parts.push('面对分歧时，一个习惯直接摆道理讲效率，一个更在意态度温度与情绪感受，容易引发沟通错位')
  }
  if (a.code[3] !== b.code[3]) {
    parts.push('在节奏上容易出现“提前定好计划”与“随性临场发挥”的拉扯，需要对齐关键时间节点')
  }
  if (a.code[0] !== b.code[0] && parts.length === 0) {
    parts.push('社交充电方式不同：一方靠外出互动回血，一方靠安静独处恢复能量，周末安排需要互相体谅')
  }
  if (parts.length === 0) {
    parts.push('因为太过相似，遇到共同盲点（例如拖延、内耗或固执）时容易互相强化而非及时刹车')
  }
  return parts.join('；') + '。'
}

function getAdvice(a: PersonalityLite, b: PersonalityLite, label: CompatibilityResult['label']): string {
  if (a.code === b.code) {
    return '善用这份难得的默契，同时刻意引入一些外部视角或共同挑战新习惯，避免两个人都陷在舒适区里。'
  }
  if (label === '磨合挑战' || label === '思维碰撞') {
    return `把彼此的差异当成“分工优势”而非“挑错理由”：沟通时先复述确认对方的核心诉求，再各自发挥${a.code}与${b.code}的长板。`
  }
  if (a.code[2] !== b.code[2]) {
    return '先处理心情再处理事情：偏理性的一方多加一句肯定与安抚，偏感性的一方直接说出自己最核心的诉求，默契会直线上升。'
  }
  return '保持定期的深度交流与彼此独立的充电空间，把关键节点提前对齐，你们的关系会随着时间越处越稳。'
}

function getSubtypeTip(ao?: AOPole, hc?: HCPole): string | undefined {
  if (!ao || !hc) return undefined
  const aoText =
    ao === 'A'
      ? '你是果断的 A 型，与容易纠结的 O 型伙伴相处时，不妨多分享你的判断锚点并给对方一点决定时间；'
      : '你是思虑周全的 O 型，与果断的 A 型搭档时可多借力对方的行动力建议，减少独自反复权衡；'
  const hcText =
    hc === 'H'
      ? '同时你偏温暖型（H），面对高冷型（C）伙伴时不必把对方的克制解读为冷淡，留出一点空间反而更舒服。'
      : '同时你偏高冷型（C），面对温暖型（H）伙伴时记得偶尔回应一句明确的肯定，对方的安全感会立刻拉满。'
  return aoText + hcText
}

export function getCompatibilityList(
  myCode4: string,
  subtype?: { ao: AOPole; hc: HCPole }
): {
  top3Best: CompatibilityResult[]
  top3Worst: CompatibilityResult[]
  all16: CompatibilityResult[]
} {
  const me = pList.find((p) => p.code === myCode4) || pList[0]
  const subtypeTip = getSubtypeTip(subtype?.ao, subtype?.hc)

  const all16: CompatibilityResult[] = pList
    .map((target) => {
      const score = computeScore(me, target)
      const label = getRelationLabel(me, target, score)
      return {
        targetCode: target.code,
        targetName: target.name_cn,
        campColor: target.campColor,
        score,
        label,
        highlights: getHighlights(me, target, label),
        friction: getFriction(me, target),
        advice: getAdvice(me, target, label),
        subtypeTip,
      }
    })
    .sort((a, b) => b.score - a.score)

  const others = all16.filter((item) => item.targetCode !== myCode4)
  const top3Best = others.slice(0, 3)
  const top3Worst = [...others].slice(-3).reverse()

  return { top3Best, top3Worst, all16 }
}
