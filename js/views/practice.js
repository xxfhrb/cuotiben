(function (CTB) {
  const { ui, repo, constants: C } = CTB
  const e = ui.esc
  CTB.views = CTB.views || {}

  const SUBJECT_TABS = [{ name: '全部' }].concat(C.SUBJECTS.map((item) => ({ name: item.name })))
  const ERROR_OPTIONS = ['不限'].concat(C.ERROR_TYPE_NAMES, C.ALL_LOSS_REASONS)
  const COUNTS = [5, 10, 15, 20]
  const MODE_LABELS = { random: '随机练习', single: '单题重做', ai: 'AI 同类题' }

  function rangeLabelOf(key) {
    const found = C.RANGE_OPTIONS.find((item) => item.key === key)
    return found ? found.label : '全部时间'
  }

  CTB.views.practice = ui.createView({
    setup() {
      this.state = { subject: '全部', errorIdx: 0, rangeIdx: 0, countIdx: 1 }
    },

    template() {
      const s = this.state
      const errorType = ERROR_OPTIONS[s.errorIdx]
      const rangeKey = C.RANGE_OPTIONS[s.rangeIdx].key
      const count = COUNTS[s.countIdx]
      const list = repo.listMistakes({ subject: s.subject, errorType, range: rangeKey })
      const matchCount = list.length
      const takeCount = Math.min(matchCount, count)
      const history = repo.listPractices(8)

      const subjectChips = SUBJECT_TABS.map(
        (item) =>
          '<button type="button" class="chip' +
          (s.subject === item.name ? ' is-active' : '') +
          '" data-act="subject" data-value="' +
          e(item.name) +
          '">' +
          e(item.name) +
          '</button>'
      ).join('')

      const errorSelect = ERROR_OPTIONS.map(
        (opt, idx) =>
          '<option value="' + idx + '"' + (s.errorIdx === idx ? ' selected' : '') + '>' + e(opt) + '</option>'
      ).join('')
      const rangeSelect = C.RANGE_OPTIONS.map(
        (opt, idx) =>
          '<option value="' + idx + '"' + (s.rangeIdx === idx ? ' selected' : '') + '>' + e(opt.label) + '</option>'
      ).join('')
      const countSelect = COUNTS.map(
        (opt, idx) =>
          '<option value="' + idx + '"' + (s.countIdx === idx ? ' selected' : '') + '>' + opt + ' 题</option>'
      ).join('')

      const historyHtml = history.length
        ? history
            .map(
              (item) =>
                '<div class="history-row">' +
                '<span class="history-mode mode-' +
                e(item.mode) +
                '">' +
                e(MODE_LABELS[item.mode] || '练习') +
                '</span>' +
                '<div class="history-main"><b>' +
                e(item.subject) +
                ' · ' +
                e(item.errorType === '不限' ? '全部错因' : item.errorType) +
                '</b><small>' +
                e(item.createdText) +
                ' · ' +
                e(rangeLabelOf(item.range)) +
                '</small></div>' +
                '<div class="history-score"><b>' +
                item.accuracy +
                '%</b><small>对 ' +
                item.correct +
                ' / ' +
                item.total +
                '</small></div>' +
                '</div>'
            )
            .join('')
        : '<div class="empty empty-sm"><p class="empty-title">还没有练习记录</p><p class="empty-desc">完成一组随机练习后，这里会记录正确率。</p></div>'

      return (
        '<div class="page-head"><div>' +
        '<h1 class="page-title">随机组题</h1>' +
        '<p class="page-sub">按学科、错因和收录时间随机抽题，做完立刻看答案、解析与 AI 讲解。</p>' +
        '</div></div>' +

        '<div class="card practice-card">' +
        '<div class="field-label first-label">学科范围</div>' +
        '<div class="chips">' +
        subjectChips +
        '</div>' +
        '<div class="filter-row filter-row-3">' +
        '<label class="select-wrap"><span>错因类型</span><select data-select="errorIdx">' +
        errorSelect +
        '</select></label>' +
        '<label class="select-wrap"><span>收录时间</span><select data-select="rangeIdx">' +
        rangeSelect +
        '</select></label>' +
        '<label class="select-wrap"><span>本次题量</span><select data-select="countIdx">' +
        countSelect +
        '</select></label>' +
        '</div>' +
        '<div class="match-line">' +
        '<span class="match-text">符合条件 <b>' +
        matchCount +
        '</b> 题' +
        (matchCount > 0 ? '，本次将抽取 <b>' + takeCount + '</b> 题' : '') +
        '</span>' +
        '<a class="link-btn" href="#/paper">去组卷打印</a>' +
        '</div>' +
        '<button type="button" class="btn btn-primary btn-block" data-act="start">' +
        ui.icon('play', 16) +
        '开始随机练习</button>' +
        '</div>' +

        '<div class="notice">' +
        '<span>抽题规则：在符合条件的错题中随机抽取，不重复；答错的题会回到「待复习」，连续两次自评答对记为「已掌握」。</span>' +
        '</div>' +

        '<div class="section-head"><h2 class="section-title">最近练习</h2><span class="section-note">仅显示当前账号在当前空间的本机记录</span></div>' +
        '<div class="card history-card">' +
        historyHtml +
        '</div>'
      )
    },

    bind(el, signal) {
      el.addEventListener(
        'click',
        (event) => {
          const target = event.target.closest('[data-act]')
          if (!target) return
          if (target.dataset.act === 'subject') {
            this.state.subject = target.dataset.value
            this.rerender()
          } else if (target.dataset.act === 'start') {
            this.startPractice()
          }
        },
        { signal }
      )

      el.addEventListener(
        'change',
        (event) => {
          const field = event.target.dataset ? event.target.dataset.select : ''
          if (!field) return
          this.state[field] = Number(event.target.value)
          this.rerender()
        },
        { signal }
      )
    },

    startPractice() {
      const s = this.state
      const errorType = ERROR_OPTIONS[s.errorIdx]
      const rangeOpt = C.RANGE_OPTIONS[s.rangeIdx]
      const count = COUNTS[s.countIdx]
      const items = repo.pickPractice({ subject: s.subject, errorType, range: rangeOpt.key, count })
      if (!items.length) {
        ui.toast('没有符合条件的错题，换个筛选试试', 'err')
        return
      }
      CTB.app.startSession({
        mode: 'random',
        title: '随机练习 · ' + (s.subject === '全部' ? '全科' : s.subject),
        subject: s.subject,
        errorType,
        range: rangeOpt.key,
        items
      })
    }
  })
})(window.CTB = window.CTB || {})
