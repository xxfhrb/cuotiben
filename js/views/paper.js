(function (CTB) {
  const { ui, repo, constants: C } = CTB
  const e = ui.esc
  CTB.views = CTB.views || {}
  CTB.paperUtil = CTB.paperUtil || {}

  const ERROR_OPTIONS = ['不限'].concat(C.ERROR_TYPE_NAMES, C.ALL_LOSS_REASONS)

  function spaceLineCount(item, leaveSpace) {
    if (!leaveSpace || !item) return 0
    if (item.type === '解答') return 4
    if (item.type === '填空') return 2
    return 0
  }

  function buildPaperText(items, opts) {
    const options = opts || {}
    const lines = []
    lines.push(options.title || '错题重做卷')
    lines.push('姓名：____________    日期：____________    得分：____________')
    lines.push('共 ' + items.length + ' 题' + (options.withAnswer ? ' · 卷末附答案与解析' : ''))
    lines.push('')
    items.forEach((item, index) => {
      const meta =
        '【' + item.subject + (item.knowledge ? ' · ' + item.knowledge : '') + '】' + (item.type ? ' ' + item.type + '题' : '')
      lines.push(index + 1 + '. ' + meta)
      lines.push(item.stem || '')
      if (item.options && item.options.length) {
        item.options.forEach((opt) => lines.push('   ' + opt))
      }
      if (item.figureImage) lines.push('   （本题含原题插图，见题干配图）')
      const count = spaceLineCount(item, options.leaveSpace)
      for (let i = 0; i < count; i += 1) lines.push('   ____________________________________________')
      lines.push('')
    })
    if (options.withAnswer) {
      lines.push('—— 答案与解析 ——')
      lines.push('')
      items.forEach((item, index) => {
        lines.push(index + 1 + '. 答案：' + (item.answer || '暂无答案'))
        if (item.analysis) lines.push('   解析：' + item.analysis)
        if (item.steps && item.steps.length) {
          item.steps.forEach((step, stepIndex) => {
            lines.push('   (' + (stepIndex + 1) + ') ' + step)
          })
        }
        if (item.suggestion) lines.push('   易错提醒：' + item.suggestion)
        lines.push('')
      })
    }
    lines.push('—— 知错本 · 错题重做卷 ——')
    return lines.join('\n')
  }

  CTB.paperUtil.spaceLineCount = spaceLineCount
  CTB.paperUtil.buildPaperText = buildPaperText

  function sheetHtml(items, state) {
    const qHtml = items
      .map((item, index) => {
        const lines = spaceLineCount(item, state.leaveSpace)
        let blanks = ''
        for (let i = 0; i < lines; i += 1) blanks += '<span class="sheet-blank"></span>'
        return (
          '<div class="sheet-q">' +
          '<p class="sheet-q-meta">【' +
          e(item.subject) +
          (item.knowledge ? ' · ' + e(item.knowledge) : '') +
          '】' +
          e(item.type) +
          '题</p>' +
          '<div class="sheet-q-stem-row"><span class="sheet-q-num">' +
          (index + 1) +
          '.</span><span class="sheet-q-stem">' +
          e(item.stem) +
          '</span></div>' +
          (item.options.length
            ? '<div class="sheet-q-options">' +
              item.options.map((opt) => '<p class="sheet-q-option">' + e(opt) + '</p>').join('') +
              '</div>'
            : '') +
          (item.figureImage
            ? '<div class="sheet-q-img"><img src="' + e(item.figureImage) + '" alt="原题插图"></div>'
            : '') +
          (lines ? '<div class="sheet-q-blanks">' + blanks + '</div>' : '') +
          '</div>'
        )
      })
      .join('')

    const answersHtml = state.withAnswer
      ? '<div class="sheet-answers">' +
        '<h3 class="sheet-ans-title">答案与解析</h3>' +
        items
          .map((item, index) => {
            const stepsText =
              item.steps && item.steps.length
                ? item.steps.map((step, stepIndex) => '(' + (stepIndex + 1) + ') ' + step).join('  ')
                : ''
            return (
              '<div class="sheet-ans-item">' +
              '<p class="sheet-ans-line sheet-ans-main">' +
              (index + 1) +
              '. 答案：' +
              e(item.answer || '暂无答案') +
              '</p>' +
              (item.analysis ? '<p class="sheet-ans-line">解析：' + e(item.analysis) + '</p>' : '') +
              (stepsText ? '<p class="sheet-ans-line">步骤：' + e(stepsText) + '</p>' : '') +
              (item.suggestion ? '<p class="sheet-ans-line sheet-ans-warn">易错提醒：' + e(item.suggestion) + '</p>' : '') +
              '</div>'
            )
          })
          .join('') +
        '</div>'
      : ''

    return (
      '<div class="paper-sheet" id="paperSheet">' +
      '<h2 class="sheet-title-text" id="sheetTitle">' +
      e(state.title.trim() || '错题重做卷') +
      '</h2>' +
      '<p class="sheet-meta-line">姓名：____________　日期：____________　得分：____________</p>' +
      '<p class="sheet-sub-line">共 ' +
      items.length +
      ' 题' +
      (state.withAnswer ? ' · 卷末附答案与解析' : '') +
      (state.leaveSpace ? ' · 已留作答空白' : '') +
      '</p>' +
      '<div class="sheet-rule"></div>' +
      qHtml +
      answersHtml +
      '<p class="sheet-foot">—— 知错本 · 错题重做卷 ——</p>' +
      '</div>'
    )
  }

  CTB.views.paper = ui.createView({
    setup() {
      this.state = {
        stage: 'select',
        subject: '全部',
        errorIdx: 0,
        rangeIdx: 0,
        selectedIds: [],
        title: '错题重做卷',
        withAnswer: false,
        leaveSpace: true
      }
      const incoming = CTB.app.state.paperSelectedIds
      CTB.app.state.paperSelectedIds = null
      if (Array.isArray(incoming) && incoming.length) {
        this.state.selectedIds = incoming.filter((id) => repo.getMistake(id))
      }
    },

    selectedItems() {
      const s = this.state
      const all = repo.listMistakes({})
      const map = {}
      all.forEach((item) => {
        map[item.id] = item
      })
      const order = {}
      C.SUBJECTS.forEach((sub, index) => {
        order[sub.name] = index
      })
      return s.selectedIds
        .map((id) => map[id])
        .filter(Boolean)
        .sort((a, b) => {
          const sa = order[a.subject] === undefined ? 99 : order[a.subject]
          const sb = order[b.subject] === undefined ? 99 : order[b.subject]
          if (sa !== sb) return sa - sb
          return a.createdAt - b.createdAt
        })
    },

    templateSelect() {
      const s = this.state
      const space = repo.getCurrentSpace()
      const errorType = ERROR_OPTIONS[s.errorIdx]
      const rangeKey = C.RANGE_OPTIONS[s.rangeIdx].key
      const list = repo.listMistakes({ subject: s.subject, errorType, range: rangeKey })
      const visibleIds = list.map((item) => item.id)
      const selectedOnVisible = visibleIds.filter((id) => s.selectedIds.indexOf(id) !== -1).length
      const allChecked = list.length > 0 && selectedOnVisible === list.length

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

      const errorSelect = ERROR_OPTIONS.map(
        (opt, idx) =>
          '<option value="' + idx + '"' + (s.errorIdx === idx ? ' selected' : '') + '>' + e(opt) + '</option>'
      ).join('')
      const rangeSelect = C.RANGE_OPTIONS.map(
        (opt, idx) =>
          '<option value="' + idx + '"' + (s.rangeIdx === idx ? ' selected' : '') + '>' + e(opt.label) + '</option>'
      ).join('')

      let listHtml
      if (!list.length) {
        listHtml =
          '<div class="card empty"><span class="empty-icon">' +
          ui.icon('printer', 28) +
          '</span><p class="empty-title">没有符合条件的错题</p>' +
          '<p class="empty-desc">换个学科或筛选条件，或先去错题库添加错题，再来组卷。</p>' +
          '<a class="btn btn-soft btn-sm" href="#/mistakes">去错题库</a></div>'
      } else {
        listHtml =
          '<div class="pick-list">' +
          list
            .map((item) => {
              const checked = s.selectedIds.indexOf(item.id) !== -1
              return (
                '<article class="pick-card' +
                (checked ? ' is-checked' : '') +
                '" data-act="toggle-item" data-id="' +
                e(item.id) +
                '" role="checkbox" aria-checked="' +
                (checked ? 'true' : 'false') +
                '" tabindex="0">' +
                '<span class="check-dot">' +
                (checked ? ui.icon('check', 14) : '') +
                '</span>' +
                '<div class="pick-main">' +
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
                (item.hasImage ? '<span class="tag tag-warm">含图</span>' : '') +
                '</div>' +
                '<p class="pick-stem">' +
                e(item.excerpt) +
                '</p>' +
                '<p class="pick-meta">' +
                e(item.createdText) +
                (item.knowledge ? ' · ' + e(item.knowledge) : '') +
                '</p>' +
                '</div>' +
                '</article>'
              )
            })
            .join('') +
          '</div>'
      }

      return (
        '<div class="page-head"><div>' +
        '<h1 class="page-title">组卷打印</h1>' +
        '<p class="page-sub">' +
        e(space.name) +
        ' · 勾选错题合并成一张卷，打印出来重新做一遍；支持一键导出 PDF、A4 打印，也可复制或下载文本卷。</p>' +
        '</div></div>' +

        '<div class="card filter-card">' +
        '<div class="field-label first-label">学科</div>' +
        '<div class="chips">' +
        chips +
        '</div>' +
        '<div class="filter-row filter-row-2">' +
        '<label class="select-wrap"><span>错因</span><select data-select="errorIdx">' +
        errorSelect +
        '</select></label>' +
        '<label class="select-wrap"><span>收录时间</span><select data-select="rangeIdx">' +
        rangeSelect +
        '</select></label>' +
        '</div>' +
        '</div>' +

        '<div class="select-bar">' +
        '<span class="select-count">当前筛选 ' +
        list.length +
        ' 题 · 已选 <b>' +
        s.selectedIds.length +
        '</b> 题</span>' +
        (list.length
          ? '<span class="select-actions">' +
            '<button type="button" class="link-btn" data-act="select-all">' +
            (allChecked ? '取消全选' : '全选当前') +
            '</button>' +
            (s.selectedIds.length ? '<button type="button" class="link-btn link-muted" data-act="clear">清空</button>' : '') +
            '</span>'
          : '') +
        '</div>' +
        listHtml +

        '<div class="paper-bottom' +
        (list.length ? '' : ' is-hidden') +
        '">' +
        '<button type="button" class="btn btn-primary btn-block" data-act="generate">' +
        ui.icon('printer', 16) +
        '生成试卷（已选 ' +
        s.selectedIds.length +
        ' 题）</button>' +
        '</div>'
      )
    },

    templatePreview() {
      const s = this.state
      const items = this.selectedItems()
      if (!items.length) {
        return (
          '<div class="card empty"><span class="empty-icon">' +
          ui.icon('printer', 28) +
          '</span><p class="empty-title">已选错题为空</p><p class="empty-desc">请返回重新勾选要组卷的错题。</p>' +
          '<button type="button" class="btn btn-primary btn-sm" data-act="back-select">返回选题</button></div>'
        )
      }
      return (
        '<div class="page-head no-print"><button type="button" class="back-btn" data-act="back-select" aria-label="返回选题">' +
        ui.icon('back', 18) +
        '</button><div class="page-head-main"><h1 class="page-title">试卷预览</h1>' +
        '<p class="page-sub">共 ' +
        items.length +
        ' 题 · 可直接导出 PDF、打印，也可以复制 / 下载文本卷</p></div></div>' +

        '<div class="card option-card no-print">' +
        '<div class="option-row">' +
        '<label class="option-label" for="paperTitleInput">试卷名称</label>' +
        '<input id="paperTitleInput" class="option-input" value="' +
        e(s.title) +
        '" maxlength="20" placeholder="错题重做卷" autocomplete="off">' +
        '</div>' +
        '<div class="option-row">' +
        '<div class="option-texts"><span class="option-label">留出作答空白</span><span class="option-sub">解答题留 4 行、填空题留 2 行横线</span></div>' +
        '<label class="switch"><input type="checkbox" data-toggle="leaveSpace"' +
        (s.leaveSpace ? ' checked' : '') +
        '><span class="switch-track"></span></label>' +
        '</div>' +
        '<div class="option-row option-row-last">' +
        '<div class="option-texts"><span class="option-label">卷末附答案与解析</span><span class="option-sub">关闭时只印题目，适合学生重做</span></div>' +
        '<label class="switch"><input type="checkbox" data-toggle="withAnswer"' +
        (s.withAnswer ? ' checked' : '') +
        '><span class="switch-track"></span></label>' +
        '</div>' +
        '</div>' +

        sheetHtml(items, s) +

        '<div class="action-panel no-print">' +
        '<button type="button" class="btn btn-primary btn-block" data-act="export-pdf">' +
        ui.icon('download', 16) +
        '导出 PDF（直接下载）</button>' +
        '<button type="button" class="btn btn-soft btn-block" data-act="print">' +
        ui.icon('printer', 16) +
        '打印 / 系统另存为 PDF</button>' +
        '<div class="action-row">' +
        '<button type="button" class="btn btn-ghost" data-act="copy">' +
        ui.icon('copy', 15) +
        '复制文本卷</button>' +
        '<button type="button" class="btn btn-ghost" data-act="download">' +
        ui.icon('download', 15) +
        '下载 TXT</button>' +
        '</div>' +
        '<button type="button" class="link-btn center" data-act="back-select">返回修改选题</button>' +
        '</div>' +

        '<div class="notice no-print">' +
        '<span>导出 PDF 会按 A4 版式直接下载文件，原题插图会一起导出；打印则调用系统打印对话框，可连接打印机或选择「另存为 PDF」。</span>' +
        '</div>'
      )
    },

    template() {
      return this.state.stage === 'preview' ? this.templatePreview() : this.templateSelect()
    },

    bind(el, signal) {
      el.addEventListener(
        'click',
        (event) => {
          const target = event.target.closest('[data-act]')
          if (!target) return
          const act = target.dataset.act
          const s = this.state
          if (act === 'subject') {
            s.subject = target.dataset.value
            this.rerender()
          } else if (act === 'toggle-item') {
            const id = target.dataset.id
            const pos = s.selectedIds.indexOf(id)
            if (pos === -1) s.selectedIds.push(id)
            else s.selectedIds.splice(pos, 1)
            this.rerender()
          } else if (act === 'select-all') {
            const errorType = ERROR_OPTIONS[s.errorIdx]
            const rangeKey = C.RANGE_OPTIONS[s.rangeIdx].key
            const visibleIds = repo.listMistakes({ subject: s.subject, errorType, range: rangeKey }).map((item) => item.id)
            const allChecked =
              visibleIds.length > 0 && visibleIds.every((id) => s.selectedIds.indexOf(id) !== -1)
            if (allChecked) {
              s.selectedIds = s.selectedIds.filter((id) => visibleIds.indexOf(id) === -1)
            } else {
              visibleIds.forEach((id) => {
                if (s.selectedIds.indexOf(id) === -1) s.selectedIds.push(id)
              })
            }
            this.rerender()
          } else if (act === 'clear') {
            s.selectedIds = []
            this.rerender()
          } else if (act === 'generate') {
            if (!s.selectedIds.length) {
              ui.toast('请先勾选要组卷的错题', 'err')
              return
            }
            if (!this.selectedItems().length) {
              ui.toast('所选错题已不存在，请重新选择', 'err')
              return
            }
            s.stage = 'preview'
            this.paint()
            window.scrollTo(0, 0)
          } else if (act === 'back-select') {
            s.stage = 'select'
            this.paint()
            window.scrollTo(0, 0)
          } else if (act === 'export-pdf') {
            this.exportPdf()
          } else if (act === 'print') {
            window.print()
          } else if (act === 'copy') {
            this.copyText()
          } else if (act === 'download') {
            this.downloadText()
          }
        },
        { signal }
      )

      el.addEventListener(
        'change',
        (event) => {
          const t = event.target
          const s = this.state
          if (t.dataset && t.dataset.select) {
            s[t.dataset.select] = Number(t.value)
            this.rerender()
          } else if (t.dataset && t.dataset.toggle) {
            s[t.dataset.toggle] = !!t.checked
            this.rerender()
          }
        },
        { signal }
      )

      el.addEventListener(
        'input',
        (event) => {
          if (event.target.id === 'paperTitleInput') {
            this.state.title = event.target.value
            const titleNode = el.querySelector('#sheetTitle')
            if (titleNode) titleNode.textContent = this.state.title.trim() || '错题重做卷'
          }
        },
        { signal }
      )

      el.addEventListener(
        'keydown',
        (event) => {
          if (event.key === 'Enter') {
            const card = event.target.closest ? event.target.closest('[data-act="toggle-item"]') : null
            if (card && event.target === card) {
              event.preventDefault()
              card.click()
            }
          }
        },
        { signal }
      )
    },

    copyText() {
      const items = this.selectedItems()
      if (!items.length) return
      const text = buildPaperText(items, {
        title: this.state.title,
        leaveSpace: this.state.leaveSpace,
        withAnswer: this.state.withAnswer
      })
      ui.copy(text).then((ok) => {
        ui.toast(ok ? '文本卷已复制，可粘贴到电脑 Word / 微信打印' : '复制失败，请改用「下载 TXT」', ok ? undefined : 'err')
      })
    },

    async exportPdf() {
      if (this.exporting) return
      const sheet = document.getElementById('paperSheet')
      if (!sheet) {
        ui.toast('请先生成试卷', 'err')
        return
      }
      const hasHtml2Canvas = typeof window.html2canvas === 'function'
      const JsPDF = window.jspdf && window.jspdf.jsPDF
      if (!hasHtml2Canvas || !JsPDF) {
        ui.toast('PDF 组件未加载，已改用系统打印', 'err')
        window.print()
        return
      }
      this.exporting = true
      const btn = document.querySelector('[data-act="export-pdf"]')
      if (btn) {
        btn.disabled = true
        btn.textContent = '正在生成 PDF…'
      }
      ui.toast('正在生成 PDF，请稍候…')
      try {
        const canvas = await window.html2canvas(sheet, {
          backgroundColor: '#ffffff',
          scale: 2,
          logging: false,
          useCORS: true,
          windowWidth: sheet.scrollWidth,
          windowHeight: sheet.scrollHeight
        })
        const pdf = new JsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
        const pageW = pdf.internal.pageSize.getWidth()
        const pageH = pdf.internal.pageSize.getHeight()
        const margin = 10
        const contentW = pageW - margin * 2
        const contentH = pageH - margin * 2
        const pxPerMm = canvas.width / contentW
        const slicePx = Math.max(1, Math.floor(contentH * pxPerMm))
        let offsetY = 0
        let pageIndex = 0
        while (offsetY < canvas.height) {
          const sliceH = Math.min(slicePx, canvas.height - offsetY)
          const slice = document.createElement('canvas')
          slice.width = canvas.width
          slice.height = sliceH
          const ctx = slice.getContext('2d')
          ctx.fillStyle = '#ffffff'
          ctx.fillRect(0, 0, slice.width, slice.height)
          ctx.drawImage(canvas, 0, offsetY, canvas.width, sliceH, 0, 0, canvas.width, sliceH)
          if (pageIndex > 0) pdf.addPage()
          pdf.addImage(slice.toDataURL('image/jpeg', 0.94), 'JPEG', margin, margin, contentW, sliceH / pxPerMm)
          offsetY += sliceH
          pageIndex += 1
        }
        const rawName = (this.state.title.trim() || '错题重做卷').replace(/[\\/:*?"<>|]/g, '_')
        const d = new Date()
        const stamp =
          d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0')
        pdf.save(rawName + '-' + stamp + '.pdf')
        ui.toast('PDF 已下载' + (pageIndex > 1 ? '（共 ' + pageIndex + ' 页）' : ''))
      } catch (error) {
        ui.toast('PDF 生成失败：' + ((error && error.message) || '未知错误'), 'err')
      } finally {
        this.exporting = false
        if (btn && btn.isConnected) {
          btn.disabled = false
          btn.textContent = '导出 PDF（直接下载）'
        }
      }
    },

    downloadText() {
      const items = this.selectedItems()
      if (!items.length) return
      const text = buildPaperText(items, {
        title: this.state.title,
        leaveSpace: this.state.leaveSpace,
        withAnswer: this.state.withAnswer
      })
      const rawName = (this.state.title.trim() || '错题重做卷').replace(/[\\/:*?"<>|]/g, '_')
      const d = new Date()
      const stamp =
        d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0')
      const ok = ui.download(rawName + '-' + stamp + '.txt', text, 'text/plain')
      ui.toast(ok ? '已下载文本卷' : '下载失败，请改用「复制文本卷」', ok ? undefined : 'err')
    }
  })
})(window.CTB = window.CTB || {})
