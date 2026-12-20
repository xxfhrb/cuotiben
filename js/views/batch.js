(function (CTB) {
  const { ui, ai, repo } = CTB
  const e = ui.esc
  CTB.views = CTB.views || {}

  // 框选矩形使用相对图片的比例坐标 { x, y, w, h }，取值 0~1
  const MIN_BOX = 0.03
  const HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']

  function clamp(value, lo, hi) {
    return Math.min(hi, Math.max(lo, value))
  }

  // 按手柄方向缩放矩形，保证不越界且不小于最小尺寸
  function resizeBox(box, handle, dx, dy) {
    let { x, y, w, h } = box
    if (handle.indexOf('w') >= 0) {
      const nx = clamp(x + dx, 0, x + w - MIN_BOX)
      w = x + w - nx
      x = nx
    }
    if (handle.indexOf('e') >= 0) w = clamp(w + dx, MIN_BOX, 1 - x)
    if (handle.indexOf('n') >= 0) {
      const ny = clamp(y + dy, 0, y + h - MIN_BOX)
      h = y + h - ny
      y = ny
    }
    if (handle.indexOf('s') >= 0) h = clamp(h + dy, MIN_BOX, 1 - y)
    return { x, y, w, h }
  }

  CTB.views.batch = ui.createView({
    setup() {
      this.image = ''          // 整张试卷图片（压缩后的 data URL）
      this.boxes = []          // 已完成的框选 [{ x, y, w, h }]
      this.draft = null        // 正在拖拽中的框 { x, y, w, h }
      this.dragState = null    // { mode: 'new'|'move'|'resize', index, handle, start, original }
      this.selected = -1
      this.detectBusy = false  // AI 自动识别标记题中
      this.gradeBusy = false   // AI 批改整卷中
      this.gradeResults = null // 批改结果（含每题框与对错），用于直接入库
      this.analyzing = false
      this.progress = ''       // 进度文案
      this.done = null         // 完成结果 { ok, fail, items }
      this.errorMsg = ''
      this.natural = null      // 原图自然尺寸 { w, h }，仅用于提示
    },

    template() {
      const aiReady = ai.isConfigured()

      // 用户指定的固定提示：告诉学生先在题号前划圈，AI 即可直接识别
      const markHint =
        '<p class="batch-mark-hint">' + ui.icon('info', 13) +
        '<span>需要改错的试题，请用笔在题号前划圈，将直接识别。</span></p>'

      const uploadHtml = this.image
        ? ''
        : '<button type="button" class="dropzone" data-act="pick">' +
          '<span class="dropzone-icon">' + ui.icon('camera', 30) + '</span>' +
          '<b>选择或拍摄整张试卷</b>' +
          '<small>把整张卷子拍全、拍正，接下来在图片上框选每一道错题<br>手机可直接调用相机，电脑选择图片文件</small>' +
          '</button>'

      const selectHtml = this.image
        ? '<div class="batch-stage">' +
          '<div class="batch-stage-hint">' + ui.icon('info', 14) +
          '<span>在空白处拖动框出题目（想加第二、第三框，请在框外的空白处拖）；框好后：拖四角斜向缩放、拖四边上下左右缩放、拖框中间移动位置。手机上用手指操作即可。</span></div>' +
          '<div id="batchCanvas" class="batch-canvas">' +
          '<img id="batchImage" src="' + e(this.image) + '" alt="整张试卷" draggable="false">' +
          '<div id="batchOverlay" class="batch-overlay"></div>' +
          '</div>' +
          '<div class="batch-tools">' +
          '<button type="button" class="btn btn-primary btn-sm" data-act="grade"' + (this.gradeBusy || this.detectBusy || this.analyzing ? ' disabled' : '') + '>' +
          ui.icon('sparkle', 15) + (this.gradeBusy ? '正在批改…' : 'AI 批改整卷（未批改）') + '</button>' +
          '<button type="button" class="btn btn-soft btn-sm" data-act="detect"' + (this.detectBusy || this.gradeBusy || this.analyzing ? ' disabled' : '') + '>' +
          ui.icon('sparkle', 15) + (this.detectBusy ? '正在识别标记…' : 'AI 识别错标记并框选') + '</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-act="pick">' + ui.icon('image', 15) + '更换试卷</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-act="undo"' + (this.boxes.length ? '' : ' disabled') + '>撤销上一框</button>' +
          '<button type="button" class="btn btn-danger btn-sm" data-act="clear"' + (this.boxes.length ? '' : ' disabled') + '>清空框选</button>' +
          '</div>' +
          '<p class="batch-count">已框选 <b>' + this.boxes.length + '</b> 道题' +
          (this.natural ? '<span class="batch-size">（原图 ' + this.natural.w + '×' + this.natural.h + '）</span>' : '') + '</p>' +
          '</div>'
        : ''

      const actionsHtml = this.image && !this.analyzing
        ? '<div class="batch-actions">' +
          '<button type="button" class="btn btn-primary btn-block" data-act="analyze"' + (this.boxes.length ? '' : ' disabled') + '>' +
          ui.icon('sparkle', 16) + '识别并生成 ' + (this.boxes.length || '') + ' 道错题' +
          '</button>' +
          (this.boxes.length
            ? '<button type="button" class="btn btn-ghost btn-block" data-act="manual">不识别，把框选题逐个手动填</button>'
            : '<p class="batch-tip">先在图片上框出至少一道题，再点识别。</p>') +
          '</div>'
        : ''

      const progressHtml = this.analyzing
        ? '<div class="analyzing-box"><span class="spinner"></span><span>' + e(this.progress || '正在准备…') + '</span></div>' +
          '<div class="batch-progress"><div class="batch-progress-fill" style="width:' + (this.progressPct || 0) + '%"></div></div>'
        : ''

      const doneHtml = this.done
        ? '<div class="card batch-result">' +
          '<h3 class="block-title">批量录入完成</h3>' +
          '<p class="batch-result-sum">成功 <b>' + this.done.ok + '</b> 道' + (this.done.fail ? '，失败 ' + this.done.fail + ' 道' : '') + '</p>' +
          (this.done.items.length
            ? '<div class="batch-result-list">' + this.done.items.map((m, i) =>
              '<a class="batch-result-item" href="#/detail/' + e(m.id) + '">' +
              (m.image ? '<img src="' + e(m.image) + '" alt="错题">' : '') +
              '<span><b>' + (i + 1) + '. ' + e(m.subject) + ' · ' + e(m.errorType) + '</b>' +
              '<small>' + e(m.stem ? m.stem.slice(0, 40) : '（题干待补充）') + '</small></span>' +
              ui.icon('right', 16) + '</a>').join('') + '</div>'
            : '') +
          '<div class="batch-result-actions">' +
          '<a class="btn btn-primary btn-sm" href="#/mistakes">去错题库</a>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-act="restart">继续框选录入</button>' +
          '</div></div>'
        : ''

      return (
        '<div class="page-head"><button type="button" class="back-btn" data-act="back" aria-label="返回">' +
        ui.icon('back', 18) + '</button><div class="page-head-main"><h1 class="page-title">整卷框选录入</h1>' +
        '<p class="page-sub">拍整张卷子 → 框选题目 → 自动生成多道错题</p></div></div>' +

        '<div class="card batch-card">' +
        '<input id="batchFile" type="file" accept="image/*" capture="environment" class="visually-hidden">' +
        markHint + uploadHtml + selectHtml + progressHtml + actionsHtml +
        (this.errorMsg ? '<div class="error-box">' + e(this.errorMsg) + '</div>' : '') +
        '</div>' +

        doneHtml +

        (!aiReady && !this.done
          ? '<div class="notice notice-warn"><span>批量识别需要先配置 AI 模型。也可以框选后逐个手动填写。' +
            ' <a class="link-inline" href="#/ai">去配置 AI</a></span></div>'
          : '') +

        '<div class="card tips-card">' +
        '<h3 class="block-title">框选小贴士</h3>' +
        '<ul class="tips-list">' +
        '<li>整张卷子一次拍全、拍正，光线充足，避免阴影和反光。</li>' +
        '<li>每道题框一个矩形，把题干、选项和手写作答完整框进去，别框到相邻题目。</li>' +
        '<li>拖框中间可整体移动（不缩放）；拖四角沿斜向缩放，拖四边沿水平/垂直缩放；只有拖框外空白处才会新建下一框。</li>' +
        '<li>框选后 AI 会逐题识别题干、答案、错因与解析；生成后请到错题详情核对。</li>' +
        '<li>每张裁剪图会随错题一起保存，重做、练习和组卷打印时都会带上原题插图。</li>' +
        '</ul></div>'
      )
    },

    bind(el, signal) {
      el.addEventListener('change', (event) => {
        if (event.target.id === 'batchFile') this.onFile(event)
      }, { signal })

      el.addEventListener('click', (event) => {
        const target = event.target.closest('[data-act]')
        if (!target) return
        const act = target.dataset.act
        if (act === 'back') {
          CTB.app.back('/home')
        } else if (act === 'pick') {
          if (!this.analyzing) {
            const input = el.querySelector('#batchFile')
            if (input) input.click()
          }
        } else if (act === 'undo') {
          if (this.analyzing || !this.boxes.length) return
          this.boxes.pop()
          this.paint()
        } else if (act === 'clear') {
          if (this.analyzing || !this.boxes.length) return
          this.boxes = []
          this.paint()
        } else if (act === 'grade') {
          this.gradeWholePaper()
        } else if (act === 'detect') {
          this.detectMarked()
        } else if (act === 'analyze') {
          this.analyze()
        } else if (act === 'manual') {
          this.manualMode()
        } else if (act === 'restart') {
          this.restart()
        }
      }, { signal })

      // 统一用 Pointer Events，兼容鼠标与触摸
      const canvas = el.querySelector('#batchCanvas')
      if (canvas) {
        canvas.addEventListener('pointerdown', (event) => this.onPointerDown(event), { signal })
        canvas.addEventListener('pointermove', (event) => this.onPointerMove(event), { signal })
        canvas.addEventListener('pointerup', (event) => this.onPointerUp(event), { signal })
        canvas.addEventListener('pointercancel', (event) => this.onPointerUp(event), { signal })
      }
    },

    afterRender() {
      this.drawOverlay()
    },

    // 图片显示区坐标 → 归一化比例
    pointOf(event) {
      const canvas = document.getElementById('batchCanvas')
      if (!canvas) return null
      const rect = canvas.getBoundingClientRect()
      if (!rect.width || !rect.height) return null
      const x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))
      const y = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height))
      return { x, y }
    },

    onPointerDown(event) {
      if (this.analyzing || !this.image) return
      const point = this.pointOf(event)
      if (!point) return
      const target = event.target
      const handleEl = target.closest('[data-handle]')
      const boxEl = target.closest('[data-box-index]')

      // 拖手柄缩放已有框
      if (handleEl && !this.draft) {
        event.preventDefault()
        const index = Number(handleEl.dataset.boxIndex)
        this.selected = index
        this.dragState = {
          mode: 'resize',
          index,
          handle: handleEl.dataset.handle,
          start: point,
          original: Object.assign({}, this.boxes[index])
        }
      } else if (boxEl && !this.draft) {
        // 拖框体移动位置
        event.preventDefault()
        const index = Number(boxEl.dataset.boxIndex)
        this.selected = index
        this.dragState = {
          mode: 'move',
          index,
          start: point,
          original: Object.assign({}, this.boxes[index])
        }
      } else {
        // 空白处新建框
        event.preventDefault()
        this.dragState = { mode: 'new', start: point }
        this.draft = { x: point.x, y: point.y, w: 0, h: 0 }
        this.selected = -1
      }

      const canvas = document.getElementById('batchCanvas')
      if (canvas && canvas.setPointerCapture) {
        try { canvas.setPointerCapture(event.pointerId) } catch (err) { /* 忽略 */ }
      }
      this.drawOverlay()
    },

    onPointerMove(event) {
      if (!this.dragState) return
      const point = this.pointOf(event)
      if (!point) return
      event.preventDefault()
      const state = this.dragState

      if (state.mode === 'new') {
        this.draft = {
          x: Math.min(state.start.x, point.x),
          y: Math.min(state.start.y, point.y),
          w: Math.abs(point.x - state.start.x),
          h: Math.abs(point.y - state.start.y)
        }
      } else {
        const dx = point.x - state.start.x
        const dy = point.y - state.start.y
        const original = state.original
        if (state.mode === 'move') {
          this.boxes[state.index] = {
            x: clamp(original.x + dx, 0, 1 - original.w),
            y: clamp(original.y + dy, 0, 1 - original.h),
            w: original.w,
            h: original.h
          }
        } else if (state.mode === 'resize') {
          this.boxes[state.index] = resizeBox(original, state.handle, dx, dy)
        }
      }
      this.drawOverlay()
    },

    onPointerUp(event) {
      if (!this.dragState) return
      event.preventDefault()
      const state = this.dragState
      this.dragState = null
      const canvas = document.getElementById('batchCanvas')
      if (canvas && canvas.releasePointerCapture) {
        try { canvas.releasePointerCapture(event.pointerId) } catch (err) { /* 忽略 */ }
      }
      if (state.mode === 'new') {
        const box = this.draft
        this.draft = null
        if (box.w >= MIN_BOX && box.h >= MIN_BOX) this.boxes.push(box)
      }
      this.paint()
    },

    drawOverlay() {
      const overlay = document.getElementById('batchOverlay')
      if (!overlay) return
      const boxes = this.boxes.slice()
      if (this.draft && this.draft.w > 0 && this.draft.h > 0) boxes.push(this.draft)
      overlay.innerHTML = boxes.map((b, index) => {
        const isDraft = !!(this.draft && index === boxes.length - 1)
        const handles = isDraft
          ? ''
          : HANDLES.map((h) =>
            '<span class="batch-handle batch-handle-' + h + '" data-handle="' + h +
            '" data-box-index="' + index + '" aria-label="调整大小"></span>').join('')
        return (
          '<div class="batch-box' + (isDraft ? ' is-draft' : '') +
          (this.selected === index ? ' is-selected' : '') +
          '" data-box-index="' + index + '" style="' +
          'left:' + (b.x * 100) + '%;top:' + (b.y * 100) + '%;width:' + (b.w * 100) + '%;height:' + (b.h * 100) + '%">' +
          '<span class="batch-box-no">' + (index + 1) + '</span>' + handles + '</div>'
        )
      }).join('')
    },

    async onFile(event) {
      const file = event.target.files && event.target.files[0]
      event.target.value = ''
      if (!file) return
      try {
        const dataUrl = await ui.readImageFile(file, { maxSide: 1600, quality: 0.7 })
        if (!this.alive) return
        const img = new Image()
        img.onload = () => {
          if (!this.alive) return
          this.natural = { w: img.naturalWidth || img.width, h: img.naturalHeight || img.height }
          this.image = dataUrl
          this.boxes = []
          this.done = null
          this.errorMsg = ''
          this.paint()
        }
        img.onerror = () => ui.toast('图片解析失败，请换一张', 'err')
        img.src = dataUrl
      } catch (error) {
        ui.toast((error && error.message) || '图片处理失败', 'err')
      }
    },

    // AI 批改整张未批改试卷：逐题判定对错，自动框出做错的题，询问是否直接入库
    async gradeWholePaper() {
      if (this.gradeBusy || this.detectBusy || this.analyzing || !this.image) return
      if (!ai.isConfigured()) {
        const go = await ui.confirm({
          title: '尚未配置 AI 模型',
          message: 'AI 批改整卷需要填写支持识图的模型接口与密钥，密钥只保存在本机浏览器。你也可以手动框选题目。',
          okText: '去设置',
          cancelText: '先手动框'
        })
        if (!this.alive) return
        if (go) CTB.app.navigate('/ai')
        return
      }

      this.gradeBusy = true
      this.errorMsg = ''
      this.paint()
      try {
        const items = await ai.gradePaper(this.image)
        if (!this.alive) return
        const wrong = items.filter((item) => item.isWrong)
        if (!wrong.length) {
          ui.toast('AI 没有发现做错的题。如果是已批改试卷，请改用「AI 识别错标记并框选」', 'err')
          return
        }
        this.boxes = wrong.map((item) => item.box).slice(0, 30)
        this.gradeResults = wrong.slice(0, 30)
        this.selected = -1
        this.gradeBusy = false
        this.paint()
        const put = await ui.confirm({
          title: '批改完成 · ' + wrong.length + ' 道错题',
          message: 'AI 已判定并框出 ' + wrong.length + ' 道做错的题。是否直接把这 ' + wrong.length + ' 道错题放入错题本？选择「先调整」可手动修改框选后再识别。',
          okText: '直接放入错题本',
          cancelText: '先调整/手动框'
        })
        if (!this.alive) return
        if (put) {
          this.addGradedDirectly()
        } else {
          ui.toast('错题已框出，可调整后点「识别并生成」')
        }
      } catch (error) {
        if (!this.alive) return
        this.errorMsg = (error && error.message) || '批改失败，请重试'
        ui.toast(this.errorMsg, 'err')
      } finally {
        if (this.alive) {
          this.gradeBusy = false
          this.paint()
        }
      }
    },

    // 把 AI 批改出的错题连同裁剪图、干净插图直接入库
    async addGradedDirectly() {
      const results = this.gradeResults || []
      if (!results.length) return
      this.analyzing = true
      this.errorMsg = ''
      this.progressPct = 0
      this.done = null
      this.paint()
      const okItems = []
      let fail = 0
      for (let i = 0; i < results.length; i += 1) {
        if (!this.alive) return
        const item = results[i]
        this.progress = '正在保存第 ' + (i + 1) + ' / ' + results.length + ' 道错题…'
        this.progressPct = Math.round((i / results.length) * 100)
        this.paint()
        try {
          const cropped = await ui.cropBox(this.image, item.box, { maxSide: 1280, quality: 0.72 })
          const figureImage = await ui.cropFigure(cropped, item.figureBox, { maxSide: 1280, quality: 0.72 })
          const created = repo.addMistake(Object.assign({}, item, {
            image: cropped,
            figureImage,
            myAnswer: item.myAnswer || '',
            source: 'photo'
          }))
          okItems.push(created)
        } catch (error) {
          fail += 1
        }
      }
      if (!this.alive) return
      this.analyzing = false
      this.progressPct = 100
      this.done = { ok: okItems.length, fail, items: okItems }
      this.gradeResults = null
      this.image = ''
      this.boxes = []
      this.paint()
      ui.toast('已入库 ' + okItems.length + ' 道错题' + (fail ? '，' + fail + ' 道失败' : ''), fail ? 'err' : undefined)
    },

    // AI 自动识别试卷上打了叉 / 题号前画圈的题目，直接生成框选
    async detectMarked() {
      if (this.detectBusy || this.analyzing || !this.image) return
      if (!ai.isConfigured()) {
        const go = await ui.confirm({
          title: '尚未配置 AI 模型',
          message: '自动识别错标记需要填写模型接口与密钥（支持识图模型），密钥只保存在本机浏览器。你也可以直接在图片上手动框选。',
          okText: '去设置',
          cancelText: '先手动框'
        })
        if (!this.alive) return
        if (go) CTB.app.navigate('/ai')
        return
      }

      this.detectBusy = true
      this.errorMsg = ''
      this.paint()
      try {
        const boxes = await ai.detectMarkedAreas(this.image)
        if (!this.alive) return
        if (!boxes.length) {
          ui.toast('没有识别到错标记，请在题号前画圈或在题目上打叉后再试，也可以手动框选', 'err')
        } else {
          this.boxes = boxes.slice(0, 30)
          this.selected = -1
          ui.toast('已自动框出 ' + this.boxes.length + ' 道标记题，可再调整或手动补框')
        }
      } catch (error) {
        if (!this.alive) return
        this.errorMsg = (error && error.message) || '识别失败，请重试'
        ui.toast(this.errorMsg, 'err')
      } finally {
        if (this.alive) {
          this.detectBusy = false
          this.paint()
        }
      }
    },

    async analyze() {
      if (this.analyzing || !this.boxes.length) return
      if (!ai.isConfigured()) {
        const go = await ui.confirm({
          title: '尚未配置 AI 模型',
          message: '批量识别需要填写模型接口与密钥，密钥只保存在本机浏览器。你也可以框选后逐个手动填写。',
          okText: '去设置',
          cancelText: '先手动填'
        })
        if (!this.alive) return
        if (go) CTB.app.navigate('/ai')
        else this.manualMode()
        return
      }

      this.analyzing = true
      this.errorMsg = ''
      this.done = null
      this.progressPct = 0
      this.progress = '正在裁剪第 1 / ' + this.boxes.length + ' 道题…'
      this.paint()

      const total = this.boxes.length
      const okItems = []
      let fail = 0

      for (let i = 0; i < total; i += 1) {
        if (!this.alive) return
        this.progress = '正在识别第 ' + (i + 1) + ' / ' + total + ' 道题…'
        this.progressPct = Math.round((i / total) * 100)
        this.paint()
        try {
          const cropped = await ui.cropBox(this.image, this.boxes[i], { maxSide: 1280, quality: 0.72 })
          const result = await ai.identifyImage(cropped)
          const figureImage = await ui.cropFigure(cropped, result.figureBox, { maxSide: 1280, quality: 0.72 })
          const created = repo.addMistake(Object.assign({}, result, {
            image: cropped,
            figureImage,
            source: 'photo'
          }))
          okItems.push(created)
        } catch (error) {
          fail += 1
        }
      }

      if (!this.alive) return
      this.analyzing = false
      this.progressPct = 100
      this.done = { ok: okItems.length, fail, items: okItems }
      this.image = ''
      this.boxes = []
      this.paint()
      ui.toast('已录入 ' + okItems.length + ' 道错题' + (fail ? '，' + fail + ' 道识别失败' : ''), fail ? 'err' : undefined)
    },

    manualMode() {
      // 无 AI 时逐框手动录入：第一框带入裁剪图，余下框存入队列，录入页保存后自动继续
      if (!this.boxes.length) return
      const pending = this.boxes.slice()
      ui.cropBox(this.image, pending[0], { maxSide: 1280, quality: 0.72 }).then((cropped) => {
        if (!this.alive) return
        CTB.app.state.batchQueue = { image: this.image, boxes: pending.slice(1), total: pending.length, done: 1 }
        CTB.app.state.editorDraft = { image: cropped, source: 'photo', batchInfo: { done: 1, total: pending.length } }
        CTB.app.navigate('/editor')
      }).catch(() => {
        ui.toast('裁剪失败，请重新框选', 'err')
      })
    },

    restart() {
      this.image = ''
      this.boxes = []
      this.done = null
      this.errorMsg = ''
      this.natural = null
      this.paint()
    },

    destroy() {
      // 无定时器，留空以便扩展
    }
  })
})(window.CTB = window.CTB || {})
