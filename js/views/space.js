(function (CTB) {
  const { ui, repo } = CTB
  const e = ui.esc
  CTB.views = CTB.views || {}

  CTB.views.space = ui.createView({
    setup() {
      this.state = { createName: '', joinCode: '', created: null }
    },

    template() {
      const s = this.state
      const space = repo.getCurrentSpace()
      const spaces = repo.listSpaces()
      const members = repo.getSpaceMembers(space.id)
      const isShared = space.type === 'shared'

      const membersHtml = members
        .map(
          (member) =>
            '<div class="member">' +
            '<span class="member-avatar">' +
            e(member.initial) +
            '</span>' +
            '<span class="member-name">' +
            e(member.nickname) +
            (member.isOwner ? '<small>创建者</small>' : '') +
            '</span>' +
            '</div>'
        )
        .join('')

      const spacesHtml = spaces
        .map(
          (item) =>
            '<div class="space-row' +
            (item.active ? ' is-active' : '') +
            '">' +
            '<div class="space-row-main"><b>' +
            e(item.name) +
            '</b><small>' +
            e(item.typeLabel) +
            ' · ' +
            item.memberCount +
            ' 位成员' +
            (item.code ? ' · 协作码 ' + e(item.code) : '') +
            '</small></div>' +
            (item.active
              ? '<span class="status status-mastered">当前</span>'
              : '<button type="button" class="btn btn-soft btn-sm" data-act="switch-space" data-id="' +
                e(item.id) +
                '">切换</button>') +
            '</div>'
        )
        .join('')

      return (
        '<div class="page-head"><div>' +
        '<h1 class="page-title">协作空间</h1>' +
        '<p class="page-sub">把错题按小组、班级或家庭分开管理，一个空间里的错题由成员共同维护。</p>' +
        '</div></div>' +

        (s.created
          ? '<section class="card created-card">' +
            '<div class="created-head"><b>协作空间已创建</b>' +
            '<button type="button" class="icon-btn" data-act="dismiss-created" aria-label="关闭">' +
            ui.icon('close', 16) +
            '</button></div>' +
            '<p class="created-name">' +
            e(s.created.name) +
            '</p>' +
            '<p class="created-label">协作码</p>' +
            '<div class="code-box">' +
            '<span class="code-value">' +
            e(s.created.code) +
            '</span>' +
            '<button type="button" class="btn btn-soft btn-sm" data-act="copy-created">' +
            ui.icon('copy', 15) +
            '复制协作码</button>' +
            '</div>' +
            '<p class="created-tip">在同一浏览器切换到其他账号，到「协作空间 → 加入协作空间」输入协作码即可加入。</p>' +
            '</section>'
          : '') +

        '<section class="card space-current">' +
        '<div class="space-top">' +
        '<span class="space-type">' +
        e(space.typeLabel) +
        '</span>' +
        '<span class="space-members-count">' +
        space.memberCount +
        ' 位成员</span>' +
        '</div>' +
        '<h2 class="space-name">' +
        e(space.name) +
        '</h2>' +
        (isShared
          ? '<div class="code-box current-code">' +
            '<div class="code-main"><span class="code-label">协作码</span><span class="code-value">' +
            e(space.code) +
            '</span></div>' +
            '<button type="button" class="btn btn-soft btn-sm" data-act="copy-code">' +
            ui.icon('copy', 15) +
            '复制</button>' +
            '</div>'
          : '') +
        '<div class="member-row">' +
        membersHtml +
        '</div>' +
        '</section>' +

        '<div class="notice">' +
        '<span>当前为本机模式：协作成员是同一浏览器里的不同账号（在「我的 → 切换 / 新建账号」创建）。其他账号输入协作码后，就能一起维护这个空间的错题。不同设备或不同浏览器之间不会实时同步，需要用「数据备份与迁移」导出文件来复制数据。</span>' +
        '</div>' +

        '<div class="section-head"><h2 class="section-title">我的空间</h2><span class="section-note">' +
        spaces.length +
        ' 个</span></div>' +
        '<div class="card space-list">' +
        spacesHtml +
        '</div>' +

        '<div class="space-forms">' +
        '<div class="card form-card space-form">' +
        '<h3 class="form-title">新建协作空间</h3>' +
        '<p class="form-desc">适合小组共同整理错题、家长和孩子一起维护。</p>' +
        '<input id="spaceCreateName" class="input" placeholder="如：初二（3）班数学错题组" maxlength="16" value="' +
        e(s.createName) +
        '" autocomplete="off">' +
        '<button type="button" class="btn btn-primary btn-sm" data-act="create-space">创建协作空间</button>' +
        '</div>' +
        '<div class="card form-card space-form">' +
        '<h3 class="form-title">加入协作空间</h3>' +
        '<p class="form-desc">输入 6 位协作码加入已有空间。</p>' +
        '<input id="spaceJoinCode" class="input code-input" placeholder="6 位协作码" maxlength="6" value="' +
        e(s.joinCode) +
        '" autocomplete="off" autocapitalize="characters">' +
        '<button type="button" class="btn btn-soft btn-sm" data-act="join-space">加入协作空间</button>' +
        '</div>' +
        '</div>' +

        (isShared
          ? '<button type="button" class="btn btn-danger btn-block leave-btn" data-act="leave-space">退出当前协作空间</button>'
          : '')
      )
    },

    bind(el, signal) {
      el.addEventListener(
        'click',
        (event) => {
          const target = event.target.closest('[data-act]')
          if (!target) return
          const act = target.dataset.act
          const s = this.state
          if (act === 'copy-code') {
            const space = repo.getCurrentSpace()
            ui.copy(space.code).then((ok) => ui.toast(ok ? '协作码已复制' : '复制失败', ok ? undefined : 'err'))
          } else if (act === 'copy-created') {
            const created = s.created
            if (!created) return
            ui.copy(created.code).then((ok) => ui.toast(ok ? '协作码已复制' : '复制失败', ok ? undefined : 'err'))
          } else if (act === 'dismiss-created') {
            s.created = null
            this.rerender()
          } else if (act === 'switch-space') {
            this.switchTo(target.dataset.id)
          } else if (act === 'create-space') {
            this.createSpace()
          } else if (act === 'join-space') {
            this.joinSpace()
          } else if (act === 'leave-space') {
            this.leaveSpace()
          }
        },
        { signal }
      )

      el.addEventListener(
        'input',
        (event) => {
          if (event.target.id === 'spaceCreateName') {
            this.state.createName = event.target.value
          } else if (event.target.id === 'spaceJoinCode') {
            event.target.value = event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '')
            this.state.joinCode = event.target.value
          }
        },
        { signal }
      )

      el.addEventListener(
        'keydown',
        (event) => {
          if (event.key !== 'Enter') return
          if (event.target.id === 'spaceCreateName') {
            event.preventDefault()
            this.createSpace()
          } else if (event.target.id === 'spaceJoinCode') {
            event.preventDefault()
            this.joinSpace()
          }
        },
        { signal }
      )
    },

    switchTo(id) {
      try {
        repo.switchSpace(id)
        this.state.created = null
        const space = repo.getCurrentSpace()
        this.rerender()
        ui.toast('已切换到「' + space.name + '」')
      } catch (error) {
        ui.toast(error.message || '切换失败', 'err')
      }
    },

    createSpace() {
      try {
        const created = repo.createSpace(this.state.createName)
        this.state.created = created
        this.state.createName = ''
        this.rerender()
        ui.toast('协作空间已创建')
      } catch (error) {
        ui.toast(error.message || '创建失败', 'err')
      }
    },

    joinSpace() {
      try {
        const joined = repo.joinSpace(this.state.joinCode)
        this.state.joinCode = ''
        this.state.created = null
        this.rerender()
        ui.toast('已加入「' + joined.name + '」')
      } catch (error) {
        ui.toast(error.message || '加入失败', 'err')
      }
    },

    async leaveSpace() {
      const space = repo.getCurrentSpace()
      const ok = await ui.confirm({
        title: '退出协作空间？',
        message: '退出后将看不到「' + space.name + '」里的错题，其他成员不受影响。',
        okText: '退出',
        cancelText: '取消',
        danger: true
      })
      if (!ok || !this.alive) return
      try {
        repo.leaveSpace(space.id)
        this.state.created = null
        this.rerender()
        ui.toast('已退出协作空间')
      } catch (error) {
        ui.toast(error.message || '退出失败', 'err')
      }
    }
  })
})(window.CTB = window.CTB || {})
