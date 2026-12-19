import personalities from './personalities.json'
import type { AOPole, HCPole } from './subtypeReports'

export interface CompatibilitySubScores {
  romance: number
  communication: number
  work: number
}

export interface CompatibilityAdvice {
  tags: string[]
  forMe: string
  forTarget: string
  goldenQuote: string
}

export interface SubtypeGuide {
  actionRhythm: string
  socialTemp: string
}

export interface CompatibilityScenarios {
  romance: string
  friendship: string
  work: string
}

export interface CompatibilityResult {
  targetCode: string
  targetName: string
  campColor: string
  score: number
  subScores: CompatibilitySubScores
  label: '灵魂伴侣' | '黄金搭档' | '互补挚友' | '镜像同频' | '思维碰撞' | '磨合挑战'
  oneLiner: string
  highlights: string[]
  frictions: string[]
  advice: CompatibilityAdvice
  subtypeGuide: SubtypeGuide
  scenarios: CompatibilityScenarios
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

const FN_SHORT: Record<string, string> = {
  Ni: 'Ni 深层洞察',
  Ne: 'Ne 发散脑洞',
  Si: 'Si 经验沉淀',
  Se: 'Se 临场感知',
  Ti: 'Ti 严密逻辑',
  Te: 'Te 目标执行',
  Fi: 'Fi 内在价值',
  Fe: 'Fe 情感共鸣',
}

const FN_ROLE: Record<string, string> = {
  Ni: '提前看穿趋势与终局',
  Ne: '源源不断地撕开新缺口、提供意外灵感',
  Si: '把控细节、记住经验并稳稳守住底盘',
  Se: '在当下迅速反应、直接出手解决眼前问题',
  Ti: '拆解底层原理、找出逻辑漏洞',
  Te: '立规矩、排进度、用结果说话',
  Fi: '守住真诚底线与内心认同感',
  Fe: '照顾氛围温度、把所有人凝聚在一起',
}

function oppositeAttitude(fn: string): string {
  const base = fn[0]
  const att = fn[1] === 'i' ? 'e' : 'i'
  return `${base}${att}`
}

function getBaseFn(fn: string): string {
  return fn[0]
}

function clamp(v: number, min = 38, max = 98): number {
  return Math.max(min, Math.min(max, Math.round(v)))
}

function computeScore(a: PersonalityLite, b: PersonalityLite): number {
  if (a.code === b.code) return 86

  const [a1, a2, a3, a4] = a.cognitiveStack
  const [b1, b2, b3, b4] = b.cognitiveStack

  let score = 62

  if (b1 === oppositeAttitude(a1) && b2 === oppositeAttitude(a2)) score += 30
  if (b1 === oppositeAttitude(a2) && b2 === oppositeAttitude(a1)) score += 26
  if (b1 === a1 && b2 === a2) score += 20
  if (b1 === a2 && b2 === a1) score += 22

  if (a.code[1] === b.code[1]) score += 9
  if (a.code[2] === b.code[2]) score += 5
  if (a.code[0] !== b.code[0]) score += 7
  if (a.code[1] === 'N' && b.code[1] === 'N' && a.code[3] !== b.code[3]) score += 8
  if (getBaseFn(a1) === getBaseFn(b2) || getBaseFn(a2) === getBaseFn(b1)) score += 4

  const diffCount =
    (a.code[0] !== b.code[0] ? 1 : 0) +
    (a.code[1] !== b.code[1] ? 1 : 0) +
    (a.code[2] !== b.code[2] ? 1 : 0) +
    (a.code[3] !== b.code[3] ? 1 : 0)

  if (a.code[1] !== b.code[1] && a.code[2] !== b.code[2]) score -= 14
  if (a1 === b4 && a4 === b1) score -= 10
  if (a3 === b1 && a1 === b3) score -= 3
  if (diffCount === 4) score -= 8

  const hash = (a.code.charCodeAt(0) + b.code.charCodeAt(1) + b.code.charCodeAt(2) * 2 + b.code.charCodeAt(3)) % 5
  score += hash - 2

  return clamp(score, 38, 97)
}

function computeSubScores(a: PersonalityLite, b: PersonalityLite, total: number): CompatibilitySubScores {
  if (a.code === b.code) {
    return { romance: 82, communication: 92, work: 78 }
  }
  const sameSN = a.code[1] === b.code[1]
  const sameTF = a.code[2] === b.code[2]
  const diffEI = a.code[0] !== b.code[0]
  const diffJP = a.code[3] !== b.code[3]

  const romance = clamp(
    total + (diffEI ? 5 : -2) + (sameSN ? 4 : -6) + (a.code[2] !== b.code[2] && sameSN ? 4 : 0),
    36,
    98
  )
  const communication = clamp(
    total + (sameSN ? 8 : -9) + (sameTF ? 6 : -5) + (a.code[0] === b.code[0] ? 2 : 0),
    34,
    98
  )
  const work = clamp(
    total + (diffJP ? 5 : 2) + (sameTF ? 5 : -2) + (a.code[1] !== b.code[1] ? 4 : 0),
    40,
    98
  )

  return { romance, communication, work }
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

function getOneLiner(
  a: PersonalityLite,
  b: PersonalityLite,
  label: CompatibilityResult['label']
): string {
  if (a.code === b.code) {
    return `像照镜子一样默契：一个眼神就知道对方在想什么，但也很容易同时踩进同一个盲区。`
  }
  if (label === '灵魂伴侣') {
    return `一个负责在暗处点燃星火与方向，一个负责把这束光稳稳接住并照进现实。`
  }
  if (label === '黄金搭档') {
    return `你的短板刚好撞在对方的舒适区里——不需要费力磨合，背靠背就能打赢硬仗。`
  }
  if (a.code[1] !== b.code[1] && a.code[3] !== b.code[3]) {
    return `一个负责掀翻屋顶找突破口，一个负责在底下默默把地基焊死。`
  }
  if (a.code[2] !== b.code[2]) {
    return `理智与温度的拉锯战：一个忙着解决眼前的题，一个忙着接住彼此的心。`
  }
  if (label === '互补挚友') {
    return `频率相近却风景各异，聊天从不冷场，相处越久越觉得对方是个宝藏。`
  }
  return `看似来自两个星球，但只要跨过最初的鸡同鸭讲，对方手里正握着你最缺的那块拼图。`
}

function getHighlights(a: PersonalityLite, b: PersonalityLite): string[] {
  const aDom = a.cognitiveStack[0]
  const bDom = b.cognitiveStack[0]

  if (a.code === b.code) {
    return [
      `日常相处：同为 ${a.name_cn}（${a.code}），作息、笑点与沟通密度几乎不用刻意迁就，相处起来极度省电。`,
      `面对危机：双方共享 ${FN_SHORT[aDom]} 思维路径，遇到突发状况时不用废话解释背景，能迅速对齐判断。`,
      `情感支持：最懂对方“嘴上不说但心里其实很在意”的隐秘角落，能给出最不油腻、最精准的安慰。`,
    ]
  }

  const daily =
    a.code[0] !== b.code[0]
      ? `日常相处：${a.code} 与 ${b.code} 形成天然的能量互补——一方负责打开局面、带出新鲜体验，一方负责沉淀节奏、守住舒适边界。`
      : `日常相处：你们拥有相近的社交电量消耗节奏，无论是热络聚会还是安静待着，都很容易达成默契而不觉得勉强。`

  const crisis = `面对危机：当 ${a.code} 发挥 ${FN_SHORT[aDom]}（${FN_ROLE[aDom]}）时，${b.code} 会用 ${FN_SHORT[bDom]}（${FN_ROLE[bDom]}）补齐另一半视角，避免团队/关系陷入单一死胡同。`

  const support =
    a.code[2] !== b.code[2]
      ? `情感支持：偏理性的一方帮对方把混乱情绪拆解成可执行的小步，偏感性的一方提醒对方“你不必时刻像机器一样坚硬”。`
      : `情感支持：你们的底层评判标准高度一致，不会出现“我跟你讲道理你嫌我冷漠”或“我跟你聊感受你嫌我矫情”的尴尬错位。`

  return [daily, crisis, support]
}

function getFrictions(a: PersonalityLite, b: PersonalityLite): string[] {
  const items: string[] = []

  if (a.code === b.code) {
    return [
      `【共同盲区叠加】因为太像，遇到彼此都懒得处理的事（比如拖延、冷战或死磕完美）时，容易双双摆烂或一起陷入内耗。内心OS：“算了，我懂你也不想动。”`,
      `【缺乏外部刹车】当两个人同时得出一个偏激判断时，没人能站在对立面拉住彼此，容易把小偏差放大。`,
    ]
  }

  if (a.code[1] !== b.code[1]) {
    items.push(
      `【话题频道错位】聊天时一方在讨论十年后的趋势和哲学隐喻，一方只关心“今晚吃什么、明天预算多少”。内心OS：“他怎么这么不着边际？” vs “他怎么永远只看眼前这一点？”`
    )
  }

  if (a.code[2] !== b.code[2]) {
    items.push(
      `【吵架剧本 · 逻辑 vs 情绪】一方遇到矛盾立刻复盘对错、列解决方案，另一方其实只想要一句态度软化的拥抱。内心OS：“我明明在帮你解决问题，你为什么生气？” vs “你只在乎赢道理，根本不在乎我委屈！”`
    )
  }

  if (a.code[3] !== b.code[3]) {
    items.push(
      `【旅行/项目节奏拉扯】一方提前两周做好精确到分钟的表格，另一方觉得“到了再说才有惊喜”。内心OS：“没规划简直太不靠谱了！” vs “管太宽了，我感觉自己快窒息了！”`
    )
  }

  if (a.code[0] !== b.code[0] && items.length < 2) {
    items.push(
      `【周末充电冲突】忙完一周后，一方渴望约朋友出门聚会回血，一方只想锁上门安静躺平。内心OS：“他是不是不想陪我？” vs “我真的需要一点完全没人说话的时间。”`
    )
  }

  if (items.length < 2) {
    items.push(
      `【隐性期待落差】彼此都默认对方应该懂自己的表达方式，结果一个用行动表达关心、一个用语言等待回应，很容易错过对方的善意信号。`
    )
  }

  return items.slice(0, 3)
}

function getAdvice(a: PersonalityLite, b: PersonalityLite): CompatibilityAdvice {
  if (a.code === b.code) {
    return {
      tags: ['明确分工', '互当闹钟', '引入外部视角'],
      forMe: `主动把“分工”说在前面，不要默认 ${b.code} 会永远和你一样状态在线，遇到共同盲点时轮流充当“闹钟”。`,
      forTarget: `在意见完全一致时，刻意多问一句“如果我们换个相反的立场看，会漏掉什么？”，防止同频变盲区。`,
      goldenQuote: `“我们太像了，这件事我先认领一半，另一半咱们定个死线一起搞定。”`,
    }
  }

  const tags: string[] = []
  if (a.code[2] !== b.code[2]) tags.push('先共情后讲理')
  else tags.push('对齐底层标准')
  if (a.code[3] !== b.code[3]) tags.push('明确时间节点')
  else tags.push('保留弹性空间')
  if (a.code[0] !== b.code[0]) tags.push('留出独处缓冲')
  if (a.code[1] !== b.code[1]) tags.push('宏观+细节互译')
  if (tags.length < 3) tags.push('定期深度复盘')

  const forMe =
    a.code[2] === 'T' && b.code[2] === 'F'
      ? `讨论分歧时先花 30 秒确认对方感受，再亮出你的逻辑方案，你的建议会被更容易听进去。`
      : a.code[3] === 'J' && b.code[3] === 'P'
        ? `只锁定最关键的 1~2 个截止节点，把中间过程的发挥空间留给对方，你会省心很多。`
        : a.code[1] === 'N' && b.code[1] === 'S'
          ? `分享宏观想法时顺手补一个具体例子或下一步动作，对方会立刻从“观望”变成你的得力拍档。`
          : `直接把你需要对方配合的重点用简短句子说清楚，别让对方反复猜你的真实意图。`

  const forTarget =
    b.code[2] === 'T' && a.code[2] === 'F'
      ? `别急着用冷冰冰的对错把话聊死，一句“我懂你现在挺累的”比十条分析报告更管用。`
      : b.code[3] === 'J' && a.code[3] === 'P'
        ? `减少临时督促和反复追问，把你的期待提前写下来，尊重对方完成任务的个人节奏。`
        : b.code[1] === 'N' && a.code[1] === 'S'
          ? `给对方留一点落地细节的验证时间，别把务实的确认误解成“不支持你的梦想”。`
          : `在 ${a.code} 沉默充电时别过度解读为冷战，给彼此留出喘息空间反而更亲近。`

  const goldenQuote =
    a.code[2] !== b.code[2]
      ? `“我先听你说完你现在的感受，等我们情绪都稳一点，再一起想怎么解决。”`
      : a.code[3] !== b.code[3]
        ? `“这件事的核心时间点是周五前，中间你怎么安排我完全信任你。”`
        : `“我们看问题的角度不太一样，正好各说各的理由，凑一块看看最优解。”`

  return { tags: tags.slice(0, 4), forMe, forTarget, goldenQuote }
}

function getSubtypeGuide(
  a: PersonalityLite,
  b: PersonalityLite,
  ao?: AOPole,
  hc?: HCPole
): SubtypeGuide {
  const actionRhythm =
    ao === 'A'
      ? `你偏向 A 果断型，与 ${b.code} 协作或恋爱时节奏通常由你率先拍板；遇到偏犹豫的 O 型伙伴时，多给一个“可回退的保底方案”能显著加快对方行动。`
      : ao === 'O'
        ? `你偏向 O 纠结型，面对 ${b.code} 时容易反复推演对方态度；若对方是果断的 A 型，可直接把顾虑摆到桌面上共同拍板，省掉一半精神内耗。`
        : `当前为经典 16 型模式。若想进一步解锁 A/O（果断/纠结）子维度节奏分析，可在首页切换至「新版 64 型」体验。`

  const socialTemp =
    hc === 'H'
      ? `你偏向 H 温暖型，天然善于营造亲和氛围；面对偏克制的 ${b.code}（尤其是 C 高冷型）时，把对方的简短回复看作常态而非冷淡，留一点呼吸感反而更长久。`
      : hc === 'C'
        ? `你偏向 C 高冷型，习惯保持清醒的边界感；与偏热情的 ${b.code}（尤其是 H 温暖型）互动时，偶尔主动回应一句明确肯定，对方的安全感会立刻拉满。`
        : `当前为经典 16 型模式。切换到「新版 64 型」后，可查看 ${a.code} 与 ${b.code} 在 H/C（温暖/高冷）社交温度上的精细匹配建议。`

  return { actionRhythm, socialTemp }
}

function getScenarios(a: PersonalityLite, b: PersonalityLite): CompatibilityScenarios {
  const romance =
    a.code[2] !== b.code[2]
      ? `日常多用“先抱抱/先肯定”做开场白，再聊现实安排；一个负责制造温度与浪漫细节，一个负责稳稳托住未来规划。`
      : a.code[0] !== b.code[0]
        ? `约会采用“动态外出 + 安静窝着”交替节奏，既满足探索新鲜感，也不消耗彼此的独处电量。`
        : `彼此很懂对方想要的安全感来源，保持适度的新鲜约会主题，能让感情长期保鲜而不流于平淡。`

  const friendship =
    a.code[1] !== b.code[1]
      ? `作为室友或死党，最舒服的姿势是“各过各的精彩，偶尔互换情报”——一个带对方体验烟火气，一个帮对方打开新脑洞。`
      : `你们很容易成为能熬夜长聊、互相接梗的铁杆好友，不用担心冷场或价值观错位，是最解压的精神搭子。`

  const work =
    a.code[3] !== b.code[3]
      ? `项目分工建议：${a.code[3] === 'J' ? a.code : b.code} 负责拆解里程碑与收尾验收，${a.code[3] === 'P' ? a.code : b.code} 负责前期破局与临场救火，效率直接翻倍。`
      : `同为 ${a.code[3]} 型搭档，沟通成本极低；只需在开工前把核心目标和风险兜底写在一张共享清单上，即可稳步交付。`

  return { romance, friendship, work }
}

function getSubtypeTip(ao?: AOPole, hc?: HCPole): string | undefined {
  if (!ao || !hc) return undefined

  const aoBlock =
    ao === 'A'
      ? `你属于【A 果断型】：遇到 O 纠结型伙伴时，对方反复权衡不是不信任你，而是害怕出错——给对方一个“可回退的保底方案”，TA 会更快跟上你的节奏。`
      : `你属于【O 纠结型】：遇到 A 果断型搭档时，不必为自己的犹豫愧疚，反而可以把“我担心的风险点”直接交给 TA 一起拍板，瞬间省掉一半内耗。`

  const hcBlock =
    hc === 'H'
      ? `同时你偏向【H 温暖型】：面对 C 高冷型伙伴时，别把对方的克制、简短回复误读为冷漠，尊重彼此边界后你会发现 TA 其实很靠谱长情。`
      : `同时你偏向【C 高冷型】：面对 H 温暖型伙伴时，哪怕只是回一句具体的肯定或表情，都能让对方瞬间吃下定心丸，相处轻松度翻倍。`

  return `${aoBlock}\n${hcBlock}`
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
        subScores: computeSubScores(me, target, score),
        label,
        oneLiner: getOneLiner(me, target, label),
        highlights: getHighlights(me, target),
        frictions: getFrictions(me, target),
        advice: getAdvice(me, target),
        subtypeGuide: getSubtypeGuide(me, target, subtype?.ao, subtype?.hc),
        scenarios: getScenarios(me, target),
        subtypeTip,
      }
    })
    .sort((a, b) => b.score - a.score)

  const others = all16.filter((item) => item.targetCode !== myCode4)
  const top3Best = others.slice(0, 3)
  const top3Worst = [...others].slice(-3).reverse()

  return { top3Best, top3Worst, all16 }
}
