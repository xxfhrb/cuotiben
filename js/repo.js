(function (CTB) {
  const store = CTB.store
  const { uid, shuffle, rangeSince, formatDate, formatDateTime, timeAgo, excerpt } = CTB.format
  const {
    SUBJECTS,
    SUBJECT_NAMES,
    TYPES,
    subjectMeta,
    errorMeta,
    statusLabel,
    isValidErrorType,
    matchLossReason
  } = CTB.constants
  const { buildSeedMistakes } = CTB.seed

  const DB_VERSION = 1

  const DEFAULT_AI = {
    baseUrl: 'https://api.deepseek.com/v1',
    apiKey: '',
    model: 'deepseek-chat',
    visionModel: ''
  }

  const DEFAULT_MEMBERSHIP = {
    plan: 'free',
    planName: '免费体验',
    credits: 3,
    expiresAt: 0,
    ledger: []
  }

  const DEMO_PLANS = {
    pro: { plan: 'pro', planName: '错题会员（演示）', credits: 60, days: 30 },
    pack20: { plan: 'pack20', planName: '20 次额度包（演示）', credits: 20, days: 0 },
    pack70: { plan: 'pack70', planName: '70 次额度包（演示）', credits: 70, days: 0 }
  }

  let db = null

  function now() {
    return Date.now()
  }

  function makeCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
    let code = ''
    for (let i = 0; i < 6; i += 1) {
      code += chars[Math.floor(Math.random() * chars.length)]
    }
    return code
  }

  function emptyDb() {
    return {
      version: DB_VERSION,
      accounts: [],
      currentAccountId: '',
      spaces: [],
      currentSpaceByAccount: {},
      mistakes: [],
      practices: [],
      aiConfig: {},
      membership: Object.assign({}, DEFAULT_MEMBERSHIP, { ledger: [] })
    }
  }

  function ensureMembership() {
    if (!db) return
    if (!db.membership || typeof db.membership !== 'object') {
      db.membership = Object.assign({}, DEFAULT_MEMBERSHIP, { ledger: [] })
    }
    if (!Array.isArray(db.membership.ledger)) db.membership.ledger = []
    if (typeof db.membership.credits !== 'number') db.membership.credits = 3
  }

  function accountById(id) {
    return db.accounts.find((item) => item.id === id) || null
  }

  function spaceById(id) {
    return db.spaces.find((item) => item.id === id) || null
  }

  function getAccount() {
    load()
    let account = accountById(db.currentAccountId)
    if (!account) {
      account = db.accounts[0] || null
      if (!account) {
        account = createAccountInternal('同学')
      }
      db.currentAccountId = account.id
    }
    return account
  }

  function ensurePersonalSpace(account) {
    let space = db.spaces.find((item) => item.type === 'personal' && item.ownerId === account.id)
    if (!space) {
      space = {
        id: uid('sp'),
        name: account.nickname + '的个人错题本',
        code: '',
        type: 'personal',
        ownerId: account.id,
        memberIds: [account.id],
        createdAt: now()
      }
      db.spaces.push(space)
    }
    if (space.memberIds.indexOf(account.id) === -1) space.memberIds.push(account.id)
    return space
  }

  function createAccountInternal(nickname) {
    const account = {
      id: uid('acc'),
      nickname: nickname || '同学',
      createdAt: now()
    }
    db.accounts.push(account)
    const space = ensurePersonalSpace(account)
    db.currentSpaceByAccount[account.id] = space.id
    return account
  }

  function load() {
    if (db) return db
    const cached = store.load()
    if (cached && cached.version === DB_VERSION && Array.isArray(cached.accounts)) {
      db = cached
      ensureMembership()
      return db
    }
    db = emptyDb()
    const account = createAccountInternal('同学')
    db.currentAccountId = account.id
    const space = ensurePersonalSpace(account)
    db.mistakes = buildSeedMistakes(space.id, account.id, account.nickname)
    persist()
    return db
  }

  function persist() {
    store.save(db)
  }

  function bootstrap() {
    load()
    const account = getAccount()
    ensurePersonalSpace(account)
    let current = spaceById(db.currentSpaceByAccount[account.id])
    if (!current || current.memberIds.indexOf(account.id) === -1) {
      current = ensurePersonalSpace(account)
      db.currentSpaceByAccount[account.id] = current.id
    }
    persist()
  }

  /* ---------------- 账号 ---------------- */

  function listAccounts() {
    load()
    return db.accounts.map((item) => ({
      id: item.id,
      nickname: item.nickname,
      createdAt: item.createdAt,
      createdText: formatDate(item.createdAt),
      initial: (item.nickname || '?').slice(0, 1),
      active: item.id === db.currentAccountId
    }))
  }

  function getCurrentAccount() {
    const account = getAccount()
    return {
      id: account.id,
      nickname: account.nickname,
      createdAt: account.createdAt,
      createdText: formatDate(account.createdAt),
      initial: (account.nickname || '?').slice(0, 1)
    }
  }

  function createAccount(nickname) {
    load()
    const name = (nickname || '').trim()
    if (!name) throw new Error('请输入账号昵称')
    if (name.length > 12) throw new Error('昵称不超过 12 个字')
    const account = createAccountInternal(name)
    db.currentAccountId = account.id
    persist()
    return { id: account.id, nickname: account.nickname }
  }

  function switchAccount(id) {
    load()
    const account = accountById(id)
    if (!account) throw new Error('账号不存在')
    db.currentAccountId = id
    ensurePersonalSpace(account)
    if (!db.currentSpaceByAccount[id] || !spaceById(db.currentSpaceByAccount[id])) {
      const personal = ensurePersonalSpace(account)
      db.currentSpaceByAccount[id] = personal.id
    }
    persist()
    return true
  }

  function renameAccount(nickname) {
    load()
    const name = (nickname || '').trim()
    if (!name) throw new Error('昵称不能为空')
    if (name.length > 12) throw new Error('昵称不超过 12 个字')
    const account = getAccount()
    account.nickname = name
    const personal = ensurePersonalSpace(account)
    if (/的个人错题本$/.test(personal.name)) personal.name = name + '的个人错题本'
    persist()
    return account
  }

  /* ---------------- 空间 ---------------- */

  function listSpaces() {
    load()
    const account = getAccount()
    return db.spaces
      .filter((space) => space.memberIds.indexOf(account.id) !== -1)
      .sort((a, b) => {
        if (a.type !== b.type) return a.type === 'personal' ? -1 : 1
        return a.createdAt - b.createdAt
      })
      .map((space) => ({
        id: space.id,
        name: space.name,
        code: space.code,
        type: space.type,
        typeLabel: space.type === 'personal' ? '个人空间' : '协作空间',
        memberCount: space.memberIds.length,
        createdAt: space.createdAt,
        active: db.currentSpaceByAccount[account.id] === space.id
      }))
  }

  function getCurrentSpace() {
    load()
    const account = getAccount()
    const space = spaceById(db.currentSpaceByAccount[account.id]) || ensurePersonalSpace(account)
    return {
      id: space.id,
      name: space.name,
      code: space.code,
      type: space.type,
      typeLabel: space.type === 'personal' ? '个人空间' : '协作空间',
      memberCount: space.memberIds.length,
      ownerId: space.ownerId,
      memberIds: space.memberIds.slice(),
      createdAt: space.createdAt
    }
  }

  function getSpaceMembers(id) {
    load()
    const space = spaceById(id) || getCurrentSpace()
    return space.memberIds.map((memberId) => {
      const account = accountById(memberId)
      const name = account ? account.nickname : '已注销成员'
      return { id: memberId, nickname: name, initial: name.slice(0, 1), isOwner: memberId === space.ownerId }
    })
  }

  function createSpace(name) {
    load()
    const title = (name || '').trim()
    if (!title) throw new Error('请输入协作空间名称')
    if (title.length > 16) throw new Error('名称不超过 16 个字')
    const account = getAccount()
    let code = makeCode()
    while (db.spaces.some((item) => item.code === code)) code = makeCode()
    const space = {
      id: uid('sp'),
      name: title,
      code,
      type: 'shared',
      ownerId: account.id,
      memberIds: [account.id],
      createdAt: now()
    }
    db.spaces.push(space)
    db.currentSpaceByAccount[account.id] = space.id
    persist()
    return { id: space.id, code: space.code, name: space.name }
  }

  function joinSpace(code) {
    load()
    const input = (code || '').trim().toUpperCase()
    if (!/^[A-Z0-9]{6}$/.test(input)) throw new Error('协作码为 6 位字母或数字')
    const space = db.spaces.find((item) => item.code === input)
    if (!space) throw new Error('没有找到该协作空间，请核对协作码')
    const account = getAccount()
    if (space.memberIds.indexOf(account.id) !== -1) throw new Error('你已经是该协作空间的成员')
    space.memberIds.push(account.id)
    db.currentSpaceByAccount[account.id] = space.id
    persist()
    return { id: space.id, name: space.name }
  }

  function switchSpace(id) {
    load()
    const account = getAccount()
    const space = spaceById(id)
    if (!space) throw new Error('空间不存在')
    if (space.memberIds.indexOf(account.id) === -1) throw new Error('你不在该空间中')
    db.currentSpaceByAccount[account.id] = id
    persist()
    return true
  }

  function leaveSpace(id) {
    load()
    const account = getAccount()
    const space = spaceById(id)
    if (!space) throw new Error('空间不存在')
    if (space.type === 'personal') throw new Error('个人空间不能退出')
    space.memberIds = space.memberIds.filter((memberId) => memberId !== account.id)
    if (db.currentSpaceByAccount[account.id] === id) {
      const personal = ensurePersonalSpace(account)
      db.currentSpaceByAccount[account.id] = personal.id
    }
    persist()
    return true
  }

  /* ---------------- 错题 ---------------- */

  function decorate(m) {
    const sMeta = subjectMeta(m.subject)
    const eMeta = errorMeta(m.errorType)
    return {
      id: m.id,
      spaceId: m.spaceId,
      creatorId: m.creatorId,
      creatorName: m.creatorName,
      subject: m.subject,
      subjectShort: sMeta.short,
      subjectColor: sMeta.color,
      subjectBg: sMeta.bg,
      type: m.type,
      errorType: m.errorType,
      errorColor: eMeta.color,
      errorBg: eMeta.bg,
      knowledge: m.knowledge || '',
      stem: m.stem || '',
      options: Array.isArray(m.options) ? m.options : [],
      myAnswer: m.myAnswer || '',
      answer: m.answer || '',
      analysis: m.analysis || '',
      steps: Array.isArray(m.steps) ? m.steps : [],
      causeAnalysis: m.causeAnalysis || '',
      suggestion: m.suggestion || '',
      image: m.image || '',
      hasImage: !!m.image,
      // 原题插图（题干图形，不含学生手写作答）；练习/组卷时用它配图，作答照片只在详情展示
      figureImage: m.figureImage || '',
      hasFigure: !!m.figureImage,
      hasAnalysis: !!(m.analysis || (m.steps && m.steps.length)),
      source: m.source || 'manual',
      status: m.status || 'new',
      statusLabel: statusLabel(m.status),
      reviewCount: m.reviewCount || 0,
      correctCount: m.correctCount || 0,
      lastReviewedAt: m.lastReviewedAt || 0,
      createdAt: m.createdAt,
      updatedAt: m.updatedAt,
      createdText: formatDate(m.createdAt),
      createdAgo: timeAgo(m.createdAt),
      excerpt: excerpt(m.stem, 56)
    }
  }

  function cleanOptions(options) {
    if (Array.isArray(options)) {
      return options.map((item) => (item || '').trim()).filter(Boolean)
    }
    if (typeof options === 'string') {
      return options.split(/\n+/).map((item) => item.trim()).filter(Boolean)
    }
    return []
  }

  function saveMistakeFields(target, payload) {
    const subject = payload.subject && SUBJECT_NAMES.indexOf(payload.subject) !== -1 ? payload.subject : '其他'
    const type = TYPES.indexOf(payload.type) !== -1 ? payload.type : '解答'
    const rawErrorType = String(payload.errorType || '').trim()
    // 失分自查表原文合法保存；近似措辞统一转成原文，兼容旧通用错因
    const errorType = isValidErrorType(rawErrorType)
      ? rawErrorType
      : (matchLossReason(rawErrorType, subject) || '其他')
    target.subject = subject
    target.type = type
    target.errorType = errorType
    target.knowledge = (payload.knowledge || '').trim()
    target.stem = (payload.stem || '').trim()
    target.options = cleanOptions(payload.options)
    target.myAnswer = (payload.myAnswer || '').trim()
    target.answer = (payload.answer || '').trim()
    target.analysis = (payload.analysis || '').trim()
    target.steps = Array.isArray(payload.steps) ? payload.steps.map((s) => (s || '').trim()).filter(Boolean) : []
    target.causeAnalysis = (payload.causeAnalysis || '').trim()
    target.suggestion = (payload.suggestion || '').trim()
    target.image = payload.image || ''
    target.figureImage = payload.figureImage || ''
    if (payload.source) target.source = payload.source
  }

  function listMistakes(filters) {
    load()
    const space = getCurrentSpace()
    const opt = filters || {}
    const since = opt.range && opt.range !== 'all' ? rangeSince(opt.range) : 0
    const keyword = (opt.keyword || '').trim().toLowerCase()
    return db.mistakes
      .filter((m) => m.spaceId === space.id)
      .filter((m) => !opt.subject || opt.subject === '全部' || m.subject === opt.subject)
      .filter((m) => !opt.errorType || opt.errorType === '不限' || m.errorType === opt.errorType)
      .filter((m) => !opt.type || opt.type === '全部' || m.type === opt.type)
      .filter((m) => !opt.status || opt.status === 'all' || m.status === opt.status)
      .filter((m) => !since || m.createdAt >= since)
      .filter((m) => {
        if (!keyword) return true
        return (
          (m.stem || '').toLowerCase().indexOf(keyword) !== -1 ||
          (m.knowledge || '').toLowerCase().indexOf(keyword) !== -1 ||
          (m.analysis || '').toLowerCase().indexOf(keyword) !== -1
        )
      })
      .sort((a, b) => b.createdAt - a.createdAt)
      .map(decorate)
  }

  function getMistake(id) {
    load()
    const space = getCurrentSpace()
    const found = db.mistakes.find((m) => m.id === id)
    if (!found) return null
    if (found.spaceId !== space.id) return null
    return decorate(found)
  }

  function addMistake(payload) {
    load()
    if (!payload || !(payload.stem || '').trim()) throw new Error('题干不能为空')
    const account = getAccount()
    const space = getCurrentSpace()
    const t = now()
    const record = {
      id: uid('m'),
      spaceId: space.id,
      creatorId: account.id,
      creatorName: account.nickname,
      status: 'new',
      reviewCount: 0,
      correctCount: 0,
      lastReviewedAt: 0,
      source: 'manual',
      createdAt: t,
      updatedAt: t
    }
    saveMistakeFields(record, payload)
    db.mistakes.push(record)
    persist()
    return decorate(record)
  }

  function updateMistake(id, patch) {
    load()
    const space = getCurrentSpace()
    const record = db.mistakes.find((m) => m.id === id && m.spaceId === space.id)
    if (!record) throw new Error('错题不存在或不在当前空间')
    const merged = Object.assign({}, record, patch || {})
    if (patch && typeof patch.stem === 'string') {
      merged.stem = patch.stem.trim()
      if (!merged.stem) throw new Error('题干不能为空')
    }
    if (patch && typeof patch.status === 'string' && ['new', 'review', 'mastered'].indexOf(patch.status) !== -1) {
      merged.status = patch.status
    }
    saveMistakeFields(record, merged)
    record.updatedAt = now()
    persist()
    return decorate(record)
  }

  function removeMistake(id) {
    load()
    const space = getCurrentSpace()
    const before = db.mistakes.length
    db.mistakes = db.mistakes.filter((m) => !(m.id === id && m.spaceId === space.id))
    if (db.mistakes.length === before) throw new Error('错题不存在或已被删除')
    persist()
    return true
  }

  function toggleMastered(id) {
    load()
    const space = getCurrentSpace()
    const record = db.mistakes.find((m) => m.id === id && m.spaceId === space.id)
    if (!record) throw new Error('错题不存在或不在当前空间')
    record.status = record.status === 'mastered' ? 'review' : 'mastered'
    record.updatedAt = now()
    persist()
    return decorate(record)
  }

  function addReview(id, correct) {
    load()
    const space = getCurrentSpace()
    const record = db.mistakes.find((m) => m.id === id && m.spaceId === space.id)
    if (!record) return null
    record.reviewCount = (record.reviewCount || 0) + 1
    if (correct) record.correctCount = (record.correctCount || 0) + 1
    record.lastReviewedAt = now()
    record.updatedAt = now()
    if (correct) {
      record.status = record.correctCount >= 2 ? 'mastered' : 'review'
    } else {
      record.status = 'review'
    }
    persist()
    return decorate(record)
  }

  function clearCurrentSpaceMistakes() {
    load()
    const space = getCurrentSpace()
    db.mistakes = db.mistakes.filter((m) => m.spaceId !== space.id)
    db.practices = db.practices.filter((p) => p.spaceId !== space.id)
    persist()
    return true
  }

  function restoreSeed() {
    load()
    const space = getCurrentSpace()
    const account = getAccount()
    const existing = {}
    db.mistakes
      .filter((m) => m.spaceId === space.id)
      .forEach((m) => {
        existing[(m.stem || '').trim()] = true
      })
    const seeds = buildSeedMistakes(space.id, account.id, account.nickname).filter(
      (item) => !existing[(item.stem || '').trim()]
    )
    seeds.forEach((item) => db.mistakes.push(item))
    persist()
    return seeds.length
  }

  /* ---------------- 练习 ---------------- */

  function pickPractice(options) {
    load()
    const space = getCurrentSpace()
    const opt = options || {}
    const since = opt.range && opt.range !== 'all' ? rangeSince(opt.range) : 0
    const count = Math.max(1, Math.min(50, Number(opt.count) || 10))
    const candidates = db.mistakes
      .filter((m) => m.spaceId === space.id)
      .filter((m) => !opt.subject || opt.subject === '全部' || m.subject === opt.subject)
      .filter((m) => !opt.errorType || opt.errorType === '不限' || m.errorType === opt.errorType)
      .filter((m) => !since || m.createdAt >= since)
    return shuffle(candidates).slice(0, count).map(decorate)
  }

  function savePractice(record) {
    load()
    const space = getCurrentSpace()
    const account = getAccount()
    const item = Object.assign(
      {
        id: uid('pr'),
        accountId: account.id,
        spaceId: space.id,
        createdAt: now()
      },
      record
    )
    db.practices.push(item)
    persist()
    return item
  }

  function listPractices(limit) {
    load()
    const account = getAccount()
    const space = getCurrentSpace()
    return db.practices
      .filter((p) => p.accountId === account.id && p.spaceId === space.id)
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, limit || 20)
      .map((p) => ({
        id: p.id,
        subject: p.subject || '全部',
        errorType: p.errorType || '不限',
        range: p.range || 'all',
        total: p.total || 0,
        correct: p.correct || 0,
        mode: p.mode || 'random',
        wrongCount: (p.wrongIds || []).length,
        createdText: formatDateTime(p.createdAt),
        accuracy: p.total > 0 ? Math.round((p.correct / p.total) * 100) : 0
      }))
  }

  /* ---------------- 统计 ---------------- */

  function getStats() {
    load()
    const space = getCurrentSpace()
    const account = getAccount()
    const mistakes = db.mistakes.filter((m) => m.spaceId === space.id)
    const total = mistakes.length
    const mastered = mistakes.filter((m) => m.status === 'mastered').length
    const fresh = mistakes.filter((m) => m.status === 'new').length
    const review = total - mastered - fresh

    const subjectCount = {}
    const errorCount = {}
    let reviewTotal = 0
    let correctTotal = 0
    mistakes.forEach((m) => {
      subjectCount[m.subject] = (subjectCount[m.subject] || 0) + 1
      errorCount[m.errorType] = (errorCount[m.errorType] || 0) + 1
      reviewTotal += m.reviewCount || 0
      correctTotal += m.correctCount || 0
    })

    const bySubject = SUBJECTS.filter((s) => subjectCount[s.name]).map((s) => ({
      name: s.name,
      short: s.short,
      color: s.color,
      bg: s.bg,
      count: subjectCount[s.name],
      pct: total > 0 ? Math.round((subjectCount[s.name] / total) * 100) : 0
    }))

    const byError = Object.keys(errorCount)
      .map((name) => {
        const meta = errorMeta(name)
        return {
          name,
          color: meta.color,
          bg: meta.bg,
          count: errorCount[name],
          pct: total > 0 ? Math.round((errorCount[name] / total) * 100) : 0
        }
      })
      .sort((a, b) => b.count - a.count)

    const practices = db.practices.filter((p) => p.accountId === account.id && p.spaceId === space.id)
    const weekAgo = now() - 7 * 24 * 3600 * 1000
    const weekPractices = practices.filter((p) => p.createdAt >= weekAgo).length

    const recent7 = []
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    for (let i = 6; i >= 0; i -= 1) {
      const start = today.getTime() - i * 24 * 3600 * 1000
      const end = start + 24 * 3600 * 1000
      const count = practices.filter((p) => p.createdAt >= start && p.createdAt < end).length
      const d = new Date(start)
      recent7.push({
        label: d.getMonth() + 1 + '/' + d.getDate(),
        count,
        height: Math.min(100, count * 28 + (count > 0 ? 12 : 0))
      })
    }

    return {
      total,
      mastered,
      fresh,
      review,
      masteryPct: total > 0 ? Math.round((mastered / total) * 100) : 0,
      accuracy: reviewTotal > 0 ? Math.round((correctTotal / reviewTotal) * 100) : 0,
      bySubject,
      byError,
      weekPractices,
      totalPractices: practices.length,
      recent7
    }
  }

  /* ---------------- AI 配置 ---------------- */

  function getAiConfig() {
    load()
    const account = getAccount()
    const config = db.aiConfig[account.id] || {}
    return {
      baseUrl: config.baseUrl || DEFAULT_AI.baseUrl,
      apiKey: config.apiKey || '',
      model: config.model || DEFAULT_AI.model,
      visionModel: config.visionModel || ''
    }
  }

  function saveAiConfig(config) {
    load()
    const account = getAccount()
    db.aiConfig[account.id] = {
      baseUrl: (config.baseUrl || DEFAULT_AI.baseUrl).trim(),
      apiKey: (config.apiKey || '').trim(),
      model: (config.model || DEFAULT_AI.model).trim(),
      visionModel: (config.visionModel || '').trim()
    }
    persist()
    return getAiConfig()
  }

  /* ---------------- 会员与额度（演示数据，未接支付） ---------------- */

  function getMembership() {
    load()
    const m = db.membership
    const expired = !!(m.expiresAt && m.expiresAt < now())
    return {
      plan: expired ? 'free' : m.plan,
      planName: expired ? '免费体验' : (m.planName || '免费体验'),
      credits: m.credits,
      expiresAt: m.expiresAt || 0,
      expiresText: m.expiresAt ? formatDateTime(m.expiresAt) : '长期有效',
      active: !expired,
      ledger: m.ledger.slice().reverse()
    }
  }

  function grantDemoPlan(key) {
    load()
    const plan = DEMO_PLANS[key]
    if (!plan) throw new Error('演示套餐不存在')
    const m = db.membership
    m.plan = plan.plan
    m.planName = plan.planName
    m.credits += plan.credits
    if (plan.days) m.expiresAt = now() + plan.days * 24 * 3600 * 1000
    m.ledger.push({
      id: uid('cr'),
      delta: plan.credits,
      reason: plan.planName + '（演示）',
      createdAt: now()
    })
    m.ledger = m.ledger.slice(-100)
    persist()
    return getMembership()
  }

  function useCredit(kind) {
    load()
    const m = db.membership
    if (m.expiresAt && m.expiresAt < now()) {
      m.plan = 'free'
      m.planName = '免费体验'
      m.expiresAt = 0
    }
    if (m.credits <= 0) return false
    m.credits -= 1
    m.ledger.push({
      id: uid('cr'),
      delta: -1,
      reason: kind || 'AI 调用',
      createdAt: now()
    })
    m.ledger = m.ledger.slice(-100)
    persist()
    return true
  }

  /* ---------------- 备份与迁移 ---------------- */

  function exportAll() {
    load()
    return JSON.stringify(db)
  }

  function importAll(text) {
    let parsed
    try {
      parsed = JSON.parse(text)
    } catch (error) {
      throw new Error('备份内容不是有效的 JSON')
    }
    if (!parsed || parsed.version !== DB_VERSION || !Array.isArray(parsed.accounts) || !parsed.accounts.length) {
      throw new Error('备份内容格式不匹配或已损坏')
    }
    if (!Array.isArray(parsed.spaces) || !Array.isArray(parsed.mistakes) || !Array.isArray(parsed.practices)) {
      throw new Error('备份内容缺少必要数据')
    }
    db = {
      version: DB_VERSION,
      accounts: parsed.accounts,
      currentAccountId: parsed.currentAccountId || parsed.accounts[0].id,
      spaces: parsed.spaces,
      currentSpaceByAccount: parsed.currentSpaceByAccount || {},
      mistakes: parsed.mistakes,
      practices: parsed.practices,
      aiConfig: parsed.aiConfig || {},
      membership: parsed.membership || Object.assign({}, DEFAULT_MEMBERSHIP, { ledger: [] })
    }
    ensureMembership()
    if (!accountById(db.currentAccountId)) db.currentAccountId = db.accounts[0].id
    bootstrap()
    return true
  }

  CTB.repo = {
    bootstrap,
    listAccounts,
    getCurrentAccount,
    createAccount,
    switchAccount,
    renameAccount,
    listSpaces,
    getCurrentSpace,
    getSpaceMembers,
    createSpace,
    joinSpace,
    switchSpace,
    leaveSpace,
    listMistakes,
    getMistake,
    addMistake,
    updateMistake,
    removeMistake,
    toggleMastered,
    addReview,
    clearCurrentSpaceMistakes,
    restoreSeed,
    pickPractice,
    savePractice,
    listPractices,
    getStats,
    getAiConfig,
    saveAiConfig,
    getMembership,
    grantDemoPlan,
    useCredit,
    exportAll,
    importAll,
    decorate
  }
})(window.CTB = window.CTB || {})
