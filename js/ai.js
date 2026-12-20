(function (CTB) {
  const repo = CTB.repo
  const {
    SUBJECT_NAMES,
    TYPES,
    ERROR_TYPE_NAMES,
    ANGLES,
    matchLossReason,
    lossReasonPromptText
  } = CTB.constants
  const { shuffle } = CTB.format

  const SYSTEM_PROMPT =
    '你是一位经验丰富、耐心细致的中学全科老师，熟悉数学、语文、英语、物理、化学、生物、历史、地理、道德与法治等学科。' +
    '你擅长识别题目、定位错因、给出分步解析和可执行的改进建议。只输出合法 JSON，不要输出 Markdown 代码块或任何多余说明。'

  function getConfig() {
    return repo.getAiConfig()
  }

  function isConfigured() {
    const cfg = getConfig()
    return !!(cfg.apiKey && cfg.baseUrl && cfg.model)
  }

  function requireConfig() {
    const cfg = getConfig()
    if (!cfg.apiKey || !cfg.baseUrl || !cfg.model) {
      const err = new Error('尚未配置 AI 模型，请先到「我的 → AI 模型设置」填写模型接口与密钥')
      err.code = 'NO_AI_CONFIG'
      throw err
    }
    return cfg
  }

  function endpointOf(baseUrl) {
    const clean = (baseUrl || '').trim().replace(/\/+$/, '')
    if (/\/chat\/completions$/.test(clean)) return clean
    return clean + '/chat/completions'
  }

  async function chat(messages, options) {
    const cfg = requireConfig()
    const opt = options || {}
    const body = {
      model: opt.model || cfg.model,
      messages,
      temperature: opt.temperature === undefined ? 0.7 : opt.temperature,
      stream: false
    }
    if (opt.json !== false) body.response_format = { type: 'json_object' }

    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
    const timer = controller ? setTimeout(() => controller.abort(), 60000) : null
    let response
    try {
      response = await fetch(endpointOf(cfg.baseUrl), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + cfg.apiKey
        },
        body: JSON.stringify(body),
        signal: controller ? controller.signal : undefined
      })
    } catch (error) {
      if (timer) clearTimeout(timer)
      if (error && error.name === 'AbortError') {
        throw new Error('AI 响应超时，请稍后重试或更换更快的模型')
      }
      throw new Error(
        '无法连接 AI 服务：请检查接口地址与网络。若浏览器因跨域（CORS）拦截了请求，请改用支持浏览器直连的接口地址，或通过本机代理访问'
      )
    }
    let raw = ''
    try {
      raw = await response.text()
    } catch (error) {
      raw = ''
    }
    if (timer) clearTimeout(timer)

    let data = {}
    try {
      data = raw ? JSON.parse(raw) : {}
    } catch (error) {
      data = {}
    }
    if (!response.ok) {
      let message = 'AI 服务返回错误（HTTP ' + response.status + '）'
      if (data && data.error) {
        if (typeof data.error === 'string') message = data.error
        else if (data.error.message) message = data.error.message
      }
      throw new Error(message)
    }
    const choices = data.choices || []
    const message = choices[0] && choices[0].message
    let content = message ? message.content : ''
    if (Array.isArray(content)) {
      content = content.map((part) => (typeof part === 'string' ? part : part.text || '')).join('')
    }
    if (!content) throw new Error('AI 没有返回内容，请检查模型名称是否可用')
    return String(content)
  }

  function extractJson(text) {
    const clean = String(text || '')
      .trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
    try {
      return JSON.parse(clean)
    } catch (error) {
      const start = clean.indexOf('{')
      const end = clean.lastIndexOf('}')
      if (start !== -1 && end > start) {
        try {
          return JSON.parse(clean.slice(start, end + 1))
        } catch (inner) {
          // ignore
        }
      }
      const aStart = clean.indexOf('[')
      const aEnd = clean.lastIndexOf(']')
      if (aStart !== -1 && aEnd > aStart) {
        try {
          return JSON.parse(clean.slice(aStart, aEnd + 1))
        } catch (inner2) {
          // ignore
        }
      }
      throw new Error('AI 返回内容格式异常，请重试')
    }
  }

  function asString(value) {
    if (value === null || value === undefined) return ''
    if (typeof value === 'string') return value.trim()
    if (Array.isArray(value)) return value.map(asString).filter(Boolean).join('\n')
    if (typeof value === 'object') {
      if (value.text) return String(value.text)
      if (value.content) return String(value.content)
      if (value.detail) return String(value.detail)
      return ''
    }
    return String(value)
  }

  function asSteps(value) {
    if (Array.isArray(value)) {
      return value
        .map((item) => {
          if (typeof item === 'string') return item.trim()
          if (item && typeof item === 'object') {
            const title = item.title || item.step || ''
            const detail = item.detail || item.content || ''
            return (title && detail ? title + '：' + detail : title || detail).trim()
          }
          return ''
        })
        .filter(Boolean)
    }
    if (typeof value === 'string') {
      return value
        .split(/\n+/)
        .map((line) => line.replace(/^\s*\d+[.、)]\s*/, '').trim())
        .filter(Boolean)
    }
    return []
  }

  function asOptions(value) {
    if (Array.isArray(value)) {
      return value
        .map((item, index) => {
          const text = asString(item)
          if (!text) return ''
          if (/^[A-H][.、:)．]/.test(text)) return text
          return String.fromCharCode(65 + index) + '. ' + text
        })
        .filter(Boolean)
    }
    if (typeof value === 'string') {
      return value.split(/\n+/).map((line) => line.trim()).filter(Boolean)
    }
    return []
  }

  function pickFrom(value, allowed, fallback) {
    const text = asString(value)
    if (allowed.indexOf(text) !== -1) return text
    return fallback
  }

  // 失分原因原文库：AI 只能从对应学科清单中原样选填，不允许改写或概括
  function errorTypeRule(subject) {
    if (subject && lossReasonPromptText(subject)) {
      return (
        'errorType：必须从下面「' + subject + '失分原因原文清单」中选出与本题最贴近的一条，并原样填入；不得改写、概括、翻译或新增文字。\n' +
        lossReasonPromptText(subject) + '\n'
      )
    }
    return (
      'errorType：先判断 subject，再从下面对应学科的「失分原因原文清单」中选出与本题最贴近的一条，并原样填入；不得改写、概括、翻译或新增文字；若 subject 为「其他」，errorType 填「其他」。\n' +
      lossReasonPromptText() + '\n'
    )
  }

  function normalizeQuestionResult(raw, fallback) {
    const base = fallback || {}
    const data = raw && typeof raw === 'object' ? raw : {}
    const subject = pickFrom(data.subject, SUBJECT_NAMES, base.subject || '其他')
    const type = pickFrom(data.type, TYPES, base.type || '解答')
    const rawErrorType = data.errorType !== undefined ? data.errorType : base.errorType
    // 近似措辞统一规整为自查表原文；原文与既有通用错因保持原样
    const errorType = matchLossReason(rawErrorType, subject) || pickFrom(rawErrorType, ERROR_TYPE_NAMES, base.errorType || '其他')
    return {
      subject,
      type,
      errorType,
      knowledge: asString(data.knowledge) || base.knowledge || '',
      stem: asString(data.stem) || base.stem || '',
      options: asOptions(data.options !== undefined ? data.options : base.options),
      myAnswer: asString(data.myAnswer) || base.myAnswer || '',
      answer: asString(data.answer) || base.answer || '',
      analysis: asString(data.analysis) || base.analysis || '',
      steps: asSteps(data.steps !== undefined ? data.steps : base.steps),
      causeAnalysis: asString(data.causeAnalysis) || base.causeAnalysis || '',
      suggestion: asString(data.suggestion) || base.suggestion || ''
    }
  }

  function buildQuestionBlock(payload) {
    const lines = []
    lines.push('学科：' + (payload.subject || '未知'))
    lines.push('题型：' + (payload.type || '未知'))
    if (payload.knowledge) lines.push('知识点：' + payload.knowledge)
    lines.push('题干：' + (payload.stem || ''))
    if (payload.options && payload.options.length) lines.push('选项：\n' + payload.options.join('\n'))
    if (payload.myAnswer) lines.push('学生错误作答：' + payload.myAnswer)
    if (payload.answer) lines.push('参考答案：' + payload.answer)
    if (payload.analysis) lines.push('已有解析：' + payload.analysis)
    if (payload.errorType) lines.push('已有错因：' + payload.errorType)
    return lines.join('\n')
  }

  async function identifyImage(imageDataUrl) {
    const cfg = requireConfig()
    if (!imageDataUrl) throw new Error('请先选择题目图片')
    let url = String(imageDataUrl)
    if (url.indexOf('data:') !== 0) url = 'data:image/jpeg;base64,' + url
    const model = cfg.visionModel || cfg.model
    const prompt =
      '请识别这张图片中的题目，并完成错因分析。返回 JSON，字段如下：\n' +
      'subject：学科，必须是 ' + SUBJECT_NAMES.join('、') + ' 之一；\n' +
      'type：题型，必须是 ' + TYPES.join('、') + ' 之一；\n' +
      errorTypeRule() +
      'knowledge：知识点（简短，如“二次函数 · 单调性”）；\n' +
      'stem：完整题干（可包含选项则把选项单独放进 options）；\n' +
      'options：选项数组，如 ["A. ...","B. ..."]，没有填空数组；\n' +
      'myAnswer：图片中学生写下的错误作答（看不清填空字符串）；\n' +
      'answer：正确答案；\n' +
      'analysis：面向中学生的详细解析；\n' +
      'steps：分步解题思路数组（3-5 步）；\n' +
      'causeAnalysis：学生做错的原因分析；\n' +
      'suggestion：下次避免此类错误的具体建议；\n' +
      'figureBox：若原题带有印刷的插图/图形（如几何图、电路图、函数图、表格，不含学生手写作答），给出该插图在图片中的矩形 { "x": 0.1, "y": 0.2, "w": 0.4, "h": 0.3 }（0~1 比例，相对整张图片），没有插图则为 null。\n' +
      '若图片中没有手写作答，myAnswer 留空。'
    const content = [
      { type: 'text', text: prompt },
      { type: 'image_url', image_url: { url } }
    ]
    const text = await chat(
      [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content }
      ],
      { model, temperature: 0.4 }
    )
    const data = extractJson(text)
    const result = normalizeQuestionResult(data, {})
    // 原题插图区域（不含手写作答），用于练习/组卷时在题干中配干净的图
    result.figureBox = firstBox(data.figureBox)
    return result
  }

  // 规整单个矩形（支持 [x,y,w,h] / {x,y,w,h} / {x1,y1,x2,y2} / {left,top,width,height}）
  function normalizeBox(raw) {
    const boxes = normalizeBoxes(raw && typeof raw === 'object' && !Array.isArray(raw) &&
      (raw.boxes || raw.items || raw.regions || raw.results) ? raw : [raw])
    return boxes.length ? boxes[0] : null
  }

  // 批改整张未作答试卷：AI 逐题判定对错，返回每道题的框、判定结果与识别信息
  async function gradePaper(imageDataUrl) {
    const cfg = requireConfig()
    if (!imageDataUrl) throw new Error('请先选择试卷图片')
    let url = String(imageDataUrl)
    if (url.indexOf('data:') !== 0) url = 'data:image/jpeg;base64,' + url
    const model = cfg.visionModel || cfg.model
    const prompt =
      '请批改这张试卷照片，逐题判断学生作答是否正确，并把每一道题都框出来。\n' +
      '返回 JSON：{ "items": [ { "x": 0.1, "y": 0.2, "w": 0.5, "h": 0.08, "isWrong": true, "subject": "数学", "type": "单选", "errorType": "计算失误（符号、去括号、分式运算）", "knowledge": "知识点", "stem": "完整题干", "options": ["A. ..."], "myAnswer": "学生作答", "answer": "正确答案", "analysis": "详细解析", "steps": ["步骤"], "causeAnalysis": "错因", "suggestion": "建议", "figureBox": null } ] }。\n' +
      '字段说明：\n' +
      'x、y、w、h 是 0~1 的小数，表示该题相对整张图片的位置和大小（左上角 x/y，宽 w、高 h）；\n' +
      'isWrong：该题学生作答是否错误（true 错误 / false 正确）；\n' +
      'subject 必须是 ' + SUBJECT_NAMES.join('、') + ' 之一；\n' +
      'type 必须是 ' + TYPES.join('、') + ' 之一；\n' +
      errorTypeRule() +
      'figureBox：若原题带印刷插图/图形（不含手写作答），给出插图矩形 {"x":0.1,"y":0.2,"w":0.4,"h":0.3}（0~1），否则 null。\n' +
      '只输出 JSON，不要输出 Markdown 代码块或任何多余说明。'
    const content = [
      { type: 'text', text: prompt },
      { type: 'image_url', image_url: { url } }
    ]
    const text = await chat(
      [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content }
      ],
      { model, temperature: 0.2 }
    )
    const data = extractJson(text)
    const rawItems = Array.isArray(data) ? data : data.items || data.questions || []
    if (!Array.isArray(rawItems)) return []
    const items = []
    rawItems.forEach((raw) => {
      if (!raw || typeof raw !== 'object') return
      const box = normalizeBox(raw)
      if (!box) return
      const q = normalizeQuestionResult(raw, {})
      items.push(Object.assign(q, {
        box,
        isWrong: raw.isWrong === true || raw.isWrong === 'true' || raw.wrong === true,
        figureBox: firstBox(raw.figureBox)
      }))
    })
    return items
  }

  function firstBox(raw) {
    if (!raw) return null
    return normalizeBox(raw)
  }

  function randomAngle() {
    return shuffle(ANGLES)[0]
  }

  async function diagnose(payload, options) {
    const opt = options || {}
    const angle = opt.angle || randomAngle()
    requireConfig()
    const prompt =
      '请以「' + angle.key + '」为主要视角（' + angle.text + '），诊断下面这道错题。\n' +
      '返回 JSON，字段：\n' +
      errorTypeRule(payload.subject) +
      'knowledge：知识点；\n' +
      'causeAnalysis：结合学生作答的错因分析（2-4 句，具体、不空泛）；\n' +
      'analysis：正确、清晰的解题解析；\n' +
      'steps：分步解题思路数组；\n' +
      'answer：正确答案；\n' +
      'suggestion：可执行的改进建议。\n\n' +
      '题目信息：\n' + buildQuestionBlock(payload)
    const temperature = 0.5 + Math.random() * 0.4
    const text = await chat(
      [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: prompt }
      ],
      { temperature }
    )
    const result = normalizeQuestionResult(extractJson(text), payload)
    result.angleKey = angle.key
    result.angleText = angle.text
    return result
  }

  async function explain(payload) {
    requireConfig()
    const prompt =
      '请为下面这道错题写出讲解。返回 JSON，字段：\n' +
      'answer：正确答案；\n' +
      'analysis：通俗易懂的详细解析；\n' +
      'steps：分步解题思路数组；\n' +
      'knowledge：本题知识点；\n' +
      'suggestion：易错提醒与改进建议。\n\n' +
      '题目信息：\n' + buildQuestionBlock(payload)
    const text = await chat(
      [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: prompt }
      ],
      { temperature: 0.5 }
    )
    const data = extractJson(text)
    const result = normalizeQuestionResult(data, payload)
    result.knowledge = asString(data.knowledge) || payload.knowledge || ''
    return result
  }

  async function generateSimilar(payload, count) {
    requireConfig()
    const n = count || 2
    const prompt =
      '请根据下面这道错题，出 ' + n + ' 道考查相同知识点、相同题型的同类变式题（难度与原题相当，数字或情境可变化，不要照抄原题）。\n' +
      '返回 JSON：{ "items": [ { "type": "题型", "stem": "题干", "options": ["A. ..."], "answer": "答案", "analysis": "简要解析" } ] }。\n' +
      '题型只能是 ' + TYPES.join('、') + '。\n\n原题信息：\n' + buildQuestionBlock(payload)
    const text = await chat(
      [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: prompt }
      ],
      { temperature: 0.8 }
    )
    const data = extractJson(text)
    const rawItems = Array.isArray(data) ? data : data.items || data.questions || []
    const items = rawItems
      .map((item) => ({
        type: pickFrom(item.type, TYPES, payload.type || '解答'),
        stem: asString(item.stem || item.question),
        options: asOptions(item.options),
        answer: asString(item.answer),
        analysis: asString(item.analysis || item.explanation),
        knowledge: payload.knowledge || '',
        subject: payload.subject || '其他',
        errorType: payload.errorType || '其他'
      }))
      .filter((item) => item.stem)
    if (!items.length) throw new Error('AI 没有返回可用的同类题，请重试')
    return items.slice(0, n)
  }

  // 把模型返回的矩形框规整为 0~1 的比例坐标；兼容常见字段名与 0~1000 的像素/千分比坐标
  function normalizeBoxes(raw) {
    let list = []
    if (Array.isArray(raw)) list = raw
    else if (raw && typeof raw === 'object') {
      list = raw.boxes || raw.items || raw.regions || raw.results || []
    }
    if (!Array.isArray(list)) return []
    const num = (v, scale) => {
      const n = Number(v)
      if (!isFinite(n)) return null
      return scale === 1000 ? n / 1000 : n
    }
    const result = []
    list.forEach((item) => {
      if (!item || typeof item !== 'object') return
      let x, y, w, h
      if (Array.isArray(item)) {
        x = num(item[0]); y = num(item[1]); w = num(item[2]); h = num(item[3])
      } else {
        // 千分比坐标：任一数值明显大于 1 时按比例换算
        const vals = [item.x, item.y, item.w, item.h, item.x1, item.y1, item.x2, item.y2]
        const scale = vals.some((v) => Number(v) > 1.5) ? 1000 : 1
        if (item.x !== undefined && item.y !== undefined && item.w !== undefined && item.h !== undefined) {
          x = num(item.x, scale); y = num(item.y, scale); w = num(item.w, scale); h = num(item.h, scale)
        } else if (item.x1 !== undefined && item.y1 !== undefined && item.x2 !== undefined && item.y2 !== undefined) {
          x = num(item.x1, scale); y = num(item.y1, scale)
          w = num(item.x2, scale) - x; h = num(item.y2, scale) - y
        } else if (item.left !== undefined && item.top !== undefined && item.width !== undefined && item.height !== undefined) {
          x = num(item.left, scale); y = num(item.top, scale); w = num(item.width, scale); h = num(item.height, scale)
        }
      }
      if ([x, y, w, h].some((v) => v === null || !isFinite(v))) return
      // 统一裁剪到图片范围内
      x = Math.min(1, Math.max(0, x))
      y = Math.min(1, Math.max(0, y))
      w = Math.min(1 - x, Math.max(0, w))
      h = Math.min(1 - y, Math.max(0, h))
      if (w >= 0.02 && h >= 0.02) result.push({ x, y, w, h })
    })
    return result
  }

  // 识别整张批改试卷上「打了叉」或「题号前画圈」的题目，返回每个题目的归一化框
  async function detectMarkedAreas(imageDataUrl) {
    const cfg = requireConfig()
    if (!imageDataUrl) throw new Error('请先选择试卷图片')
    let url = String(imageDataUrl)
    if (url.indexOf('data:') !== 0) url = 'data:image/jpeg;base64,' + url
    const model = cfg.visionModel || cfg.model
    const prompt =
      '请仔细观察这张批改过的试卷照片，找出所有「需要改错的题目」。需要框选的题目有两类：\n' +
      '1) 被老师用笔打了叉（× 或 ✗）判错的题目；\n' +
      '2) 在题号前面被用笔画了圈（○ 圆圈）标记的题目。\n' +
      '请为每一道这样的题目给出一个矩形框，完整覆盖该题的题干、选项和手写作答区域，但不要框进相邻的其他题目。\n' +
      '只输出 JSON，格式：{ "boxes": [ { "x": 0.1, "y": 0.2, "w": 0.5, "h": 0.08 } ] }。\n' +
      '其中 x、y、w、h 都是 0~1 之间的小数，表示相对整张图片宽高的比例：x、y 是框的左上角坐标，w、h 是框的宽和高。\n' +
      '如果没有找到任何被标记的题目，返回 { "boxes": [] }。不要输出 Markdown 代码块或任何多余说明。'
    const content = [
      { type: 'text', text: prompt },
      { type: 'image_url', image_url: { url } }
    ]
    const text = await chat(
      [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content }
      ],
      { model, temperature: 0.2 }
    )
    return normalizeBoxes(extractJson(text))
  }

  // 从已有作答照片中定位印刷原题插图（电路图/几何图/函数图/表格等），排除手写答案与批改符号
  async function locateFigure(imageDataUrl) {
    const cfg = requireConfig()
    if (!imageDataUrl) throw new Error('请先选择题目图片')
    let url = String(imageDataUrl)
    if (url.indexOf('data:') !== 0) url = 'data:image/jpeg;base64,' + url
    const model = cfg.visionModel || cfg.model
    const prompt =
      '请从这张题目照片中找出印刷的原题插图/图形/图表（例如几何图、电路图、函数图像、表格、实验装置图），只框出插图本身。\n' +
      '不要框题干文字、选项文字、学生手写作答、打叉、画圈、勾画、批改符号；也不要把整道题或整页照片当作插图。\n' +
      '若有多块相邻插图，请给出一个能完整覆盖这些插图的最小矩形。\n' +
      '返回 JSON：{"figureBox":{"x":0.1,"y":0.2,"w":0.4,"h":0.3}}；x/y/w/h 是 0~1 比例，左上角为原点。没有印刷插图则返回 {"figureBox":null}。\n' +
      '只输出 JSON，不要 Markdown 代码块或多余说明。'
    const content = [
      { type: 'text', text: prompt },
      { type: 'image_url', image_url: { url } }
    ]
    const text = await chat(
      [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content }
      ],
      { model, temperature: 0.2 }
    )
    const data = extractJson(text)
    return firstBox(data.figureBox || data.box || (data.boxes && data.boxes[0]) || null)
  }

  // 根据多选错题批量生成同类题卷（每道错题出 1 道同类变式题）
  async function generateSimilarPaper(items) {
    requireConfig()
    if (!Array.isArray(items) || !items.length) throw new Error('请先选择错题')
    const sources = items.slice(0, 20)
    const blocks = sources.map((m, index) => {
      const lines = []
      lines.push((index + 1) + '. 学科：' + (m.subject || '未知') + '；题型：' + (m.type || '未知'))
      if (m.knowledge) lines.push('   知识点：' + m.knowledge)
      lines.push('   题干：' + (m.stem || '').slice(0, 200))
      if (m.options && m.options.length) lines.push('   选项：' + m.options.join(' '))
      lines.push('   正确答案：' + (m.answer || '未知'))
      return lines.join('\n')
    })
    const prompt =
      '请根据下面每道错题，各出 1 道考查相同知识点、相同题型的同类变式题（难度相当，数字或情境可变化，不要照抄原题）。\n' +
      '返回 JSON：{ "items": [ { "sourceIndex": 1, "type": "题型", "stem": "题干", "options": ["A. ..."], "answer": "答案", "analysis": "简要解析", "knowledge": "知识点" } ] }。\n' +
      'sourceIndex 对应下面题目的序号；每题都要返回。题型只能是 ' + TYPES.join('、') + '。\n\n' +
      '错题列表：\n' + blocks.join('\n\n')
    const text = await chat(
      [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: prompt }
      ],
      { temperature: 0.8 }
    )
    const data = extractJson(text)
    const rawItems = Array.isArray(data) ? data : data.items || data.questions || []
    const result = []
    ;(Array.isArray(rawItems) ? rawItems : []).forEach((item) => {
      if (!item || typeof item !== 'object') return
      const stem = asString(item.stem || item.question)
      if (!stem) return
      const idx = Math.max(0, Math.min(sources.length - 1, (Number(item.sourceIndex) || 1) - 1))
      const src = sources[idx]
      result.push({
        id: 'ai_' + idx + '_' + Date.now().toString(36),
        subject: src.subject || '其他',
        subjectShort: src.subjectShort || '',
        subjectBg: src.subjectBg || '',
        subjectColor: src.subjectColor || '',
        type: pickFrom(item.type, TYPES, src.type || '解答'),
        errorType: src.errorType || '其他',
        errorBg: src.errorBg || '',
        errorColor: src.errorColor || '',
        knowledge: asString(item.knowledge) || src.knowledge || '',
        stem,
        options: asOptions(item.options),
        answer: asString(item.answer),
        analysis: asString(item.analysis),
        steps: [],
        myAnswer: '',
        causeAnalysis: '',
        suggestion: '',
        // 带原题插图，重做时题干配图但不泄露作答
        hasImage: !!src.figureImage,
        figureImage: src.figureImage || '',
        image: ''
      })
    })
    if (!result.length) throw new Error('AI 没有返回可用的同类题，请重试')
    return result
  }

  async function testConnection() {
    const cfg = requireConfig()
    const text = await chat(
      [
        { role: 'system', content: '你是一个连通性测试助手，只输出 JSON。' },
        { role: 'user', content: '请只返回 {"ok": true, "msg": "pong"}' }
      ],
      { temperature: 0, json: true }
    )
    const data = extractJson(text)
    if (!data || data.ok !== true) throw new Error('模型返回格式不符合预期')
    return { model: cfg.model }
  }

  CTB.ai = {
    getConfig,
    isConfigured,
    identifyImage,
    detectMarkedAreas,
    locateFigure,
    gradePaper,
    diagnose,
    explain,
    generateSimilar,
    generateSimilarPaper,
    testConnection,
    randomAngle
  }
})(window.CTB = window.CTB || {})
