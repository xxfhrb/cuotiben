(function (CTB) {
  const { ui, ai, repo } = CTB
  const e = ui.esc
  CTB.views = CTB.views || {}

  // 框选矩形使用相对图片的比例坐标 { x, y, w, h }，取值 0~1
  CTB.views.batch = ui.createView({
    setup() {
      this.image = ''          // 整张试卷图片（压缩后的 data URL）
      this.boxes = []          // 已完成的框选 [{ x, y, w, h }]
      this.draft = null        // 正在拖拽中的框 { x, y, w, h }
      this.dragging = false
      this.analyzing = false
      this.progress = ''       // 进度文案
      this.done = null         // 完成结果 { ok, fail, items }
      this.errorMsg = ''
      this.natural = null      // 原图自然尺寸 { w, h }，仅用于提示
    },

    template() {
      const aiReady = ai.isConfigured()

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
          '<span>在下面图片上按住拖动，框出每一道错题（可框多道）。手机上用手指拖动即可。</span></div>' +
          '<div id="batchCanvas" class="batch-canvas">' +
          '<img id="batchImage" src="' + e(this.image) + '" alt="整张试卷" draggable="false">' +
          '<div id="batchOverlay" class="batch-overlay"></div>' +
          '</div>' +
          '<div class="batch-tools">' +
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
        uploadHtml + selectHtml + progressHtml + actionsHtml +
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
      event.preventDefault()
      this.dragging = true
      this.draft = { x: point.x, y: point.y, w: 0, h: 0 }
      const canvas = document.getElementById('batchCanvas')
      if (canvas && canvas.setPointerCapture) {
        try { canvas.setPointerCapture(event.pointerId) } catch (err) { /* 忽略 */ }
      }
      this.drawOverlay()
    },

    onPointerMove(event) {
      if (!this.dragging || !this.draft) return
      const point = this.pointOf(event)
      if (!point) return
      event.preventDefault()
      this.draft = {
        x: Math.min(this.draft.x, point.x),
        y: Math.min(this.draft.y, point.y),
        w: Math.abs(point.x - this.draft.x),
        h: Math.abs(point.y - this.draft.y)
      }
      this.drawOverlay()
    },

    onPointerUp(event) {
      if (!this.dragging || !this.draft) return
      event.preventDefault()
      this.dragging = false
      const box = this.draft
      this.draft = null
      const canvas = document.getElementById('batchCanvas')
      if (canvas && canvas.releasePointerCapture) {
        try { canvas.releasePointerCapture(event.pointerId) } catch (err) { /* 忽略 */ }
      }
      if (box.w >= 0.03 && box.h >= 0.03) {
        this.boxes.push(box)
      }
      this.paint()
    },

    drawOverlay() {
      const overlay = document.getElementById('batchOverlay')
      if (!overlay) return
      const boxes = this.boxes.slice()
      if (this.draft && this.draft.w > 0 && this.draft.h > 0) boxes.push(this.draft)
      overlay.innerHTML = boxes.map((b, index) =>
        '<div class="batch-box' + (this.draft && index === boxes.length - 1 ? ' is-draft' : '') + '" style="' +
        'left:' + (b.x * 100) + '%;top:' + (b.y * 100) + '%;width:' + (b.w * 100) + '%;height:' + (b.h * 100) + '%">' +
        '<span class="batch-box-no">' + (index + 1) + '</span></div>').join('')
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
          const created = repo.addMistake(Object.assign({}, result, {
            image: cropped,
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
