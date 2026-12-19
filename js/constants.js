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
    return ERROR_TYPES.find((item) => item.name === name) || ERROR_TYPES[ERROR_TYPES.length - 1]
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
    ANGLES,
    RANGE_OPTIONS,
    STATUS_OPTIONS,
    subjectMeta,
    errorMeta,
    statusLabel,
    sourceLabel
  }
})(window.CTB = window.CTB || {})
