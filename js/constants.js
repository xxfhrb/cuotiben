(function (CTB) {
  const SUBJECTS = [
    { name: '数学', short: '数', color: '#2F6FED', bg: '#E8F0FF' },
    { name: '语文', short: '语', color: '#C0563B', bg: '#FBEDE8' },
    { name: '英语', short: '英', color: '#7A4FD1', bg: '#F1EBFF' },
    { name: '物理', short: '物', color: '#1C7C7C', bg: '#E3F4F3' },
    { name: '化学', short: '化', color: '#B7791F', bg: '#FBF2DE' },
    { name: '生物', short: '生', color: '#2F8F4E', bg: '#E6F5EA' },
    { name: '历史', short: '史', color: '#8B5E3C', bg: '#F5EDE5' },
    { name: '地理', short: '地', color: '#2C7DA0', bg: '#E5F1F7' },
    { name: '道德与法治', short: '道', color: '#A23B5B', bg: '#F9E8EE' },
    { name: '其他', short: '其', color: '#5B6474', bg: '#EDEFF3' }
  ]

  const SUBJECT_NAMES = SUBJECTS.map((item) => item.name)

  const TYPES = ['单选', '多选', '判断', '填空', '解答']

  const ERROR_TYPES = [
    { name: '概念不清', color: '#B8402A', bg: '#FBEDE8' },
    { name: '审题失误', color: '#A0661A', bg: '#FBF2DE' },
    { name: '计算粗心', color: '#8A5A00', bg: '#FFF4D6' },
    { name: '公式定理记错', color: '#2F5D9E', bg: '#E8F0FF' },
    { name: '思路受阻', color: '#6B46C1', bg: '#F1EBFF' },
    { name: '表达不规范', color: '#0F766E', bg: '#E3F4F3' },
    { name: '知识遗忘', color: '#4B5563', bg: '#EDEFF3' },
    { name: '其他', color: '#5B6474', bg: '#EDEFF3' }
  ]

  const ERROR_TYPE_NAMES = ERROR_TYPES.map((item) => item.name)

  // 北京初中各科失分自查表：46 条失分原因原文（逐字保留，用于 AI 诊断时原样选填）
  // 来源：北京初中各科失分自查表.xlsx · Sheet「初中各科失分自查表」B5:B58
  // 表中「道法」在本应用中对应学科名为「道德与法治」
  const LOSS_REASONS = {
    '语文': [
      '字音字形、词语运用丢分',
      '古诗文默写错字、漏字',
      '文言实词虚词、句子翻译丢分',
      '现代文阅读踩点不全、答不到点上',
      '名著阅读人物情节记混',
      '作文立意浅、结构散、卷面乱'
    ],
    '数学': [
      '计算失误（符号、去括号、分式运算）',
      '方程与不等式解法不熟、不会检验',
      '函数图像与性质（一次、二次、反比例）混淆',
      '几何证明跳步、辅助线想不到',
      '圆与相似综合题没思路',
      '压轴题（函数几何综合）直接放弃',
      '应用题审题偏差、列不出式'
    ],
    '英语': [
      '词汇量不够，阅读读不懂',
      '时态、从句、非谓语混淆',
      '完形与阅读细节题易错',
      '听力抓不住关键信息',
      '书面表达句式单一、拼写错',
      '听口考试朗读、转述不稳（40分）'
    ],
    '物理': [
      '概念混淆（力与运动、压强与浮力）',
      '公式乱套、单位换算错',
      '电路分析（串并联、欧姆定律、电功率）不清',
      '实验题（测密度、测电阻）步骤与误差',
      '作图不规范、缺箭头缺标度',
      '计算题过程不完整、不写公式'
    ],
    '道德与法治': [
      '选择题概念混淆',
      '主观题不会用术语、答不到点',
      '材料信息提取不全',
      '开卷翻书找不到、时间不够用',
      '结合时政、联系实际能力弱'
    ],
    '化学': [
      '化学方程式书写、配平不规范',
      '实验现象描述不准',
      '溶质质量分数等计算出错',
      '基本概念、物质性质记忆模糊'
    ],
    '生物': [
      '概念术语表述不准',
      '识图（显微镜、人体系统、生态系统）出错',
      '实验设计、变量控制不完整',
      '遗传与生殖发育相关内容混淆'
    ],
    '历史': [
      '时间线混乱、事件与朝代错位',
      '材料题理解偏差',
      '主观题要点不全、缺角度',
      '史实与结论对应不清'
    ],
    '地理': [
      '地图、等高线判读出错',
      '区域地理特征记忆模糊',
      '气候、地形等原理不清',
      '综合分析题答题不完整'
    ]
  }

  const LOSS_REASON_SUBJECTS = Object.keys(LOSS_REASONS)
  const ALL_LOSS_REASONS = LOSS_REASON_SUBJECTS.reduce((all, subject) => all.concat(LOSS_REASONS[subject]), [])

  function lossReasonsOf(subject) {
    return LOSS_REASONS[subject] || []
  }

  function isLossReason(text) {
    return ALL_LOSS_REASONS.indexOf(String(text || '').trim()) !== -1
  }

  // AI 可能返回近似措辞：先在指定学科内做严格/包含匹配，再全库匹配，始终返回库中原文
  function matchLossReason(text, subject) {
    const clean = String(text || '').trim().replace(/[\s，,。.、；;：:（）()【】\[\]"'"']/g, '')
    if (!clean) return ''
    const pools = []
    if (subject && LOSS_REASONS[subject]) pools.push(LOSS_REASONS[subject])
    pools.push(ALL_LOSS_REASONS)
    for (const pool of pools) {
      for (const reason of pool) {
        const r = reason.replace(/[\s，,。.、；;：:（）()【】\[\]"'"']/g, '')
        if (r === clean) return reason
      }
      for (const reason of pool) {
        const r = reason.replace(/[\s，,。.、；;：:（）()【】\[\]"'"']/g, '')
        if (r.indexOf(clean) !== -1 || clean.indexOf(r) !== -1) return reason
      }
    }
    return ''
  }

  // 供 AI prompt 使用的清单文本：分学科逐条列出原文
  function lossReasonPromptText(subject) {
    if (subject && LOSS_REASONS[subject]) {
      return LOSS_REASONS[subject].map((r, i) => (i + 1) + '. ' + r).join('\n')
    }
    return LOSS_REASON_SUBJECTS.map((s) => '【' + s + '】\n' + LOSS_REASONS[s].map((r, i) => (i + 1) + '. ' + r).join('\n')).join('\n')
  }

  function isValidErrorType(name) {
    const text = String(name || '').trim()
    return ERROR_TYPE_NAMES.indexOf(text) !== -1 || isLossReason(text)
  }

  // 手动录入时：保留通用错因，并追加当前学科失分自查表原文
  function errorChoicesOf(subject) {
    const choices = ERROR_TYPE_NAMES.slice()
    lossReasonsOf(subject).forEach((reason) => {
      if (choices.indexOf(reason) === -1) choices.push(reason)
    })
    return choices
  }

  const ANGLES = [
    { key: '知识漏洞', text: '从知识点掌握的角度分析' },
    { key: '审题习惯', text: '从审题与信息提取的角度分析' },
    { key: '解题方法', text: '从解题思路与方法选择的角度分析' },
    { key: '表达规范', text: '从答题规范与表达的角度分析' },
    { key: '计算与细节', text: '从计算过程与细节检查的角度分析' }
  ]

  const RANGE_OPTIONS = [
    { key: 'all', label: '全部时间', days: 0 },
    { key: '7', label: '近 7 天', days: 7 },
    { key: '30', label: '近 30 天', days: 30 },
    { key: '90', label: '近 90 天', days: 90 }
  ]

  const STATUS_OPTIONS = [
    { key: 'all', label: '全部状态' },
    { key: 'new', label: '新收录' },
    { key: 'review', label: '待复习' },
    { key: 'mastered', label: '已掌握' }
  ]

  function subjectMeta(name) {
    return SUBJECTS.find((item) => item.name === name) || SUBJECTS[SUBJECTS.length - 1]
  }

  function errorMeta(name) {
    const text = String(name || '').trim()
    const found = ERROR_TYPES.find((item) => item.name === text)
    if (found) return found
    if (isLossReason(text)) {
      const subject = LOSS_REASON_SUBJECTS.find((item) => LOSS_REASONS[item].indexOf(text) !== -1) || '其他'
      const meta = subjectMeta(subject)
      return { name: text, color: meta.color, bg: meta.bg }
    }
    return ERROR_TYPES[ERROR_TYPES.length - 1]
  }

  function statusLabel(status) {
    if (status === 'mastered') return '已掌握'
    if (status === 'review') return '待复习'
    return '新收录'
  }

  function sourceLabel(source) {
    if (source === 'photo') return '拍照录入'
    if (source === 'seed') return '示例数据'
    if (source === 'ai') return 'AI 整理'
    return '手动录入'
  }

  CTB.constants = {
    SUBJECTS,
    SUBJECT_NAMES,
    TYPES,
    ERROR_TYPES,
    ERROR_TYPE_NAMES,
    LOSS_REASONS,
    LOSS_REASON_SUBJECTS,
    ALL_LOSS_REASONS,
    lossReasonsOf,
    isLossReason,
    matchLossReason,
    lossReasonPromptText,
    isValidErrorType,
    errorChoicesOf,
    ANGLES,
    RANGE_OPTIONS,
    STATUS_OPTIONS,
    subjectMeta,
    errorMeta,
    statusLabel,
    sourceLabel
  }
})(window.CTB = window.CTB || {})
