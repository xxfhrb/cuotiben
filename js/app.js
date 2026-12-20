(function (CTB) {
  const { ui, repo, ai } = CTB

  const state = {
    mistakeFilter: null,
    editorDraft: null,
    editorCache: null,
    runSession: null,
    batchQueue: null,  // 整卷框选逐框手动录入队列 { image, boxes, total, done }
    paperSelectedIds: null // 从错题库批量勾选带入组卷的错题 id 列表
  }

  const NAV_MAP = {
    home: 'home',
    mistakes: 'mistakes',
    detail: 'mistakes',
    editor: 'mistakes',
    capture: 'mistakes',
    batch: 'mistakes',
    practice: 'practice',
    run: 'practice',
    paper: 'paper',
    me: 'me',
    stats: 'me',
    space: 'me',
    ai: 'me',
    member: 'me'
  }

  const TITLES = {
    home: '知错本 · 中学全科错题本',
    mistakes: '错题库 · 知错本',
    detail: '错题详情 · 知错本',
    editor: '录入错题 · 知错本',
    capture: '拍照录题 · 知错本',
    batch: '整卷框选录入 · 知错本',
    practice: '随机组题 · 知错本',
    run: '错题练习 · 知错本',
    paper: '组卷打印 · 知错本',
    me: '我的 · 知错本',
    stats: '学习统计 · 知错本',
    space: '协作空间 · 知错本',
    ai: 'AI 模型设置 · 知错本',
    member: '会员中心 · 知错本'
  }

  let currentView = null
  let currentName = ''
  const figurePending = {}

  function parseHash() {
    const raw = (window.location.hash || '#/home').replace(/^#\/?/, '')
    const clean = raw.split('?')[0]
    let parts = clean.split('/').filter(Boolean)
    try {
      parts = parts.map((part) => decodeURIComponent(part))
    } catch (error) {
      // keep raw parts
    }
    return { name: parts[0] || 'home', params: { id: parts[1] || '' } }
  }

  function highlightNav(name) {
    const key = NAV_MAP[name] || ''
    const nodes = document.querySelectorAll('[data-nav]')
    for (let i = 0; i < nodes.length; i += 1) {
      const node = nodes[i]
      if (node.dataset.nav === key) node.classList.add('is-active')
      else node.classList.remove('is-active')
    }
  }

  function refreshChrome() {
    const ready = ai.isConfigured()
    const chip = document.getElementById('aiChip')
    const text = document.getElementById('aiChipText')
    if (chip) {
      if (ready) chip.classList.add('is-ready')
      else chip.classList.remove('is-ready')
    }
    if (text) text.textContent = ready ? 'AI 已配置' : 'AI 未配置'
  }

  function render() {
    const parsed = parseHash()
    const name = CTB.views[parsed.name] ? parsed.name : 'notfound'
    const view = CTB.views[name]
    const el = document.getElementById('view')
    if (!el) return
    if (currentView && currentView.destroy) currentView.destroy()
    currentView = view
    currentName = parsed.name
    document.title = TITLES[name] || '知错本'
    highlightNav(parsed.name)
    view.mount(el, parsed.params)
    window.scrollTo(0, 0)
  }

  function navigate(path, options) {
    const clean = String(path || '/home')
    const target = '#' + (clean.charAt(0) === '/' ? clean : '/' + clean)
    if (options && options.replace) {
      window.location.replace(target)
      return
    }
    if (window.location.hash === target) {
      render()
      return
    }
    window.location.hash = target
  }

  function back(fallback) {
    if (window.history.length > 1) {
      window.history.back()
    } else {
      navigate(fallback || '/home')
    }
  }

  // 老错题可能只有含作答的整图，没有干净插图：自动定位印刷插图并裁剪缓存
  function ensureFigure(item) {
    if (!item || item.figureImage || !item.image || item.__figureChecked) return Promise.resolve(null)
    if (!ai.isConfigured()) return Promise.resolve(null)
    item.__figureChecked = true
    const key = String(item.id || item.image.slice(0, 120))
    if (figurePending[key]) return figurePending[key]
    const task = (async () => {
      const box = await ai.locateFigure(item.image)
      if (!box) return null
      const cropped = await ui.cropFigure(item.image, box, { maxSide: 1280, quality: 0.72 })
      if (!cropped) return null
      if (item.id) {
        try {
          repo.updateMistake(item.id, { figureImage: cropped })
        } catch (error) {
          // 练习会话内仍可用裁剪结果，保存失败不影响本次做题
        }
      }
      item.figureImage = cropped
      item.image = ''
      item.hasFigure = true
      item.hasImage = false
      return cropped
    })()
      .catch(() => null)
      .then((result) => {
        delete figurePending[key]
        return result
      })
    figurePending[key] = task
    return task
  }

  async function ensureSessionFigures(session) {
    if (!session || !Array.isArray(session.items)) return false
    let changed = false
    for (const item of session.items) {
      const figure = await ensureFigure(item)
      if (figure) changed = true
    }
    return changed
  }

  function startSession(session) {
    state.runSession = session
    navigate('/run')
  }

  async function boot() {
    try {
      await CTB.store.init()
    } catch (error) {
      // fall through: store falls back to memory
    }
    try {
      repo.bootstrap()
    } catch (error) {
      console.error(error)
      ui.toast('初始化数据失败：' + ((error && error.message) || '未知错误'), 'err')
    }
    refreshChrome()
    window.addEventListener('hashchange', render)
    if (!window.location.hash) {
      window.location.replace('#/home')
    }
    render()
  }

  CTB.app = {
    state,
    navigate,
    back,
    startSession,
    ensureFigure,
    ensureSessionFigures,
    refreshChrome,
    render,
    get currentName() {
      return currentName
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot)
  } else {
    boot()
  }
})(window.CTB = window.CTB || {})
