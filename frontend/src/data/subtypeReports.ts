export type AOPole = 'A' | 'O'
export type HCPole = 'H' | 'C'
export type SubtypeComboKey = 'AH' | 'AC' | 'OH' | 'OC'

export interface LetterProfile {
  code: AOPole | HCPole
  name: string
  tagline: string
  description: string
  tip: string
  color: string
}

export interface SubtypeComboReport {
  key: SubtypeComboKey
  title: string
  badge: string
  summary: string
  workStyle: string
  advice: string
  color: string
}

export const SUBTYPE_LETTERS: Record<AOPole | HCPole, LetterProfile> = {
  A: {
    code: 'A',
    name: '果断型',
    tagline: '行动干脆 · 情绪基线稳定',
    description:
      '你遇事倾向于快速权衡、利落拍板，很少在已经做出的决定上反复拉扯。即使出现偏差，你的第一反应也是复盘修正而非自我否定。',
    tip: '优势是高效省心；偶尔记得在重大决定前留一点缓冲期，听取他人对潜在细节的提醒。',
    color: '#10b981',
  },
  O: {
    code: 'O',
    name: '纠结型',
    tagline: '思虑周全 · 高敏感自我审视',
    description:
      '你在做决定前会反复推演各种可能后果，习惯对自己的表现保持高标准审视。这份谨慎让你少踩很多坑，但也容易带来隐性的精神内耗。',
    tip: '把“必须选到完美答案”换成“先选一个可逆的好方案”，能帮你节省大量心理电量。',
    color: '#f59e0b',
  },
  H: {
    code: 'H',
    name: '温暖型',
    tagline: '亲和热忱 · 情感流动自然',
    description:
      '你在人际互动中天然带着温度感，善于释放善意、照顾氛围，容易让陌生人迅速卸下防备并感到被接纳与理解。',
    tip: '你的善意非常珍贵，但也别忘了给自己设置能量边界，不必回应每个人的全部期待。',
    color: '#f43f5e',
  },
  C: {
    code: 'C',
    name: '高冷型',
    tagline: '克制独立 · 边界感清晰',
    description:
      '你对外保持着清醒而有分寸的社交距离，不喜欢无意义的寒暄或过度亲昵。你的热情只留给极少数真正经过筛选、值得信任的人。',
    tip: '清醒独立很有魅力；偶尔在重要伙伴面前多表达一句肯定，能大幅减少误解与疏离感。',
    color: '#38bdf8',
  },
}

export const SUBTYPE_COMBOS: Record<SubtypeComboKey, SubtypeComboReport> = {
  AH: {
    key: 'AH',
    title: '果断温暖 · 热忱行动派',
    badge: 'AH 子型',
    summary:
      '你兼具“干脆利落的决断力”与“自然流露的人情味”，是人群中既靠谱又让人感到如沐春风的存在。你既敢在关键时刻拍板带节奏，又懂得照顾周围人的感受与体面，很难让人产生距离感或压迫感。',
    workStyle:
      '在团队中你极擅长充当推进者与气氛稳定器：遇到卡点能迅速拿出方案，同时又能用鼓励和沟通凝聚众人合力。非常适合需要对外协作、项目统筹或带队落地的角色。',
    advice:
      '由于你习惯既扛事又照顾人，偶尔会忽略自己的疲惫。建议定期为自己留出完全“不营业”的独处时间，在帮助他人前先确认自己的电量是否充足。',
    color: '#10b981',
  },
  AC: {
    key: 'AC',
    title: '果断高冷 · 清醒实力派',
    badge: 'AC 子型',
    summary:
      '你给人的第一印象往往是冷静、克制、极具掌控感。你不爱拖泥带水，也不喜欢在无意义的社交情绪里消耗自己。做事只看逻辑与结果，边界感清晰到令人佩服，一旦认定某个人或目标，却又比谁都坚定可靠。',
    workStyle:
      '极适合高压、独立度高、讲求精准判断的领域。你能迅速剥离噪音抓住核心问题，几乎不会被群体焦虑裹挟，是关键时刻最值得信赖的“冷静舵手”。',
    advice:
      '你的外在气场容易让人误以为“难以接近”或“太强势”。在亲密合作或关系中，适当多释放一点过程里的善意与软化语气，会让你的真实魅力更容易被看见。',
    color: '#38bdf8',
  },
  OH: {
    key: 'OH',
    title: '纠结温暖 · 细腻共情派',
    badge: 'OH 子型',
    summary:
      '你拥有一颗非常柔软而敏感的心，既能细致体察他人的情绪变化，又常常在自己的选择里反复权衡、生怕做得不够好或让别人失望。你真诚、体贴、极富同理心，是朋友心中最温柔也最容易把心事往里咽的人。',
    workStyle:
      '在创意打磨、用户体验、沟通协调与深度服务型岗位上极具天赋。你的反复推敲往往能发现别人忽略的细微痛点，使作品和沟通格外有人情味。',
    advice:
      '最需要警惕的是“双重内耗”——既担心事情做不好，又担心别人不开心。练习做“课题分离”：他人的情绪由对方负责，你的小瑕疵也完全值得被宽容对待。',
    color: '#f43f5e',
  },
  OC: {
    key: 'OC',
    title: '纠结高冷 · 内省观测派',
    badge: 'OC 子型',
    summary:
      '外表看起来云淡风轻、克制独立，但内心世界却极其丰富活跃，常常在脑海里上演各种精细的复盘与推演。你不轻易把犹豫和脆弱展示给别人，习惯独自消化压力，拥有极高的自我要求与审美/思考深度。',
    workStyle:
      '在需要深度钻研、精细分析与独立产出的领域表现惊人。你的清醒与谨慎能提前排除绝大多数隐患，产出往往极具厚度与克制的美感。',
    advice:
      '长时间独自消化容易让你陷入“信息茧房式内耗”。建议至少培养 1~2 位绝对信任的倾诉对象，偶尔把脑海里的担忧说出口，你会发现事情远没有想象中沉重。',
    color: '#a855f7',
  },
}
