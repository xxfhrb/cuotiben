(function (CTB) {
  const { ui, repo, ai, constants: C } = CTB
  const e = ui.esc
  CTB.views = CTB.views || {}

  function defaultForm() {
    return {
      subject: '数学',
      type: '单选',
      errorType: '概念不清',
      knowledge: '',
      stem: '',
      optionsText: '',
      myAnswer: '',
      answer: '',
      analysis: '',
      stepsText: '',
      causeAnalysis: '',
      suggestion: '',
      image: '',
      figureImage: ''
    }
  }

  function chipGroup(values, current, act) {
    return values
      .map(
        (val) =>
          '<button type="button" class="chip' +
          (val === current ? ' is-active' : '') +
          '" data-act="' +
          act +
          '" data-value="' +
          e(val) +
          '">' +
          e(val) +
          '</button>'
      )
      .join('')
  }

  CTB.views.editor = ui.createView({
    setup(params) {
      const id = params && params.id
      const key = id ? 'edit:' + id : 'add'
      this.mode = id ? 'edit' : 'add'
      this.editId = id || ''
      this.form = defaultForm()
      this.source = 'manual'
      this.draftNote = ''
      this.aiLoading = false
      this.aiHint = ''
      this.saving = false
      this.skipStash = false

      const draft = !id ? CTB.app.state.editorDraft : null
      if (!id) CTB.app.state.editorDraft = null
      const cache = CTB.app.state.editorCache
      CTB.app.state.editorCache = null

      if (draft) {
        const f = this.form
        if (draft.subject && C.SUBJECT_NAMES.indexOf(draft.subject) !== -1) f.subject = draft.subject
        if (draft.type && C.TYPES.indexOf(draft.type) !== -1) f.type = draft.type
        if (draft.errorType && C.isValidErrorType(draft.errorType)) f.errorType = draft.errorType
        f.knowledge = draft.knowledge || ''
        f.stem = draft.stem || ''
        f.optionsText = Array.isArray(draft.options) ? draft.options.join('\n') : draft.options || ''
        f.myAnswer = draft.myAnswer || ''
        f.answer = draft.answer || ''
        f.analysis = draft.analysis || ''
        f.stepsText = Array.isArray(draft.steps) ? draft.steps.join('\n') : draft.steps || ''
        f.causeAnalysis = draft.causeAnalysis || ''
        f.suggestion = draft.suggestion || ''
        f.image = draft.image || ''
        f.figureImage = draft.figureImage || ''
        this.source = draft.source || 'photo'
        const bi = draft.batchInfo
        this.draftNote = bi
          ? '整卷框选第 ' + bi.done + ' / ' + bi.total + ' 题：图片已就位，填好保存后会自动进入下一框。'
          : (draft.stem
            ? '已由 AI 预填，请核对题干、答案与解析后保存。'
            : '图片已就绪，可手动填写题干，或填写题干后点「AI 帮我解析」。')
        return
      }

      if (cache && cache.key === key) {
        this.form = Object.assign(defaultForm(), cache.form || {})
        this.source = cache.source || 'manual'
        this.draftNote = cache.draftNote || ''
        return
      }

      if (id) {
        const item = repo.getMistake(id)
        if (!item) {
          ui.toast('错题不存在或已被删除', 'err')
          this.skipStash = true
          CTB.app.navigate('/mistakes', { replace: true })
          return
        }
        this.source = item.source
        this.form = {
          subject: item.subject,
          type: item.type,
          errorType: item.errorType,
          knowledge: item.knowledge,
          stem: item.stem,
          optionsText: item.options.join('\n'),
          myAnswer: item.myAnswer,
          answer: item.answer,
          analysis: item.analysis,
          stepsText: item.steps.join('\n'),
          causeAnalysis: item.causeAnalysis,
          suggestion: item.suggestion,
          image: item.image,
          figureImage: item.figureImage
        }
      }
    },

    buildPayload() {
      const f = this.form
      return {
        subject: f.subject,
        type: f.type,
        errorType: f.errorType,
        knowledge: f.knowledge,
        stem: f.stem,
        options: f.optionsText
          .split(/\n+/)
          .map((line) => line.trim())
          .filter(Boolean),
        myAnswer: f.myAnswer,
        answer: f.answer,
        analysis: f.analysis,
        steps: f.stepsText
          .split(/\n+/)
          .map((line) => line.replace(/^\s*\d+[.、)]\s*/, '').trim())
          .filter(Boolean),
        causeAnalysis: f.causeAnalysis,
        suggestion: f.suggestion,
        image: f.image,
        figureImage: f.figureImage,
        source: this.source
      }
    },

    template() {
      const f = this.form
      const imageHtml = f.image
        ? '<div class="image-edit"><img src="' +
          e(f.image) +
          '" alt="题目图片"><div class="image-edit-actions">' +
          '<button type="button" class="btn btn-ghost btn-sm" data-act="choose-image">更换图片</button>' +
          '<button type="button" class="btn btn-danger btn-sm" data-act="remove-image">移除图片</button>' +
          '</div></div>'
        : '<button type="button" class="upload-btn" data-act="choose-image">' +
          ui.icon('image', 22) +
          '<span>添加题目图片</span>' +
          '<small>支持 JPG / PNG，自动压缩后保存在本机</small>' +
          '</button>'

      return (
        '<div class="page-head">' +
        '<button type="button" class="back-btn" data-act="cancel" aria-label="返回">' +
        ui.icon('back', 18) +
        '</button>' +
        '<div class="page-head-main">' +
        '<h1 class="page-title">' +
        (this.mode === 'edit' ? '编辑错题' : '录入错题') +
        '</h1>' +
        '<p class="page-sub">' +
        (this.mode === 'edit' ? '修改后保存，解析与错因会同步更新' : '题干为必填，其余可稍后补充或用 AI 生成') +
        '</p>' +
        '</div>' +
        '</div>' +
        (this.draftNote
          ? '<div class="notice notice-info">' + ui.icon('sparkle', 16) + '<span>' + e(this.draftNote) + '</span></div>'
          : '') +
        '<div class="card form-card">' +
        '<div class="form-section"><div class="field-label">学科</div><div class="chips">' +
        chipGroup(C.SUBJECT_NAMES, f.subject, 'pick-subject') +
        '</div></div>' +
        '<div class="form-section"><div class="field-label">题型</div><div class="chips">' +
        chipGroup(C.TYPES, f.type, 'pick-type') +
        '</div></div>' +
        '<div class="form-section"><div class="field-label">错因类型 <small>优先使用失分自查表原文</small></div><div class="chips">' +
        chipGroup(C.errorChoicesOf(f.subject), f.errorType, 'pick-error') +
        '</div></div>' +
        '<div class="divider"></div>' +
        '<div class="form-grid">' +
        '<label class="field field-full"><span class="field-label">知识点</span>' +
        '<input class="input" data-model="knowledge" value="' +
        e(f.knowledge) +
        '" placeholder="如：二次函数 · 单调性" maxlength="60" autocomplete="off"></label>' +
        '<label class="field field-full"><span class="field-label">题干 <i class="req">*</i></span>' +
        '<textarea class="textarea" data-model="stem" rows="4" placeholder="输入或粘贴完整题干">' +
        e(f.stem) +
        '</textarea></label>' +
        '<label class="field field-full"><span class="field-label">选项 <small>每行一个，如 A. …</small></span>' +
        '<textarea class="textarea" data-model="optionsText" rows="3" placeholder="A. 选项内容&#10;B. 选项内容&#10;（选择题填写，其他题型可留空）">' +
        e(f.optionsText) +
        '</textarea></label>' +
        '<label class="field"><span class="field-label">我的错误作答</span>' +
        '<input class="input" data-model="myAnswer" value="' +
        e(f.myAnswer) +
        '" placeholder="当时写的错误答案" maxlength="200" autocomplete="off"></label>' +
        '<label class="field"><span class="field-label">正确答案</span>' +
        '<input class="input" data-model="answer" value="' +
        e(f.answer) +
        '" placeholder="正确答案" maxlength="300" autocomplete="off"></label>' +
        '<label class="field field-full"><span class="field-label">解析</span>' +
        '<textarea class="textarea" data-model="analysis" rows="3" placeholder="讲解题思路与关键步骤">' +
        e(f.analysis) +
        '</textarea></label>' +
        '<label class="field field-full"><span class="field-label">解题步骤 <small>每行一步</small></span>' +
        '<textarea class="textarea" data-model="stepsText" rows="3" placeholder="写出判别式&#10;解不等式&#10;得出结论">' +
        e(f.stepsText) +
        '</textarea></label>' +
        '<label class="field"><span class="field-label">错因分析</span>' +
        '<textarea class="textarea" data-model="causeAnalysis" rows="3" placeholder="为什么会做错">' +
        e(f.causeAnalysis) +
        '</textarea></label>' +
        '<label class="field"><span class="field-label">改进建议 / 易错提醒</span>' +
        '<textarea class="textarea" data-model="suggestion" rows="3" placeholder="下次如何避免">' +
        e(f.suggestion) +
        '</textarea></label>' +
        '<div class="field field-full"><span class="field-label">题目图片 <small>含作答，仅详情页查看</small></span>' +
        '<input id="editorImageInput" type="file" accept="image/*" class="visually-hidden">' +
        imageHtml +
        '</div>' +
        '<div class="field field-full"><span class="field-label">原题插图 <small>不含作答，练习/组卷时配在题干中</small></span>' +
        '<input id="editorFigureInput" type="file" accept="image/*" class="visually-hidden">' +
        (f.figureImage
          ? '<div class="image-edit"><img src="' + e(f.figureImage) + '" alt="原题插图"><div class="image-edit-actions">' +
            '<button type="button" class="btn btn-ghost btn-sm" data-act="choose-figure">更换插图</button>' +
            '<button type="button" class="btn btn-danger btn-sm" data-act="remove-figure">移除插图</button>' +
            '</div></div>'
          : '<button type="button" class="upload-btn" data-act="choose-figure">' +
            ui.icon('image', 20) +
            '<span>添加原题插图（几何图/电路图等）</span>' +
            '<small>只放题目图形，不要包含手写作答；练习时显示这张图</small>' +
            '</button>') +
        '</div>' +
        '</div>' +
        '</div>' +
        '<div class="editor-actions">' +
        '<button type="button" class="btn btn-soft" data-act="ai-assist"' +
        (this.aiLoading ? ' disabled' : '') +
        '>' +
        ui.icon('sparkle', 16) +
        (this.aiLoading ? 'AI 解析中…' : 'AI 帮我解析') +
        '</button>' +
        '<button type="button" class="btn btn-primary" data-act="save"' +
        (this.saving ? ' disabled' : '') +
        '>' +
        (this.saving ? '保存中…' : this.mode === 'edit' ? '保存修改' : '保存错题') +
        '</button>' +
        '</div>' +
        (this.aiHint
          ? '<div class="ai-hint">' + ui.icon('sparkle', 15) + '<span>' + e(this.aiHint) + '</span></div>'
          : '')
      )
    },

    bind(el, signal) {
      el.addEventListener(
        'input',
        (event) => {
          const field = event.target.dataset ? event.target.dataset.model : ''
          if (!field) return
          this.form[field] = event.target.value
        },
        { signal }
      )

      el.addEventListener(
        'change',
        (event) => {
          if (event.target.id === 'editorImageInput') this.onImageChange(event)
          else if (event.target.id === 'editorFigureInput') this.onFigureChange(event)
        },
        { signal }
      )

      el.addEventListener(
        'click',
        (event) => {
          const target = event.target.closest('[data-act]')
          if (!target) return
          const act = target.dataset.act
          if (act === 'cancel') {
            this.cancel()
          } else if (act === 'pick-subject') {
            const next = target.dataset.value
            const options = C.errorChoicesOf(next)
            if (options.indexOf(this.form.errorType) === -1 && C.isLossReason(this.form.errorType)) {
              this.form.errorType = options[0]
            }
            this.form.subject = next
            this.rerender()
          } else if (act === 'pick-type') {
            this.form.type = target.dataset.value
            this.rerender()
          } else if (act === 'pick-error') {
            this.form.errorType = target.dataset.value
            this.rerender()
          } else if (act === 'choose-image') {
            const input = el.querySelector('#editorImageInput')
            if (input) input.click()
          } else if (act === 'remove-image') {
            this.form.image = ''
            this.rerender()
          } else if (act === 'choose-figure') {
            const input = el.querySelector('#editorFigureInput')
            if (input) input.click()
          } else if (act === 'remove-figure') {
            this.form.figureImage = ''
            this.rerender()
          } else if (act === 'ai-assist') {
            this.aiAssist()
          } else if (act === 'save') {
            this.save()
          }
        },
        { signal }
      )
    },

    cancel() {
      this.skipStash = true
      CTB.app.back('/mistakes')
    },

    async onImageChange(event) {
      const file = event.target.files && event.target.files[0]
      event.target.value = ''
      if (!file) return
      try {
        const dataUrl = await ui.readImageFile(file, { maxSide: 1280, quality: 0.62 })
        if (!this.alive) return
        this.form.image = dataUrl
        this.rerender()
        ui.toast('图片已添加')
      } catch (error) {
        ui.toast(error.message || '图片处理失败', 'err')
      }
    },

    async onFigureChange(event) {
      const file = event.target.files && event.target.files[0]
      event.target.value = ''
      if (!file) return
      try {
        const dataUrl = await ui.readImageFile(file, { maxSide: 1280, quality: 0.62 })
        if (!this.alive) return
        this.form.figureImage = dataUrl
        this.rerender()
        ui.toast('原题插图已添加')
      } catch (error) {
        ui.toast(error.message || '图片处理失败', 'err')
      }
    },

    async aiAssist() {
      if (this.aiLoading) return
      if (!this.form.stem.trim()) {
        ui.toast('请先输入题干', 'err')
        const ta = this.el.querySelector('[data-model="stem"]')
        if (ta) ta.focus()
        return
      }
      if (!ai.isConfigured()) {
        const go = await ui.confirm({
          title: '尚未配置 AI 模型',
          message: '配置模型后可以使用 AI 解析、错因诊断与同类题。',
          okText: '去设置',
          cancelText: '取消'
        })
        if (go) CTB.app.navigate('/ai')
        return
      }
      this.aiLoading = true
      this.aiHint = ''
      this.rerender()
      try {
        const result = await ai.diagnose(this.buildPayload(), {})
        if (!this.alive) return
        const f = this.form
        f.subject = result.subject
        f.type = result.type
        f.errorType = result.errorType
        if (result.knowledge) f.knowledge = result.knowledge
        if (result.answer) f.answer = result.answer
        if (result.analysis) f.analysis = result.analysis
        if (result.steps && result.steps.length) f.stepsText = result.steps.join('\n')
        if (result.causeAnalysis) f.causeAnalysis = result.causeAnalysis
        if (result.suggestion) f.suggestion = result.suggestion
        this.aiLoading = false
        this.aiHint =
          'AI 已从「' + result.angleKey + '」视角补全解析与错因' +
          (C.isLossReason(result.errorType) ? '（错因按失分自查表原文填入）' : '') +
          '，请核对后保存。'
        this.rerender()
      } catch (error) {
        if (!this.alive) return
        this.aiLoading = false
        this.rerender()
        ui.alert({ title: 'AI 解析失败', message: (error && error.message) || '请稍后重试' })
      }
    },

    async save() {
      if (this.saving) return
      if (!this.form.stem.trim()) {
        ui.toast('请填写题干', 'err')
        const ta = this.el.querySelector('[data-model="stem"]')
        if (ta) ta.focus()
        return
      }
      this.saving = true
      this.rerender()
      try {
        const payload = this.buildPayload()
        if (this.mode === 'edit') {
          repo.updateMistake(this.editId, payload)
          this.skipStash = true
          ui.toast('已保存修改')
          CTB.app.navigate('/detail/' + this.editId, { replace: true })
        } else {
          const created = repo.addMistake(payload)
          this.skipStash = true
          const q = CTB.app.state.batchQueue
          if (q && q.boxes && q.boxes.length) {
            // 整卷逐框录入：还有下一框，裁剪后继续
            const nextBox = q.boxes.shift()
            const cropped = await ui.cropBox(q.image, nextBox, { maxSide: 1280, quality: 0.72 })
            q.done += 1
            const batchInfo = { done: q.done, total: q.total }
            CTB.app.state.editorDraft = { image: cropped, source: 'photo', batchInfo }
            if (!q.boxes.length) CTB.app.state.batchQueue = null
            ui.toast('已录入第 ' + (q.done - 1) + ' 题，继续下一框')
            // 当前 hash 已是 #/editor，直接重渲染以消费新的草稿
            CTB.app.render()
          } else {
            CTB.app.state.batchQueue = null
            ui.toast('已收入错题库')
            CTB.app.navigate('/detail/' + created.id, { replace: true })
          }
        }
      } catch (error) {
        if (!this.alive) return
        this.saving = false
        this.rerender()
        ui.toast((error && error.message) || '保存失败', 'err')
      }
    },

    destroy() {
      if (!this.skipStash && this.form && this.mode) {
        CTB.app.state.editorCache = {
          key: this.mode === 'edit' ? 'edit:' + this.editId : 'add',
          form: Object.assign({}, this.form),
          source: this.source,
          draftNote: this.draftNote
        }
      } else {
        CTB.app.state.editorCache = null
      }
    }
  })
})(window.CTB = window.CTB || {})
