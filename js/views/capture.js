(function (CTB) {
  const { ui, ai } = CTB
  const e = ui.esc
  CTB.views = CTB.views || {}

  const STATUS_STEPS = ['正在压缩图片…', 'AI 正在识别题目…', '正在判断错因与知识点…', '正在整理分步解析…']

  CTB.views.capture = ui.createView({
    setup() {
      this.image = ''
      this.analyzing = false
      this.errorMsg = ''
      this.statusText = ''
      this.tickerIndex = 0
      this.ticker = null
    },

    template() {
      const aiReady = ai.isConfigured()
      const previewHtml = this.image
        ? '<div class="capture-preview"><img src="' +
          e(this.image) +
          '" alt="题目图片预览"></div>' +
          '<div class="capture-tools">' +
          '<button type="button" class="btn btn-ghost btn-sm" data-act="pick">' +
          ui.icon('image', 15) +
          '更换图片</button>' +
          '<button type="button" class="btn btn-danger btn-sm" data-act="remove">移除</button>' +
          '</div>'
        : '<button type="button" class="dropzone" data-act="pick">' +
          '<span class="dropzone-icon">' +
          ui.icon('camera', 30) +
          '</span>' +
          '<b>选择或拍摄题目图片</b>' +
          '<small>手机端可直接调用相机，电脑端选择图片文件<br>支持 JPG / PNG，自动压缩后保存在本机</small>' +
          '</button>'

      return (
        '<div class="page-head"><button type="button" class="back-btn" data-act="back" aria-label="返回">' +
        ui.icon('back', 18) +
        '</button><div class="page-head-main"><h1 class="page-title">拍照 / 图片录题</h1>' +
        '<p class="page-sub">上传题目照片，AI 识别题干、答案与解析并预填到录入表单</p></div></div>' +

        '<div class="card capture-card">' +
        '<input id="captureFile" type="file" accept="image/*" capture="environment" class="visually-hidden">' +
        previewHtml +
        (this.analyzing
          ? '<div class="analyzing-box"><span class="spinner"></span><span id="captureStatus">' +
            e(this.statusText || STATUS_STEPS[0]) +
            '</span></div>'
          : '') +
        (this.errorMsg ? '<div class="error-box">' + e(this.errorMsg) + '</div>' : '') +
        (this.image
          ? '<div class="capture-actions">' +
            '<button type="button" class="btn btn-primary btn-block" data-act="analyze"' +
            (this.analyzing ? ' disabled' : '') +
            '>' +
            ui.icon('sparkle', 16) +
            (this.analyzing ? 'AI 识别中…' : 'AI 识别并预填') +
            '</button>' +
            '<button type="button" class="btn btn-ghost btn-block" data-act="skip"' +
            (this.analyzing ? ' disabled' : '') +
            '>不识别，直接手动填</button>' +
            '</div>'
          : '') +
        '</div>' +

        (aiReady
          ? ''
          : '<div class="notice notice-warn">' +
            '<span>尚未配置 AI 模型：你仍可以上传图片后手动填写题干，或先去配置模型再回来用 AI 识别。' +
            ' <a class="link-inline" href="#/ai">去配置 AI</a></span>' +
            '</div>') +

        '<div class="card tips-card">' +
        '<h3 class="block-title">拍照小贴士</h3>' +
        '<ul class="tips-list">' +
        '<li>画面只拍一道题，题干和选项完整入镜，避免边角被裁掉。</li>' +
        '<li>光线充足、正对纸面拍摄，减少阴影和反光；手写答案尽量清晰。</li>' +
        '<li>识别结果只是预填，保存前请在录入页核对题干、选项和答案。</li>' +
        '<li>图片会压缩后只保存在本机浏览器中；使用 AI 识别时图片会发送给你配置的模型服务商。</li>' +
        '</ul>' +
        '</div>'
      )
    },

    bind(el, signal) {
      el.addEventListener(
        'change',
        (event) => {
          if (event.target.id === 'captureFile') this.onFile(event)
        },
        { signal }
      )

      el.addEventListener(
        'click',
        (event) => {
          const target = event.target.closest('[data-act]')
          if (!target) return
          const act = target.dataset.act
          if (act === 'back') {
            CTB.app.back('/home')
          } else if (act === 'pick') {
            const input = el.querySelector('#captureFile')
            if (input && !this.analyzing) input.click()
          } else if (act === 'remove') {
            if (this.analyzing) return
            this.image = ''
            this.errorMsg = ''
            this.rerender()
          } else if (act === 'analyze') {
            this.analyze()
          } else if (act === 'skip') {
            this.skipIdentify()
          }
        },
        { signal }
      )
    },

    async onFile(event) {
      const file = event.target.files && event.target.files[0]
      event.target.value = ''
      if (!file) return
      try {
        const dataUrl = await ui.readImageFile(file, { maxSide: 1280, quality: 0.62 })
        if (!this.alive) return
        this.image = dataUrl
        this.errorMsg = ''
        this.rerender()
      } catch (error) {
        ui.toast(error.message || '图片处理失败', 'err')
      }
    },

    startTicker() {
      this.stopTicker()
      this.tickerIndex = 0
      this.statusText = STATUS_STEPS[0]
      this.ticker = setInterval(() => {
        this.tickerIndex = Math.min(this.tickerIndex + 1, STATUS_STEPS.length - 1)
        this.statusText = STATUS_STEPS[this.tickerIndex]
        const node = document.getElementById('captureStatus')
        if (node) node.textContent = this.statusText
      }, 2000)
    },

    stopTicker() {
      if (this.ticker) {
        clearInterval(this.ticker)
        this.ticker = null
      }
    },

    skipIdentify() {
      if (!this.image) {
        ui.toast('请先选择题目图片', 'err')
        return
      }
      CTB.app.state.editorDraft = { image: this.image, source: 'photo' }
      CTB.app.navigate('/editor')
    },

    async analyze() {
      if (this.analyzing) return
      if (!this.image) {
        ui.toast('请先选择题目图片', 'err')
        return
      }
      if (!ai.isConfigured()) {
        const go = await ui.confirm({
          title: '尚未配置 AI 模型',
          message: '拍照识别需要先填写模型接口与密钥，密钥只保存在本机浏览器。',
          okText: '去设置',
          cancelText: '先手动填'
        })
        if (!this.alive) return
        if (go) CTB.app.navigate('/ai')
        else this.skipIdentify()
        return
      }
      this.analyzing = true
      this.errorMsg = ''
      this.startTicker()
      this.paint()
      try {
        const result = await ai.identifyImage(this.image)
        const figureImage = await ui.cropFigure(this.image, result.figureBox, { maxSide: 1280, quality: 0.72 })
        this.stopTicker()
        if (!this.alive) return
        CTB.app.state.editorDraft = Object.assign({}, result, { image: this.image, figureImage, source: 'photo' })
        this.analyzing = false
        CTB.app.navigate('/editor')
      } catch (error) {
        this.stopTicker()
        if (!this.alive) return
        this.analyzing = false
        this.errorMsg = (error && error.message) || '识别失败，请重试'
        this.paint()
      }
    },

    destroy() {
      this.stopTicker()
    }
  })
})(window.CTB = window.CTB || {})
