(function (CTB) {
  const { ui, repo, ai } = CTB
  const e = ui.esc
  CTB.views = CTB.views || {}

  function sourceTag(source) {
    if (source === 'photo') return '<span class="tag tag-warm">' + ui.icon('camera', 12) + '拍照录入</span>'
    if (source === 'seed') return '<span class="tag tag-muted">示例数据</span>'
    return ''
  }

  CTB.views.detail = ui.createView({
    setup(params) {
      this.id = (params && params.id) || ''
      this.item = repo.getMistake(this.id)
      this.diagnosing = false
      this.explaining = false
      this.generating = false
      this.aiHint = ''
    },

    async ensureAi() {
      if (ai.isConfigured()) return true
      const go = await ui.confirm({
        title: '尚未配置 AI 模型',
        message: 'AI 诊断、讲解和同类题需要先配置模型接口与密钥。',
        okText: '去设置',
        cancelText: '取消'
      })
      if (go) CTB.app.navigate('/ai')
      return false
    },

    template() {
      const item = this.item
      if (!item) {
        return (
          '<div class="page-head"><button type="button" class="back-btn" data-act="back" aria-label="返回">' +
          ui.icon('back', 18) +
          '</button><div class="page-head-main"><h1 class="page-title">错题详情</h1></div></div>' +
          '<div class="card empty"><span class="empty-icon">' +
          ui.icon('book', 28) +
          '</span><p class="empty-title">错题不存在</p><p class="empty-desc">这道错题可能已被删除，或不在当前空间。</p>' +
          '<a class="btn btn-primary btn-sm" href="#/mistakes">返回错题库</a></div>'
        )
      }

      const stepsHtml = item.steps.length
        ? '<ol class="steps">' +
          item.steps.map((step) => '<li><span>' + e(step) + '</span></li>').join('') +
          '</ol>'
        : ''
      const optionsHtml = item.options.length
        ? '<div class="detail-options">' +
          item.options.map((opt) => '<p class="option-line">' + e(opt) + '</p>').join('') +
          '</div>'
        : ''

      return (
        '<div class="page-head">' +
        '<button type="button" class="back-btn" data-act="back" aria-label="返回">' +
        ui.icon('back', 18) +
        '</button>' +
        '<div class="page-head-main"><h1 class="page-title">错题详情</h1>' +
        '<p class="page-sub">' +
        e(item.subject) +
        ' · ' +
        e(item.type) +
        ' · ' +
        e(item.createdText) +
        ' 收录</p></div>' +
        '</div>' +

        '<article class="card detail-card">' +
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
        sourceTag(item.source) +
        '<span class="status status-' +
        e(item.status) +
        '">' +
        e(item.statusLabel) +
        '</span>' +
        '</div>' +
        (item.knowledge ? '<h2 class="detail-knowledge">' + e(item.knowledge) + '</h2>' : '') +
        '<p class="detail-stem">' +
        e(item.stem) +
        '</p>' +
        optionsHtml +
        (item.figureImage
          ? '<div class="detail-image"><img src="' + e(item.figureImage) + '" alt="原题插图"></div>'
          : '') +
        (item.hasImage && item.image !== item.figureImage
          ? '<div class="detail-image detail-image-answer"><span class="detail-image-label">含作答的原图（仅此处查看）</span><img src="' + e(item.image) + '" alt="含作答原图"></div>'
          : '') +
        (item.myAnswer
          ? '<div class="answer-box answer-wrong"><span class="answer-label">我的错误作答</span><p>' +
            e(item.myAnswer) +
            '</p></div>'
          : '') +
        '<div class="answer-box answer-right"><span class="answer-label">正确答案</span><p>' +
        e(item.answer || '暂无答案，可点下方「AI 讲解」生成') +
        '</p></div>' +
        '<div class="detail-block">' +
        '<h3 class="block-title">解析</h3>' +
        (item.analysis
          ? '<p class="detail-text">' + e(item.analysis) + '</p>'
          : '<p class="detail-text detail-placeholder">暂无解析，可以点下方「AI 讲解」生成详细步骤。</p>') +
        stepsHtml +
        (item.suggestion
          ? '<div class="suggestion-box"><b>易错提醒</b><p>' + e(item.suggestion) + '</p></div>'
          : '') +
        '</div>' +
        (item.causeAnalysis
          ? '<div class="detail-block cause-block"><h3 class="block-title">错因分析</h3><p class="detail-text">' +
            e(item.causeAnalysis) +
            '</p></div>'
          : '') +
        '</article>' +

        '<section class="card ai-card">' +
        '<div class="ai-card-head">' +
        '<span class="ai-card-icon">' +
        ui.icon('sparkle', 20) +
        '</span>' +
        '<div><h3 class="ai-card-title">AI 助教</h3><p class="ai-card-sub">随机视角错因诊断 · 详细讲解 · 同类变式题</p></div>' +
        '</div>' +
        '<div class="ai-btn-row">' +
        '<button type="button" class="btn btn-soft btn-sm" data-act="ai-diagnose"' +
        (this.diagnosing ? ' disabled' : '') +
        '>' +
        (this.diagnosing ? '诊断中…' : 'AI 随机诊断') +
        '</button>' +
        '<button type="button" class="btn btn-soft btn-sm" data-act="ai-explain"' +
        (this.explaining ? ' disabled' : '') +
        '>' +
        (this.explaining ? '生成中…' : 'AI 讲解') +
        '</button>' +
        '<button type="button" class="btn btn-soft btn-sm" data-act="ai-similar"' +
        (this.generating ? ' disabled' : '') +
        '>' +
        (this.generating ? '出题中…' : 'AI 同类题') +
        '</button>' +
        '</div>' +
        (this.aiHint
          ? '<div class="ai-hint">' + ui.icon('sparkle', 15) + '<span>' + e(this.aiHint) + '</span></div>'
          : '') +
        '</section>' +

        '<div class="detail-actions">' +
        '<button type="button" class="btn btn-primary" data-act="redo">' +
        ui.icon('play', 16) +
        '单题重做</button>' +
        '<button type="button" class="btn btn-ghost" data-act="edit">' +
        ui.icon('pen', 16) +
        '编辑</button>' +
        '<button type="button" class="btn btn-ghost" data-act="toggle-mastered">' +
        (item.status === 'mastered' ? '移回待复习' : '标记已掌握') +
        '</button>' +
        '<button type="button" class="btn btn-danger" data-act="remove">' +
        ui.icon('trash', 16) +
        '删除</button>' +
        '</div>' +

        '<p class="detail-meta">收录于 ' +
        e(item.createdText) +
        ' · 已练习 ' +
        item.reviewCount +
        ' 次 · 答对 ' +
        item.correctCount +
        ' 次' +
        (item.creatorName ? ' · 由 ' + e(item.creatorName) + ' 录入' : '') +
        '</p>'
      )
    },

    bind(el, signal) {
      el.addEventListener(
        'click',
        (event) => {
          const target = event.target.closest('[data-act]')
          if (!target) return
          const act = target.dataset.act
          if (act === 'back') {
            CTB.app.back('/mistakes')
          } else if (act === 'redo') {
            this.startRedo()
          } else if (act === 'edit') {
            CTB.app.navigate('/editor/' + this.id)
          } else if (act === 'ai-diagnose') {
            this.aiDiagnose()
          } else if (act === 'ai-explain') {
            this.aiExplain()
          } else if (act === 'ai-similar') {
            this.aiSimilar()
          } else if (act === 'toggle-mastered') {
            this.toggleMastered()
          } else if (act === 'remove') {
            this.remove()
          }
        },
        { signal }
      )
    },

    startRedo() {
      if (!this.item) return
      const item = this.item
      CTB.app.startSession({
        mode: 'single',
        title: '单题重做 · ' + item.subject,
        subject: item.subject,
        items: [item]
      })
    },

    toggleMastered() {
      try {
        const updated = repo.toggleMastered(this.id)
        this.item = repo.getMistake(this.id) || updated
        ui.toast(updated.status === 'mastered' ? '已标记为掌握' : '已移回待复习')
        this.paint()
      } catch (error) {
        ui.toast(error.message || '操作失败', 'err')
      }
    },

    async remove() {
      const ok = await ui.confirm({
        title: '删除这道错题？',
        message: '删除后这道错题及其解析将无法恢复。',
        okText: '删除',
        cancelText: '取消',
        danger: true
      })
      if (!ok || !this.alive) return
      try {
        repo.removeMistake(this.id)
        ui.toast('已删除')
        CTB.app.navigate('/mistakes', { replace: true })
      } catch (error) {
        ui.toast(error.message || '删除失败', 'err')
      }
    },

    async aiDiagnose() {
      if (this.diagnosing || this.explaining || this.generating) return
      if (!(await this.ensureAi()) || !this.alive) return
      this.diagnosing = true
      this.aiHint = ''
      this.paint()
      try {
        const result = await ai.diagnose(this.item, {})
        if (!this.alive) return
        repo.updateMistake(this.id, {
          errorType: result.errorType,
          knowledge: result.knowledge,
          answer: result.answer,
          analysis: result.analysis,
          steps: result.steps,
          causeAnalysis: result.causeAnalysis,
          suggestion: result.suggestion
        })
        this.item = repo.getMistake(this.id)
        this.diagnosing = false
        this.aiHint = 'AI 随机从「' + result.angleKey + '」视角重新诊断，错因与解析已更新。'
        this.paint()
      } catch (error) {
        if (!this.alive) return
        this.diagnosing = false
        this.paint()
        ui.alert({ title: 'AI 诊断失败', message: (error && error.message) || '请稍后重试' })
      }
    },

    async aiExplain() {
      if (this.explaining || this.diagnosing || this.generating) return
      if (!(await this.ensureAi()) || !this.alive) return
      this.explaining = true
      this.aiHint = ''
      this.paint()
      try {
        const result = await ai.explain(this.item)
        if (!this.alive) return
        repo.updateMistake(this.id, {
          answer: result.answer || this.item.answer,
          analysis: result.analysis,
          steps: result.steps,
          knowledge: result.knowledge,
          suggestion: result.suggestion
        })
        this.item = repo.getMistake(this.id)
        this.explaining = false
        this.aiHint = 'AI 讲解已生成并保存到这道错题。'
        this.paint()
      } catch (error) {
        if (!this.alive) return
        this.explaining = false
        this.paint()
        ui.alert({ title: 'AI 讲解失败', message: (error && error.message) || '请稍后重试' })
      }
    },

    async aiSimilar() {
      if (this.generating || this.diagnosing || this.explaining) return
      if (!(await this.ensureAi()) || !this.alive) return
      this.generating = true
      this.aiHint = ''
      this.paint()
      try {
        const list = await ai.generateSimilar(this.item, 2)
        if (!this.alive) return
        const item = this.item
        const items = list.map((one, index) => ({
          id: 'ai_' + index + '_' + Date.now().toString(36),
          subject: one.subject || item.subject,
          subjectShort: item.subjectShort,
          subjectBg: item.subjectBg,
          subjectColor: item.subjectColor,
          type: one.type || item.type,
          errorType: item.errorType,
          errorColor: item.errorColor,
          errorBg: item.errorBg,
          knowledge: one.knowledge || item.knowledge,
          stem: one.stem,
          options: one.options || [],
          answer: one.answer,
          analysis: one.analysis,
          steps: [],
          myAnswer: '',
          causeAnalysis: '',
          suggestion: '',
          // 同类题只带原题插图（不含手写作答），保证重做时能看到题干配图而不泄露答案
          hasImage: !!item.figureImage,
          figureImage: item.figureImage || '',
          image: ''
        }))
        this.generating = false
        CTB.app.startSession({
          mode: 'ai',
          title: 'AI 同类题 · ' + item.subject,
          subject: item.subject,
          items
        })
      } catch (error) {
        if (!this.alive) return
        this.generating = false
        this.paint()
        ui.alert({ title: '生成同类题失败', message: (error && error.message) || '请稍后重试' })
      }
    }
  })
})(window.CTB = window.CTB || {})
