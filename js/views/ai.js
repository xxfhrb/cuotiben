(function (CTB) {
  const { ui, repo, ai } = CTB
  const e = ui.esc
  CTB.views = CTB.views || {}

  const PRESETS = [
    { name: 'DeepSeek', baseUrl: 'https://api.deepseek.com/v1', model: 'deepseek-chat', visionModel: '' },
    { name: '通义千问', baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1', model: 'qwen-plus', visionModel: 'qwen-vl-plus' },
    { name: '智谱 GLM', baseUrl: 'https://open.bigmodel.cn/api/paas/v4', model: 'glm-4-flash', visionModel: 'glm-4v-flash' }
  ]

  CTB.views.ai = ui.createView({
    setup() {
      this.form = repo.getAiConfig()
      this.showKey = false
      this.testing = false
      this.testMsg = ''
      this.testOk = false
    },

    template() {
      const f = this.form
      const presets = PRESETS.map(
        (preset, index) =>
          '<button type="button" class="chip" data-act="apply-preset" data-index="' +
          index +
          '">' +
          e(preset.name) +
          '</button>'
      ).join('')

      return (
        '<div class="page-head"><button type="button" class="back-btn" data-act="back" aria-label="返回">' +
        ui.icon('back', 18) +
        '</button><div class="page-head-main"><h1 class="page-title">AI 模型设置</h1>' +
        '<p class="page-sub">连接你自己的大模型，用于拍照识题、错因诊断、讲解和同类题</p></div></div>' +

        '<section class="card ai-intro">' +
        '<span class="ai-intro-icon">' +
        ui.icon('sparkle', 24) +
        '</span>' +
        '<div><h2 class="ai-intro-title">连接你自己的大模型</h2>' +
        '<p class="ai-intro-desc">支持任意 OpenAI 兼容的 Chat Completions 接口。配置一次，即可使用拍照识题、AI 随机诊断、AI 讲解与同类题。</p></div>' +
        '</section>' +

        '<div class="card">' +
        '<div class="field-label first-label">快速填入参考地址</div>' +
        '<div class="chips">' +
        presets +
        '</div>' +
        '<p class="hint-line">只填入接口地址与模型名，不会填入密钥；API Key 需要你在对应平台自行申请后填写。</p>' +
        '</div>' +

        '<div class="card form-card">' +
        '<label class="field field-full"><span class="field-label">接口地址（Base URL）</span>' +
        '<input class="input" data-model="baseUrl" value="' +
        e(f.baseUrl) +
        '" placeholder="https://api.deepseek.com/v1" autocomplete="off" spellcheck="false"></label>' +
        '<div class="field field-full"><span class="field-label">API Key</span>' +
        '<div class="key-row">' +
        '<input class="input" type="' +
        (this.showKey ? 'text' : 'password') +
        '" data-model="apiKey" value="' +
        e(f.apiKey) +
        '" placeholder="sk-…" autocomplete="off" spellcheck="false">' +
        '<button type="button" class="btn btn-ghost btn-sm" data-act="toggle-key">' +
        (this.showKey ? '隐藏' : '显示') +
        '</button>' +
        '</div></div>' +
        '<label class="field field-full"><span class="field-label">文本模型名称</span>' +
        '<input class="input" data-model="model" value="' +
        e(f.model) +
        '" placeholder="如 deepseek-chat" autocomplete="off" spellcheck="false"></label>' +
        '<label class="field field-full"><span class="field-label">视觉模型名称 <small>拍照识题用，可选</small></span>' +
        '<input class="input" data-model="visionModel" value="' +
        e(f.visionModel) +
        '" placeholder="留空则沿用文本模型；拍照需模型支持图片输入" autocomplete="off" spellcheck="false"></label>' +
        (this.testMsg
          ? '<div class="test-result ' +
            (this.testOk ? 'is-ok' : 'is-fail') +
            '">' +
            e(this.testMsg) +
            '</div>'
          : '') +
        '<div class="ai-form-actions">' +
        '<button type="button" class="btn btn-soft" data-act="test"' +
        (this.testing ? ' disabled' : '') +
        '>' +
        (this.testing ? '正在测试连接…' : '保存并测试连接') +
        '</button>' +
        '<button type="button" class="btn btn-primary" data-act="save">保存设置</button>' +
        '</div>' +
        '</div>' +

        '<div class="notice">' +
        '<span>说明：API Key 只保存在本机浏览器中，不会上传到知错本以外的服务器；使用拍照识别、AI 诊断时，题目文字或图片会直接发送给你所填写的模型服务商。浏览器会直接请求该接口，若服务商不允许浏览器跨域访问（CORS），连接会失败，可改用支持浏览器直连的接口或本机代理地址。请勿在公共设备上保存密钥。</span>' +
        '</div>'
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
        'click',
        (event) => {
          const target = event.target.closest('[data-act]')
          if (!target) return
          const act = target.dataset.act
          if (act === 'back') {
            CTB.app.back('/me')
          } else if (act === 'apply-preset') {
            const preset = PRESETS[Number(target.dataset.index)]
            if (!preset) return
            this.form.baseUrl = preset.baseUrl
            this.form.model = preset.model
            this.form.visionModel = preset.visionModel
            this.testMsg = ''
            this.rerender()
            ui.toast('已填入「' + preset.name + '」参考地址，请填写 API Key')
          } else if (act === 'toggle-key') {
            this.showKey = !this.showKey
            this.rerender()
          } else if (act === 'save') {
            this.save()
          } else if (act === 'test') {
            this.test()
          }
        },
        { signal }
      )
    },

    save() {
      const form = this.form
      if (!form.baseUrl.trim() || !form.model.trim()) {
        ui.toast('请填写接口地址与模型名称', 'err')
        return
      }
      try {
        repo.saveAiConfig(form)
        CTB.app.refreshChrome()
        ui.toast('已保存到本机')
      } catch (error) {
        ui.toast(error.message || '保存失败', 'err')
      }
    },

    async test() {
      if (this.testing) return
      const form = this.form
      if (!form.baseUrl.trim() || !form.model.trim()) {
        ui.toast('请填写接口地址与模型名称', 'err')
        return
      }
      if (!form.apiKey.trim()) {
        ui.toast('请先填写 API Key', 'err')
        return
      }
      try {
        repo.saveAiConfig(form)
        CTB.app.refreshChrome()
      } catch (error) {
        ui.toast(error.message || '保存失败', 'err')
        return
      }
      this.testing = true
      this.testMsg = ''
      this.testOk = false
      this.rerender()
      try {
        const result = await ai.testConnection()
        if (!this.alive) return
        this.testing = false
        this.testOk = true
        this.testMsg = '连接成功，模型 ' + result.model + ' 已响应。'
        this.rerender()
      } catch (error) {
        if (!this.alive) return
        this.testing = false
        this.testOk = false
        this.testMsg = (error && error.message) || '连接失败'
        this.rerender()
      }
    }
  })
})(window.CTB = window.CTB || {})
