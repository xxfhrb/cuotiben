(function (CTB) {
  const { ui, repo, ai, format, constants: C } = CTB
  const e = ui.esc
  CTB.views = CTB.views || {}

  function defaultFilters() {
    return {
      subject: '全部',
      keyword: '',
      type: '全部',
      errorType: '不限',
      range: 'all',
      status: 'all',
      limit: 20,
      modal: null,
      selectMode: false,
      selectedIds: []
    }
  }

  function mistakeCard(item, state) {
    const sourceTag =
      item.source === 'photo'
        ? '<span class="tag tag-warm">' + ui.icon('camera', 12) + '拍照录入</span>'
        : ''
    const s = state || {}
    const checked = !!(s.selectedIds && s.selectedIds.indexOf(item.id) !== -1)
    const selectBox = s.selectMode
      ? '<span class="mc-check' + (checked ? ' is-checked' : '') + '" data-act="toggle-select" data-id="' +
        e(item.id) + '" role="checkbox" aria-checked="' + (checked ? 'true' : 'false') + '">' +
        (checked ? ui.icon('check', 14) : '') + '</span>'
      : ''
    return (
      '<article class="mistake-card card' + (checked ? ' is-selected' : '') + '" data-act="' +
      (s.selectMode ? 'toggle-select' : 'open-detail') + '" data-id="' +
      e(item.id) +
      '" role="link" tabindex="0">' +
      selectBox +
      '<div class="card-top">' +
      '<span class="tag" style="background:' +
      e(item.subjectBg) +
      ';color:' +
      e(item.subjectColor) +
      '">' +
      e(item.subject) +
      '</span>' +
      '<span class="tag" style="background:' +
      e(item.errorBg) +
      ';color:' +
      e(item.errorColor) +
      '">' +
      e(item.errorType) +
      '</span>' +
      '<span class="tag tag-muted">' +
      e(item.type) +
      '</span>' +
      sourceTag +
      '<span class="status status-' +
      e(item.status) +
      '">' +
      e(item.statusLabel) +
      '</span>' +
      '</div>' +
      '<p class="mc-stem">' +
      e(item.excerpt) +
      '</p>' +
      (item.hasImage ? '<div class="mc-thumb"><img src="' + e(item.image) + '" alt="题目图片" loading="lazy"></div>' : '') +
      '<div class="mc-meta">' +
      '<span>' +
      e(item.createdText) +
      (item.knowledge ? ' · ' + e(item.knowledge) : '') +
      (item.reviewCount ? ' · 已练 ' + item.reviewCount + ' 次' : '') +
      '</span>' +
      (s.selectMode
        ? ''
        : '<button type="button" class="link-btn" data-act="quick-redo" data-id="' +
          e(item.id) + '">单题重做</button>') +
      '</div>' +
      '</article>'
    )
  }

  function selectsRow(state) {
    const typeOptions = ['全部'].concat(C.TYPES)
      .map((t) => '<option value="' + e(t) + '"' + (state.type === t ? ' selected' : '') + '>' + e(t) + '</option>')
      .join('')
    const errorOptions = ['不限'].concat(C.ERROR_TYPE_NAMES, C.ALL_LOSS_REASONS)
      .map((t) => '<option value="' + e(t) + '"' + (state.errorType === t ? ' selected' : '') + '>' + e(t) + '</option>')
      .join('')
    const rangeOptions = C.RANGE_OPTIONS.map(
      (r) => '<option value="' + e(r.key) + '"' + (state.range === r.key ? ' selected' : '') + '>' + e(r.label) + '</option>'
    ).join('')
    const statusOptions = C.STATUS_OPTIONS.map(
      (s) => '<option value="' + e(s.key) + '"' + (state.status === s.key ? ' selected' : '') + '>' + e(s.label) + '</option>'
    ).join('')
    return (
      '<div class="filter-row">' +
      '<label class="select-wrap"><span>题型</span><select data-select="type">' +
      typeOptions +
      '</select></label>' +
      '<label class="select-wrap"><span>错因</span><select data-select="errorType">' +
      errorOptions +
      '</select></label>' +
      '<label class="select-wrap"><span>收录时间</span><select data-select="range">' +
      rangeOptions +
      '</select></label>' +
      '<label class="select-wrap"><span>状态</span><select data-select="status">' +
      statusOptions +
      '</select></label>' +
      '</div>'
    )
  }

  const view = ui.createView({
    setup() {
      this.state = defaultFilters()
      const incoming = CTB.app.state.mistakeFilter
      CTB.app.state.mistakeFilter = null
      if (incoming && incoming.subject) this.state.subject = incoming.subject
    },

    filtered() {
      const s = this.state
      return repo.listMistakes({
        subject: s.subject,
        keyword: s.keyword,
        type: s.type,
        errorType: s.errorType,
        range: s.range,
        status: s.status
      })
    },

    isFiltered() {
      const s = this.state
      return !!(
        s.keyword.trim() ||
        s.subject !== '全部' ||
        s.type !== '全部' ||
        s.errorType !== '不限' ||
        s.range !== 'all' ||
        s.status !== 'all'
      )
    },

    regionHtml() {
      const s = this.state
      const list = this.filtered()
      const shown = list.slice(0, s.limit)
      let html =
        '<div class="list-summary"><span>筛选出 <b>' +
        list.length +
        '</b> 题</span>' +
        (this.isFiltered() ? '<button type="button" class="link-btn" data-act="reset">重置筛选</button>' : '') +
        '</div>'
      if (list.length) {
        html += '<div class="mistake-list">' + shown.map((item) => mistakeCard(item, s)).join('') + '</div>'
        if (list.length > shown.length) {
          html +=
            '<button type="button" class="btn btn-ghost load-more" data-act="load-more">加载更多（还有 ' +
            (list.length - shown.length) +
            ' 题）</button>'
        }
      } else {
        html +=
          '<div class="card empty">' +
          '<span class="empty-icon">' +
          ui.icon(this.isFiltered() ? 'search' : 'book', 28) +
          '</span>' +
          '<p class="empty-title">' +
          (this.isFiltered() ? '没有找到匹配的错题' : '错题本还是空的') +
          '</p>' +
          '<p class="empty-desc">' +
          (this.isFiltered()
            ? '换个学科或筛选条件试试，也可以重置筛选查看全部错题。'
            : '点击右上角「录入错题」，拍照识别或手动输入第一道错题。') +
          '</p>' +
          (this.isFiltered()
            ? '<button type="button" class="btn btn-soft btn-sm" data-act="reset">重置筛选</button>'
            : '<button type="button" class="btn btn-primary btn-sm" data-act="open-add">' +
              ui.icon('plus', 16) +
              '录入错题</button>') +
          '</div>'
      }
      return html
    },

    template() {
      const s = this.state
      const space = repo.getCurrentSpace()
      const totalInSpace = repo.listMistakes({}).length
      const chips = [{ name: '全部' }]
        .concat(C.SUBJECTS.map((x) => ({ name: x.name })))
        .map(
          (item) =>
            '<button type="button" class="chip' +
            (s.subject === item.name ? ' is-active' : '') +
            '" data-act="subject" data-value="' +
            e(item.name) +
            '">' +
            e(item.name) +
            '</button>'
        )
        .join('')

      let html =
        '<div class="page-head">' +
        '<div>' +
        '<h1 class="page-title">错题库</h1>' +
        '<p class="page-sub">' +
        e(space.name) +
        ' · 共 ' +
        totalInSpace +
        ' 题</p>' +
        '</div>' +
        (s.selectMode
          ? '<button type="button" class="btn btn-ghost btn-sm" data-act="exit-select">完成</button>'
          : '<button type="button" class="btn btn-soft btn-sm" data-act="enter-select">' +
            ui.icon('check', 15) + '批量选择</button>') +
        '<button type="button" class="btn btn-primary btn-sm" data-act="open-add">' +
        ui.icon('plus', 16) +
        '录入错题</button>' +
        '</div>' +
        (s.selectMode
          ? '<div class="batch-select-bar">' +
            '<span class="bsb-count">已选 <b>' + s.selectedIds.length + '</b> 题</span>' +
            '<span class="bsb-actions">' +
            '<button type="button" class="link-btn" data-act="select-all-visible">全选当前</button>' +
            '<button type="button" class="link-btn link-muted" data-act="clear-select">清空</button>' +
            '</span>' +
            '<div class="bsb-buttons">' +
            '<button type="button" class="btn btn-primary btn-sm" data-act="batch-paper"' + (s.selectedIds.length ? '' : ' disabled') + '>' +
            ui.icon('printer', 15) + '组卷重做</button>' +
            '<button type="button" class="btn btn-soft btn-sm" data-act="batch-ai"' + (s.selectedIds.length && !this.batchBusy ? '' : ' disabled') + '>' +
            ui.icon('sparkle', 15) + (this.batchBusy ? '生成中…' : 'AI 同类出卷') + '</button>' +
            '</div>' +
            '</div>'
          : '') +
        '<div class="card filter-card">' +
        '<div class="search-box">' +
        '<span class="search-icon">' +
        ui.icon('search', 18) +
        '</span>' +
        '<input id="searchInput" class="search-input" type="search" placeholder="搜索题干 / 知识点 / 解析" value="' +
        e(s.keyword) +
        '" autocomplete="off" enterkeyhint="search" />' +
        '</div>' +
        '<div class="chips subject-chips">' +
        chips +
        '</div>' +
        selectsRow(s) +
        '</div>' +
        '<div id="listRegion">' +
        this.regionHtml() +
        '</div>'

      if (s.modal === 'add') {
        html +=
          '<div class="modal-mask">' +
          '<div class="modal add-sheet" role="dialog" aria-modal="true" aria-label="录入错题">' +
          '<div class="modal-head"><h3 class="modal-title">录入错题</h3>' +
          '<button type="button" class="icon-btn" data-act="close-modal" aria-label="关闭">' +
          ui.icon('close', 18) +
          '</button></div>' +
          '<a class="add-option" href="#/capture">' +
          '<span class="quick-icon quick-icon-warm">' +
          ui.icon('camera', 22) +
          '</span>' +
          '<span class="add-option-text"><b>拍照 / 图片录题</b><small>上传题目照片，AI 识别题干、答案与解析并预填</small></span>' +
          '</a>' +
          '<a class="add-option" href="#/batch">' +
          '<span class="quick-icon quick-icon-blue">' +
          ui.icon('image', 22) +
          '</span>' +
          '<span class="add-option-text"><b>整卷框选录入</b><small>拍整张卷子，框出多道题批量生成错题</small></span>' +
          '</a>' +
          '<a class="add-option" href="#/editor">' +
          '<span class="quick-icon quick-icon-green">' +
          ui.icon('pen', 22) +
          '</span>' +
          '<span class="add-option-text"><b>手动录入</b><small>自己输入题干、错误作答、错因与解析</small></span>' +
          '</a>' +
          '</div>' +
          '</div>'
      }
      return html
    },

    bind(el, signal) {
      el.addEventListener(
        'click',
        (event) => {
          if (event.target.classList && event.target.classList.contains('modal-mask')) {
            this.state.modal = null
            this.rerender()
            return
          }
          const target = event.target.closest('[data-act]')
          if (!target) return
          const act = target.dataset.act
          const s = this.state
          if (act === 'subject') {
            s.subject = target.dataset.value
            s.limit = 20
            this.rerender()
          } else if (act === 'reset') {
            const modal = s.modal
            this.state = Object.assign(defaultFilters(), { modal })
            this.rerender()
          } else if (act === 'open-add') {
            s.modal = 'add'
            this.rerender()
          } else if (act === 'close-modal') {
            s.modal = null
            this.rerender()
          } else if (act === 'load-more') {
            s.limit += 20
            this.rerender()
          } else if (act === 'enter-select') {
            s.selectMode = true
            s.selectedIds = []
            this.rerender()
          } else if (act === 'exit-select') {
            s.selectMode = false
            s.selectedIds = []
            this.rerender()
          } else if (act === 'toggle-select') {
            const id = target.dataset.id
            const pos = s.selectedIds.indexOf(id)
            if (pos === -1) s.selectedIds.push(id)
            else s.selectedIds.splice(pos, 1)
            this.rerender()
          } else if (act === 'select-all-visible') {
            const visible = this.filtered().map((item) => item.id)
            const all = visible.length && visible.every((id) => s.selectedIds.indexOf(id) !== -1)
            if (all) s.selectedIds = s.selectedIds.filter((id) => visible.indexOf(id) === -1)
            else visible.forEach((id) => { if (s.selectedIds.indexOf(id) === -1) s.selectedIds.push(id) })
            this.rerender()
          } else if (act === 'clear-select') {
            s.selectedIds = []
            this.rerender()
          } else if (act === 'batch-paper') {
            if (!s.selectedIds.length) return
            CTB.app.state.paperSelectedIds = s.selectedIds.slice()
            CTB.app.navigate('/paper')
          } else if (act === 'batch-ai') {
            this.batchAiPaper()
          } else if (act === 'open-detail') {
            CTB.app.navigate('/detail/' + target.dataset.id)
          } else if (act === 'quick-redo') {
            event.stopPropagation()
            const item = repo.getMistake(target.dataset.id)
            if (!item) {
              ui.toast('这道错题已不存在', 'err')
              this.rerender()
              return
            }
            CTB.app.startSession({
              mode: 'single',
              title: '单题重做 · ' + item.subject,
              subject: item.subject,
              items: [item]
            })
          }
        },
        { signal }
      )

      el.addEventListener(
        'input',
        (event) => {
          if (event.target.id === 'searchInput') {
            this.state.keyword = event.target.value
            this.state.limit = 20
            const region = el.querySelector('#listRegion')
            if (region) region.innerHTML = this.regionHtml()
          }
        },
        { signal }
      )

      el.addEventListener(
        'search',
        (event) => {
          if (event.target.id === 'searchInput') {
            this.state.keyword = event.target.value
            this.state.limit = 20
            const region = el.querySelector('#listRegion')
            if (region) region.innerHTML = this.regionHtml()
          }
        },
        { signal }
      )

      el.addEventListener(
        'change',
        (event) => {
          const field = event.target.dataset ? event.target.dataset.select : ''
          if (!field) return
          this.state[field] = event.target.value
          this.state.limit = 20
          this.rerender()
        },
        { signal }
      )

      el.addEventListener(
        'keydown',
        (event) => {
          if (event.key === 'Escape' && this.state.modal) {
            this.state.modal = null
            this.rerender()
            return
          }
          if (event.key === 'Enter') {
            const card = event.target.closest ? event.target.closest('[data-act="open-detail"]') : null
            if (card && event.target === card) {
              CTB.app.navigate('/detail/' + card.dataset.id)
            }
          }
        },
        { signal }
      )
    },

    // 从勾选的错题批量生成同类题卷并开始练习
    async batchAiPaper() {
      const s = this.state
      if (!s.selectedIds.length || this.batchBusy) return
      if (!ai.isConfigured()) {
        const go = await ui.confirm({
          title: '尚未配置 AI 模型',
          message: 'AI 同类出卷需要先配置模型接口与密钥，密钥只保存在本机浏览器。',
          okText: '去设置',
          cancelText: '取消'
        })
        if (!this.alive) return
        if (go) CTB.app.navigate('/ai')
        return
      }
      const items = s.selectedIds.map((id) => repo.getMistake(id)).filter(Boolean)
      if (!items.length) {
        ui.toast('所选错题已不存在，请重新选择', 'err')
        return
      }
      this.batchBusy = true
      this.rerender()
      ui.toast('正在生成同类题卷…')
      try {
        const similar = await ai.generateSimilarPaper(items)
        if (!this.alive) return
        CTB.app.startSession({
          mode: 'ai',
          title: 'AI 同类出卷 · ' + similar.length + ' 题',
          subject: '全部',
          items: similar
        })
      } catch (error) {
        if (!this.alive) return
        ui.alert({ title: '生成同类题卷失败', message: (error && error.message) || '请稍后重试' })
      } finally {
        if (this.alive) {
          this.batchBusy = false
          this.rerender()
        }
      }
    }
  })

  CTB.views.mistakes = view
})(window.CTB = window.CTB || {})
