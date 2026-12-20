(function (CTB) {
  const { ui, repo, ai, store } = CTB
  const e = ui.esc
  CTB.views = CTB.views || {}

  function menuLink(href, iconName, title, sub, right) {
    return (
      '<a class="menu-row" href="' +
      href +
      '">' +
      '<span class="menu-icon">' +
      ui.icon(iconName, 19) +
      '</span>' +
      '<span class="menu-main"><b>' +
      e(title) +
      '</b>' +
      (sub ? '<small>' + e(sub) + '</small>' : '') +
      '</span>' +
      '<span class="menu-right">' +
      (right || ui.icon('right', 16)) +
      '</span>' +
      '</a>'
    )
  }

  function menuButton(act, iconName, title, sub, options) {
    const opt = options || {}
    return (
      '<button type="button" class="menu-row' +
      (opt.danger ? ' menu-row-danger' : '') +
      '" data-act="' +
      act +
      '">' +
      '<span class="menu-icon' +
      (opt.danger ? ' menu-icon-danger' : '') +
      '">' +
      ui.icon(iconName, 19) +
      '</span>' +
      '<span class="menu-main"><b>' +
      e(title) +
      '</b>' +
      (sub ? '<small>' + e(sub) + '</small>' : '') +
      '</span>' +
      '<span class="menu-right">' +
      (opt.right || ui.icon('right', 16)) +
      '</span>' +
      '</button>'
    )
  }

  function backendLabel(backend) {
    if (backend === 'indexeddb') return 'IndexedDB'
    if (backend === 'localstorage') return 'localStorage'
    return '内存（刷新后会丢失）'
  }

  CTB.views.me = ui.createView({
    setup() {
      this.state = { modal: null, nickInput: '', newAccountInput: '', importText: '' }
    },

    template() {
      const s = this.state
      const account = repo.getCurrentAccount()
      const space = repo.getCurrentSpace()
      const stats = repo.getStats()
      const accounts = repo.listAccounts()
      const aiReady = ai.isConfigured()
      const aiCfg = repo.getAiConfig()
      const member = repo.getMembership()
      const backend = store.info().backend

      let html =
        '<div class="page-head"><div>' +
        '<h1 class="page-title">我的</h1>' +
        '<p class="page-sub">账号、协作空间、AI 模型与数据管理</p>' +
        '</div></div>' +

        '<section class="card profile-card">' +
        '<div class="profile-top">' +
        '<span class="profile-avatar">' +
        e(account.initial) +
        '</span>' +
        '<div class="profile-main">' +
        '<h2 class="profile-name">' +
        e(account.nickname) +
        '<button type="button" class="link-btn" data-act="open-nick">改昵称</button></h2>' +
        '<p class="profile-meta">创建于 ' +
        e(account.createdText) +
        ' · 当前空间：' +
        e(space.name) +
        '（' +
        e(space.typeLabel) +
        '）</p>' +
        '</div>' +
        '</div>' +
        '<div class="profile-stats">' +
        '<a href="#/stats"><b>' +
        stats.total +
        '</b><span>错题</span></a>' +
        '<a href="#/stats"><b>' +
        stats.masteryPct +
        '%</b><span>掌握率</span></a>' +
        '<a href="#/stats"><b>' +
        stats.weekPractices +
        '</b><span>本周练习</span></a>' +
        '</div>' +
        '</section>' +

        '<h2 class="group-title">账号与协作</h2>' +
        '<div class="menu-group card">' +
        menuButton('open-account', 'user', '切换 / 新建账号', '当前「' + account.nickname + '」，本机已有 ' + accounts.length + ' 个账号') +
        menuLink('#/space', 'users', '协作空间', '当前：' + space.name) +
        menuLink('#/stats', 'chart', '学习统计', '掌握进度、学科与错因分布') +
        '</div>' +

        '<h2 class="group-title">学习工具</h2>' +
        '<div class="menu-group card">' +
        menuLink('#/paper', 'printer', '组卷打印', '错题合并成卷，打印重新做') +
        menuLink(
          '#/member',
          'sparkle',
          '会员中心',
          '套餐、AI 额度与付费功能预览',
          '<span class="status status-new">' + member.credits + ' 点额度</span>'
        ) +
        '</div>' +

        '<h2 class="group-title">AI 与数据</h2>' +
        '<div class="menu-group card">' +
        menuLink(
          '#/ai',
          'sparkle',
          'AI 模型设置',
          aiReady ? '已配置 · ' + aiCfg.model : '未配置 · 拍照识题、诊断与讲解需要它',
          '<span class="status ' +
            (aiReady ? 'status-mastered' : 'status-new') +
            '">' +
            (aiReady ? '已配置' : '未配置') +
            '</span>'
        ) +
        menuButton('open-backup', 'archive', '数据备份与迁移', '导出备份文件 / 备份码，或从备份恢复') +
        menuButton('open-cloud', 'info', '存储与同步说明', '本机模式能做什么、不能做什么') +
        '</div>' +

        '<h2 class="group-title">题库维护</h2>' +
        '<div class="menu-group card">' +
        menuButton('restore-seed', 'plus', '添加示例错题', '加入 6 道各科示例错题，不会删除已有错题') +
        menuButton('clear-mistakes', 'trash', '清空当前空间错题', '删除「' + space.name + '」的全部错题与练习记录', {
          danger: true
        }) +
        '</div>' +

        '<p class="me-footer">知错本 Web v1.0.0 · 把错题真正做会<br>本机模式：数据保存在当前浏览器（' +
        e(backendLabel(backend)) +
        '），不上传服务器</p>'

      if (s.modal === 'nick') {
        html +=
          '<div class="modal-mask"><div class="modal" role="dialog" aria-modal="true" aria-label="修改昵称">' +
          '<div class="modal-head"><h3 class="modal-title">修改昵称</h3>' +
          '<button type="button" class="icon-btn" data-act="close-modal" aria-label="关闭">' +
          ui.icon('close', 18) +
          '</button></div>' +
          '<label class="field"><span class="field-label">昵称（不超过 12 个字）</span>' +
          '<input id="nickInput" class="input" value="' +
          e(s.nickInput) +
          '" maxlength="12" autocomplete="off" placeholder="输入新昵称"></label>' +
          '<div class="modal-foot"><button type="button" class="btn btn-ghost" data-act="close-modal">取消</button>' +
          '<button type="button" class="btn btn-primary" data-act="save-nick">保存</button></div>' +
          '</div></div>'
      }

      if (s.modal === 'account') {
        const rows = accounts
          .map(
            (acc) =>
              '<div class="account-row' +
              (acc.active ? ' is-active' : '') +
              '">' +
              '<span class="account-avatar">' +
              e(acc.initial) +
              '</span>' +
              '<span class="account-main"><b>' +
              e(acc.nickname) +
              '</b><small>创建于 ' +
              e(acc.createdText) +
              (acc.active ? ' · 当前使用' : '') +
              '</small></span>' +
              (acc.active
                ? '<span class="status status-mastered">当前</span>'
                : '<button type="button" class="btn btn-soft btn-sm" data-act="switch-account" data-id="' +
                  e(acc.id) +
                  '">切换</button>') +
              '</div>'
          )
          .join('')
        html +=
          '<div class="modal-mask"><div class="modal" role="dialog" aria-modal="true" aria-label="切换或新建账号">' +
          '<div class="modal-head"><h3 class="modal-title">切换 / 新建账号</h3>' +
          '<button type="button" class="icon-btn" data-act="close-modal" aria-label="关闭">' +
          ui.icon('close', 18) +
          '</button></div>' +
          '<p class="modal-desc">每个账号有独立的错题本、协作空间、AI 设置和练习记录；数据都保存在这台设备的浏览器中，彼此独立。</p>' +
          '<div class="account-list">' +
          rows +
          '</div>' +
          '<div class="divider"></div>' +
          '<div class="field"><span class="field-label">新建账号</span>' +
          '<div class="inline-form">' +
          '<input id="newAccountInput" class="input" placeholder="昵称，如：小明（≤12 字）" maxlength="12" value="' +
          e(s.newAccountInput) +
          '" autocomplete="off">' +
          '<button type="button" class="btn btn-primary" data-act="create-account">创建并切换</button>' +
          '</div></div>' +
          '<div class="modal-foot"><button type="button" class="btn btn-ghost" data-act="close-modal">关闭</button></div>' +
          '</div></div>'
      }

      if (s.modal === 'backup') {
        html +=
          '<div class="modal-mask"><div class="modal modal-wide" role="dialog" aria-modal="true" aria-label="数据备份与迁移">' +
          '<div class="modal-head"><h3 class="modal-title">数据备份与迁移</h3>' +
          '<button type="button" class="icon-btn" data-act="close-modal" aria-label="关闭">' +
          ui.icon('close', 18) +
          '</button></div>' +
          '<p class="modal-desc">备份包含全部账号、错题（含图片）、练习记录与 AI 设置。备份码中含你的 AI 密钥，请妥善保管，不要发给陌生人。</p>' +
          '<div class="field"><span class="field-label">导出备份</span>' +
          '<textarea id="backupText" class="textarea backup-text" rows="4" readonly>' +
          e(repo.exportAll()) +
          '</textarea>' +
          '<div class="action-row">' +
          '<button type="button" class="btn btn-soft btn-sm" data-act="copy-backup">' +
          ui.icon('copy', 15) +
          '复制备份码</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-act="download-backup">' +
          ui.icon('download', 15) +
          '下载备份文件</button>' +
          '</div></div>' +
          '<div class="divider"></div>' +
          '<div class="field"><span class="field-label">从备份恢复（会覆盖本机全部数据）</span>' +
          '<textarea id="importText" class="textarea backup-text" rows="4" placeholder="粘贴备份码，或点下方「选择备份文件」载入 .json">' +
          e(s.importText) +
          '</textarea>' +
          '<input id="importFileInput" type="file" accept=".json,application/json" class="visually-hidden">' +
          '<div class="action-row">' +
          '<button type="button" class="btn btn-ghost btn-sm" data-act="pick-import-file">选择备份文件</button>' +
          '<button type="button" class="btn btn-danger btn-sm" data-act="do-import">导入并覆盖本机数据</button>' +
          '</div></div>' +
          '<div class="modal-foot"><button type="button" class="btn btn-ghost" data-act="close-modal">关闭</button></div>' +
          '</div></div>'
      }

      if (s.modal === 'cloud') {
        html +=
          '<div class="modal-mask"><div class="modal modal-wide" role="dialog" aria-modal="true" aria-label="存储与同步说明">' +
          '<div class="modal-head"><h3 class="modal-title">存储与同步说明</h3>' +
          '<button type="button" class="icon-btn" data-act="close-modal" aria-label="关闭">' +
          ui.icon('close', 18) +
          '</button></div>' +
          '<div class="cloud-text">' +
          '<p><b>当前为「本机模式」</b>：所有账号、错题、图片、练习记录和 AI 密钥都只保存在这台设备的当前浏览器中（' +
          e(backendLabel(backend)) +
          '），不会上传到服务器。</p>' +
          '<p><b>同一浏览器：</b>可在「切换 / 新建账号」里创建多个账号并随时切换；在「协作空间」新建空间会生成 6 位协作码，同一浏览器里的其他账号输入协作码即可加入，共同维护同一空间的错题。</p>' +
          '<p><b>不同设备或不同浏览器：</b>数据互不相通。可以在「数据备份与迁移」导出备份文件，在另一台设备上导入；组卷页支持直接打印 / 存为 PDF / 复制文本卷。</p>' +
          '<p><b>实时跨设备同步、异地多人协同、账号登录</b>需要接入云服务后端。当前版本没有接入云服务，因此不提供这些能力，也不会伪装实现。</p>' +
          (backend === 'memory'
            ? '<p class="cloud-warn">注意：当前浏览器无法使用本地存储（可能处于隐私模式或禁用了存储），刷新页面后数据会丢失。</p>'
            : '') +
          '</div>' +
          '<div class="modal-foot"><button type="button" class="btn btn-primary" data-act="close-modal">我知道了</button></div>' +
          '</div></div>'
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
          if (act === 'open-nick') {
            s.modal = 'nick'
            s.nickInput = repo.getCurrentAccount().nickname
            this.rerender()
          } else if (act === 'open-account') {
            s.modal = 'account'
            s.newAccountInput = ''
            this.rerender()
          } else if (act === 'open-backup') {
            s.modal = 'backup'
            s.importText = ''
            this.rerender()
          } else if (act === 'open-cloud') {
            s.modal = 'cloud'
            this.rerender()
          } else if (act === 'close-modal') {
            s.modal = null
            this.rerender()
          } else if (act === 'save-nick') {
            this.saveNick()
          } else if (act === 'switch-account') {
            this.switchAccount(target.dataset.id)
          } else if (act === 'create-account') {
            this.createAccount()
          } else if (act === 'copy-backup') {
            this.copyBackup()
          } else if (act === 'download-backup') {
            this.downloadBackup()
          } else if (act === 'pick-import-file') {
            const input = el.querySelector('#importFileInput')
            if (input) input.click()
          } else if (act === 'do-import') {
            this.doImport()
          } else if (act === 'restore-seed') {
            this.restoreSeed()
          } else if (act === 'clear-mistakes') {
            this.clearMistakes()
          }
        },
        { signal }
      )

      el.addEventListener(
        'input',
        (event) => {
          const id = event.target.id
          if (id === 'nickInput') this.state.nickInput = event.target.value
          else if (id === 'newAccountInput') this.state.newAccountInput = event.target.value
          else if (id === 'importText') this.state.importText = event.target.value
        },
        { signal }
      )

      el.addEventListener(
        'change',
        (event) => {
          if (event.target.id === 'importFileInput') this.onImportFile(event)
        },
        { signal }
      )

      el.addEventListener(
        'keydown',
        (event) => {
          if (event.key === 'Escape' && this.state.modal) {
            this.state.modal = null
            this.rerender()
          } else if (event.key === 'Enter') {
            if (event.target.id === 'nickInput') {
              event.preventDefault()
              this.saveNick()
            } else if (event.target.id === 'newAccountInput') {
              event.preventDefault()
              this.createAccount()
            }
          }
        },
        { signal }
      )
    },

    saveNick() {
      const name = this.state.nickInput.trim()
      if (!name) {
        ui.toast('昵称不能为空', 'err')
        return
      }
      try {
        repo.renameAccount(name)
        this.state.modal = null
        this.rerender()
        ui.toast('昵称已更新')
      } catch (error) {
        ui.toast(error.message || '修改失败', 'err')
      }
    },

    switchAccount(id) {
      try {
        repo.switchAccount(id)
        const account = repo.getCurrentAccount()
        this.state.modal = null
        CTB.app.refreshChrome()
        this.rerender()
        ui.toast('已切换到「' + account.nickname + '」')
      } catch (error) {
        ui.toast(error.message || '切换失败', 'err')
      }
    },

    createAccount() {
      const name = this.state.newAccountInput.trim()
      if (!name) {
        ui.toast('请输入新账号昵称', 'err')
        const input = this.el.querySelector('#newAccountInput')
        if (input) input.focus()
        return
      }
      try {
        const created = repo.createAccount(name)
        this.state.modal = null
        this.state.newAccountInput = ''
        CTB.app.refreshChrome()
        this.rerender()
        ui.toast('已创建并切换到「' + created.nickname + '」')
      } catch (error) {
        ui.toast(error.message || '创建失败', 'err')
      }
    },

    copyBackup() {
      const area = this.el.querySelector('#backupText')
      const text = area ? area.value : repo.exportAll()
      ui.copy(text).then((ok) => {
        ui.toast(ok ? '备份码已复制' : '复制失败，请改用「下载备份文件」', ok ? undefined : 'err')
      })
    },

    downloadBackup() {
      const d = new Date()
      const stamp =
        d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0')
      const ok = ui.download('知错本备份-' + stamp + '.json', repo.exportAll(), 'application/json')
      ui.toast(ok ? '备份文件已下载' : '下载失败，请改用「复制备份码」', ok ? undefined : 'err')
    },

    async onImportFile(event) {
      const file = event.target.files && event.target.files[0]
      event.target.value = ''
      if (!file) return
      if (file.size > 30 * 1024 * 1024) {
        ui.toast('备份文件过大（超过 30MB）', 'err')
        return
      }
      try {
        const text = await new Promise((resolve, reject) => {
          const reader = new FileReader()
          reader.onerror = () => reject(new Error('读取备份文件失败'))
          reader.onload = () => resolve(String(reader.result || ''))
          reader.readAsText(file)
        })
        if (!String(text).trim()) {
          ui.toast('备份文件是空的', 'err')
          return
        }
        this.state.importText = text
        const area = this.el.querySelector('#importText')
        if (area) area.value = text
        ui.toast('已载入备份文件，点击「导入并覆盖本机数据」完成恢复')
      } catch (error) {
        ui.toast(error.message || '读取备份文件失败', 'err')
      }
    },

    async doImport() {
      const area = this.el.querySelector('#importText')
      const text = (area ? area.value : this.state.importText || '').trim()
      if (!text) {
        ui.toast('请先粘贴备份码或选择备份文件', 'err')
        return
      }
      const ok = await ui.confirm({
        title: '导入并覆盖本机数据？',
        message: '导入会覆盖这台浏览器中当前所有账号、错题、练习记录和 AI 配置，且无法撤销。建议先导出当前备份。',
        okText: '覆盖导入',
        cancelText: '取消',
        danger: true
      })
      if (!ok || !this.alive) return
      try {
        repo.importAll(text)
        this.state.modal = null
        this.state.importText = ''
        CTB.app.refreshChrome()
        this.rerender()
        ui.toast('已导入并恢复备份')
      } catch (error) {
        ui.alert({ title: '导入失败', message: error.message || '备份内容无效' })
      }
    },

    restoreSeed() {
      try {
        const count = repo.restoreSeed()
        this.rerender()
        ui.toast(count > 0 ? '已添加 ' + count + ' 道示例错题' : '示例错题都已在错题本中')
      } catch (error) {
        ui.toast(error.message || '操作失败', 'err')
      }
    },

    async clearMistakes() {
      const space = repo.getCurrentSpace()
      const stats = repo.getStats()
      const ok = await ui.confirm({
        title: '清空当前空间的错题？',
        message:
          '将删除「' +
          space.name +
          '」下的全部 ' +
          stats.total +
          ' 道错题以及该空间的练习记录，且无法恢复。建议先在「数据备份与迁移」里导出备份。',
        okText: '清空',
        cancelText: '取消',
        danger: true
      })
      if (!ok || !this.alive) return
      try {
        repo.clearCurrentSpaceMistakes()
        this.rerender()
        ui.toast('已清空当前空间的错题')
      } catch (error) {
        ui.toast(error.message || '清空失败', 'err')
      }
    }
  })
})(window.CTB = window.CTB || {})
