(function (CTB) {
  const { ui, repo, ai } = CTB
  const { excerpt } = CTB.format
  const e = ui.esc
  CTB.views = CTB.views || {}

  function buildChoices(item) {
    if (item.type === '判断') {
      return [
        { letter: '对', text: '正确' },
        { letter: '错', text: '错误' }
      ]
    }
    const options = item.options || []
    return options.map((opt, index) => {
      const matched = /^([A-H])[.、:：)．\s]/.exec(opt)
      const letter = matched ? matched[1] : String.fromCharCode(65 + index)
      const text = matched ? opt.slice(matched[0].length).trim() : opt
      return { letter, text }
    })
  }

  function questionKind(item) {
    const type = item.type
    const hasOptions = item.options && item.options.length
    if ((type === '单选' || type === '多选' || type === '判断') && (type === '判断' || hasOptions)) {
      return { showChoices: true, canMulti: type === '多选', showInput: false, choices: buildChoices(item) }
    }
    return { showChoices: false, canMulti: false, showInput: true, choices: [] }
  }

  CTB.views.run = ui.createView({
    setup() {
      const session = CTB.app.state.runSession
      this.session = session && session.items && session.items.length ? session : null
      this.index = 0
      this.current = this.session ? Object.assign({}, this.session.items[0]) : null
      this.figureLoading = false
      this.syncFigureLoading()
      this.selected = []
      this.userAnswer = ''
      this.revealed = false
      this.explaining = false
      this.aiHint = ''
      this.finished = false
      this.summary = null
      this.records = []
      this.saved = false
      this.scrollToAnswer = false
    },

    syncFigureLoading() {
      this.figureLoading = !!(
        this.current &&
        !this.current.figureImage &&
        this.current.image &&
        ai.isConfigured()
      )
    },

    templateEmpty() {
      return (
        '<div class="card empty">' +
        '<span class="empty-icon">' +
        ui.icon('pen', 28) +
        '</span>' +
        '<p class="empty-title">没有正在进行的练习</p>' +
        '<p class="empty-desc">练习进度不会跨页面保存，请回到练习页重新组题。</p>' +
        '<a class="btn btn-primary btn-sm" href="#/practice">去随机组题</a>' +
        '</div>'
      )
    },

    templateResult() {
      const summary = this.summary
      const wrongHtml = summary.wrongItems.length
        ? '<div class="section-head"><h2 class="section-title">还需要再看一眼</h2><span class="section-note">错 ' +
          summary.wrongItems.length +
          ' 题</span></div>' +
          '<div class="wrong-list">' +
          summary.wrongItems
            .map(
              (item) =>
                '<div class="card wrong-card">' +
                '<span class="tag tag-warm">' +
                e(item.subject || '错题') +
                '</span>' +
                '<p class="wrong-stem">' +
                e(item.stem) +
                '</p>' +
                '<p class="wrong-answer">答案：' +
                e(item.answer || '见原题解析') +
                '</p>' +
                '</div>'
            )
            .join('') +
          '</div>'
        : '<div class="card empty empty-sm"><span class="empty-icon">' +
          ui.icon('check', 28) +
          '</span><p class="empty-title">全部答对</p><p class="empty-desc">这一组错题已经掌握了，可以继续随机练习或组卷重做。</p></div>'

      return (
        '<section class="result-card">' +
        '<p class="result-eyebrow">' +
        e(this.session.title) +
        '</p>' +
        '<p class="result-rate">' +
        summary.rate +
        '<span>%</span></p>' +
        '<p class="result-sub">本次答对 ' +
        summary.correct +
        ' / ' +
        summary.total +
        ' 题</p>' +
        '<div class="result-bar"><div class="result-bar-fill" style="width:' +
        summary.rate +
        '%"></div></div>' +
        '</section>' +
        wrongHtml +
        '<div class="result-actions">' +
        '<button type="button" class="btn btn-primary btn-block" data-act="again">再练一组</button>' +
        '<div class="result-actions-row">' +
        '<button type="button" class="btn btn-ghost" data-act="go-paper">把错题组卷打印</button>' +
        '<button type="button" class="btn btn-soft" data-act="go-mistakes">返回错题库</button>' +
        '</div>' +
        '</div>'
      )
    },

    templateQuestion() {
      const session = this.session
      const current = this.current
      const total = session.items.length
      const kind = questionKind(current)
      const progressPct = Math.round(((this.index + 1) / total) * 100)

      const choicesHtml = kind.showChoices
        ? '<div class="choices' +
          (this.revealed ? ' is-locked' : '') +
          '">' +
          kind.choices
            .map(
              (choice) =>
                '<button type="button" class="choice' +
                (this.selected.indexOf(choice.letter) !== -1 ? ' is-checked' : '') +
                '" data-act="select" data-letter="' +
                e(choice.letter) +
                '"' +
                (this.revealed ? ' disabled' : '') +
                '>' +
                '<span class="choice-letter">' +
                e(choice.letter) +
                '</span>' +
                '<span class="choice-text">' +
                e(choice.text) +
                '</span>' +
                '</button>'
            )
            .join('') +
          (kind.canMulti ? '<p class="choice-tip">多选题，可选择多个选项</p>' : '') +
          '</div>'
        : ''

      const inputHtml = kind.showInput
        ? '<textarea class="textarea q-textarea" data-role="answerInput" rows="4" placeholder="写下你的答案或关键步骤…"' +
          (this.revealed ? ' readonly' : '') +
          '>' +
          e(this.userAnswer) +
          '</textarea>'
        : ''

      const stepsHtml = current.steps && current.steps.length
        ? '<ol class="steps">' + current.steps.map((step) => '<li><span>' + e(step) + '</span></li>').join('') + '</ol>'
        : ''

      const revealedHtml = this.revealed
        ? '<div id="answerBlock" class="answer-block">' +
          '<div class="card ans-card">' +
          '<p class="ans-label">正确答案</p>' +
          '<p class="ans-value">' +
          e(current.answer || '暂无答案，可点下方「AI 讲解」生成') +
          '</p>' +
          '<div class="divider"></div>' +
          '<p class="ans-label">解析</p>' +
          (current.analysis
            ? '<p class="ans-analysis">' + e(current.analysis) + '</p>'
            : '<p class="ans-placeholder">暂无解析，可以点下方「AI 讲解」生成详细步骤。</p>') +
          stepsHtml +
          (current.suggestion
            ? '<div class="ans-hint"><b>易错提醒</b><p>' + e(current.suggestion) + '</p></div>'
            : '') +
          (this.aiHint
            ? '<div class="ai-hint">' + ui.icon('sparkle', 15) + '<span>' + e(this.aiHint) + '</span></div>'
            : '') +
          '<button type="button" class="btn btn-soft btn-sm ans-ai-btn" data-act="ai-explain"' +
          (this.explaining ? ' disabled' : '') +
          '>' +
          ui.icon('sparkle', 15) +
          (this.explaining ? 'AI 讲解生成中…' : 'AI 讲解') +
          '</button>' +
          '</div>' +
          '<div class="eval-row">' +
          '<button type="button" class="btn eval-correct" data-act="eval" data-correct="1">我答对了</button>' +
          '<button type="button" class="btn eval-wrong" data-act="eval" data-correct="0">我答错了</button>' +
          '</div>' +
          '<p class="reveal-tip center">按真实作答情况自评，答对会累积掌握度。</p>' +
          '</div>'
        : '<button type="button" class="btn btn-primary btn-block" data-act="reveal">查看答案与解析</button>' +
          '<p class="reveal-tip center">建议先独立作答并写下思路，再核对答案。</p>'

      return (
        '<div class="run-top">' +
        '<div class="run-progress-info">' +
        '<span class="run-title">' +
        e(session.title) +
        '</span>' +
        '<span class="run-count">第 ' +
        (this.index + 1) +
        ' / ' +
        total +
        ' 题</span>' +
        '</div>' +
        '<button type="button" class="link-btn" data-act="exit">退出练习</button>' +
        '</div>' +
        '<div class="progress-track"><div class="progress-fill" style="width:' +
        progressPct +
        '%"></div></div>' +
        '<div class="card q-card">' +
        '<div class="card-top">' +
        '<span class="tag" style="background:' +
        e(current.subjectBg || '#EDEFF3') +
        ';color:' +
        e(current.subjectColor || '#5B6474') +
        '">' +
        e(current.subject || '其他') +
        (current.type ? ' · ' + e(current.type) : '') +
        '</span>' +
        (current.errorType
          ? '<span class="tag" style="background:' +
            e(current.errorBg || '#EDEFF3') +
            ';color:' +
            e(current.errorColor || '#5B6474') +
            '">' +
            e(current.errorType) +
            '</span>'
          : '') +
        (current.knowledge ? '<span class="tag tag-muted">' + e(current.knowledge) + '</span>' : '') +
        '</div>' +
        '<p class="q-stem">' +
        e(current.stem) +
        '</p>' +
        // 练习只显示原题插图（不含手写作答）；绝不展示带作答的整图
        (current.figureImage
          ? '<div class="q-image"><img src="' + e(current.figureImage) + '" alt="原题插图"></div>'
          : (this.figureLoading ? '<p class="q-figure-hint">正在自动提取原题插图…</p>' : '')) +
        choicesHtml +
        inputHtml +
        '</div>' +
        revealedHtml
      )
    },

    template() {
      if (!this.session) return this.templateEmpty()
      if (this.finished) return this.templateResult()
      return this.templateQuestion()
    },

    bind(el, signal) {
      el.addEventListener(
        'click',
        (event) => {
          const target = event.target.closest('[data-act]')
          if (!target) return
          const act = target.dataset.act
          if (act === 'select') {
            this.select(target.dataset.letter)
          } else if (act === 'reveal') {
            this.reveal()
          } else if (act === 'ai-explain') {
            this.aiExplain()
          } else if (act === 'eval') {
            this.evaluate(target.dataset.correct === '1')
          } else if (act === 'exit') {
            this.exit()
          } else if (act === 'again') {
            this.again()
          } else if (act === 'go-paper') {
            CTB.app.navigate('/paper')
          } else if (act === 'go-mistakes') {
            CTB.app.navigate('/mistakes')
          }
        },
        { signal }
      )

      el.addEventListener(
        'input',
        (event) => {
          if (event.target.dataset && event.target.dataset.role === 'answerInput') {
            this.userAnswer = event.target.value
          }
        },
        { signal }
      )
    },

    afterRender() {
      if (this.scrollToAnswer) {
        this.scrollToAnswer = false
        const block = document.getElementById('answerBlock')
        if (block) block.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
      if (this.session && !this.finished && CTB.app.ensureSessionFigures) {
        const session = this.session
        const wasLoading = this.figureLoading
        CTB.app.ensureSessionFigures(session).then((changed) => {
          if (!this.alive || this.finished) return
          this.figureLoading = false
          if (changed) {
            const updated = session.items[this.index]
            if (updated) this.current = Object.assign({}, updated)
          }
          if (changed || wasLoading) this.rerender()
        })
      }
    },

    select(letter) {
      if (this.revealed || !this.current) return
      const kind = questionKind(this.current)
      const selected = this.selected.slice()
      if (kind.canMulti) {
        const pos = selected.indexOf(letter)
        if (pos === -1) selected.push(letter)
        else selected.splice(pos, 1)
      } else {
        selected.length = 0
        selected.push(letter)
      }
      this.selected = selected
      this.paint()
    },

    reveal() {
      if (this.revealed) return
      this.revealed = true
      this.scrollToAnswer = true
      this.paint()
    },

    async aiExplain() {
      if (this.explaining || !this.current) return
      if (!ai.isConfigured()) {
        const go = await ui.confirm({
          title: '尚未配置 AI 模型',
          message: '配置模型后可以使用 AI 讲解与同类题。',
          okText: '去设置',
          cancelText: '取消'
        })
        if (go) CTB.app.navigate('/ai')
        return
      }
      this.explaining = true
      this.aiHint = ''
      this.paint()
      try {
        const current = this.current
        const result = await ai.explain(current)
        if (!this.alive) return
        if (!this.current || this.current.id !== current.id) {
          this.explaining = false
          return
        }
        const merged = Object.assign({}, current, {
          answer: result.answer || current.answer,
          analysis: result.analysis,
          steps: result.steps || [],
          suggestion: result.suggestion || current.suggestion,
          causeAnalysis: result.causeAnalysis || current.causeAnalysis,
          knowledge: result.knowledge || current.knowledge
        })
        this.session.items[this.index] = merged
        this.current = merged
        if (current.id && String(current.id).indexOf('ai_') !== 0) {
          try {
            repo.updateMistake(current.id, {
              answer: merged.answer,
              analysis: merged.analysis,
              steps: merged.steps,
              suggestion: merged.suggestion
            })
          } catch (error) {
            // 错题可能已不在当前空间，忽略回写失败
          }
        }
        this.explaining = false
        this.aiHint = 'AI 讲解已生成。'
        this.paint()
      } catch (error) {
        if (!this.alive) return
        this.explaining = false
        this.paint()
        ui.alert({ title: 'AI 讲解失败', message: (error && error.message) || '请稍后重试' })
      }
    },

    evaluate(correct) {
      if (!this.current) return
      const item = this.current
      this.records[this.index] = {
        id: item.id,
        correct,
        stem: excerpt(item.stem, 46),
        answer: item.answer || '',
        subject: item.subject || ''
      }
      if (item.id && String(item.id).indexOf('ai_') !== 0) {
        try {
          repo.addReview(item.id, correct)
        } catch (error) {
          // ignore
        }
      }
      if (this.index + 1 >= this.session.items.length) {
        this.finish()
        return
      }
      this.index += 1
      this.current = Object.assign({}, this.session.items[this.index])
      this.syncFigureLoading()
      this.selected = []
      this.userAnswer = ''
      this.revealed = false
      this.explaining = false
      this.aiHint = ''
      this.paint()
      window.scrollTo(0, 0)
    },

    finish() {
      const records = this.records || []
      const total = this.session.items.length
      const correct = records.filter((item) => item && item.correct).length
      const wrongItems = records.filter((item) => item && !item.correct)
      if (!this.saved && this.session.mode !== 'ai') {
        this.saved = true
        try {
          repo.savePractice({
            subject: this.session.subject || '全部',
            errorType: this.session.errorType || '不限',
            range: this.session.range || 'all',
            mode: this.session.mode || 'random',
            total,
            correct,
            wrongIds: wrongItems.map((item) => item.id)
          })
        } catch (error) {
          // ignore
        }
      }
      this.finished = true
      this.summary = {
        total,
        correct,
        rate: total > 0 ? Math.round((correct / total) * 100) : 0,
        wrongItems
      }
      this.paint()
      window.scrollTo(0, 0)
    },

    again() {
      if (!this.session) return
      if (this.session.mode === 'ai' || this.session.mode === 'single') {
        CTB.app.back('/practice')
        return
      }
      CTB.app.navigate('/practice')
    },

    async exit() {
      const ok = await ui.confirm({
        title: '退出本次练习？',
        message: '已完成的题目会被保存，未完成的进度不保留。',
        okText: '退出',
        cancelText: '继续练习'
      })
      if (!ok || !this.alive) return
      if (this.session && this.session.mode === 'random') {
        CTB.app.navigate('/practice')
      } else {
        CTB.app.back('/practice')
      }
    }
  })
})(window.CTB = window.CTB || {})
