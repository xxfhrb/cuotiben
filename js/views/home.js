(function (CTB) {
  const { ui, repo, ai, constants: C } = CTB
  const e = ui.esc
  CTB.views = CTB.views || {}

  function dueCard(item) {
    return (
      '<a class="due-card card" href="#/detail/' +
      e(item.id) +
      '">' +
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
      '<span class="status status-' +
      e(item.status) +
      '">' +
      e(item.statusLabel) +
      '</span>' +
      '</div>' +
      '<p class="due-stem">' +
      e(item.excerpt) +
      '</p>' +
      '<p class="due-meta">' +
      e(item.knowledge || item.type) +
      ' · ' +
      e(item.createdText) +
      ' 收录</p>' +
      '</a>'
    )
  }

  CTB.views.home = ui.createView({
    template() {
      const now = new Date()
      const account = repo.getCurrentAccount()
      const space = repo.getCurrentSpace()
      const stats = repo.getStats()
      const aiReady = ai.isConfigured()
      const dueList = repo
        .listMistakes({})
        .filter((item) => item.status !== 'mastered')
        .sort((a, b) => (a.lastReviewedAt || a.createdAt) - (b.lastReviewedAt || b.createdAt))
        .slice(0, 3)
      const countMap = {}
      stats.bySubject.forEach((item) => {
        countMap[item.name] = item.count
      })

      const subjectTiles = C.SUBJECTS.map(
        (s) =>
          '<a class="subject-tile" href="#/mistakes" data-subject-link="' +
          e(s.name) +
          '">' +
          '<span class="subject-badge" style="background:' +
          s.bg +
          ';color:' +
          s.color +
          '">' +
          e(s.short) +
          '</span>' +
          '<span class="subject-text"><span class="subject-name">' +
          e(s.name) +
          '</span><span class="subject-count">' +
          (countMap[s.name] || 0) +
          ' 题</span></span>' +
          '</a>'
      ).join('')

      return (
        '<section class="hero">' +
        '<div class="hero-top">' +
        '<div>' +
        '<p class="hero-eyebrow">' +
        e(ui.dateTextOf(now)) +
        '</p>' +
        '<h1 class="hero-title">' +
        e(ui.greetingOf(now.getHours())) +
        '，' +
        e(account.nickname) +
        '</h1>' +
        '<p class="hero-sub">当前空间：' +
        e(space.name) +
        ' · ' +
        e(space.typeLabel) +
        '</p>' +
        '</div>' +
        '<a class="hero-link" href="#/space">管理空间' +
        ui.icon('right', 14) +
        '</a>' +
        '</div>' +
        '<div class="hero-stats">' +
        '<a class="hero-stat" href="#/stats"><b>' +
        stats.total +
        '</b><span>错题总数</span></a>' +
        '<a class="hero-stat" href="#/stats"><b>' +
        stats.mastered +
        '</b><span>已掌握</span></a>' +
        '<a class="hero-stat" href="#/stats"><b>' +
        stats.masteryPct +
        '%</b><span>掌握率</span></a>' +
        '<a class="hero-stat" href="#/stats"><b>' +
        stats.weekPractices +
        '</b><span>本周练习</span></a>' +
        '</div>' +
        '</section>' +

        '<section class="quick-grid" aria-label="快捷操作">' +
        '<a class="quick-card" href="#/capture">' +
        '<span class="quick-icon quick-icon-warm">' +
        ui.icon('camera', 22) +
        '</span>' +
        '<span class="quick-title">拍照 / 图片录题</span>' +
        '<span class="quick-desc">上传题目照片，AI 识别并预填</span>' +
        '</a>' +
        '<a class="quick-card" href="#/batch">' +
        '<span class="quick-icon quick-icon-blue">' +
        ui.icon('image', 22) +
        '</span>' +
        '<span class="quick-title">整卷框选录入</span>' +
        '<span class="quick-desc">拍整张卷子，框选批量生成错题</span>' +
        '</a>' +
        '<a class="quick-card" href="#/editor">' +
        '<span class="quick-icon quick-icon-green">' +
        ui.icon('pen', 22) +
        '</span>' +
        '<span class="quick-title">手动录入</span>' +
        '<span class="quick-desc">输入题干、错误作答与错因</span>' +
        '</a>' +
        '<a class="quick-card" href="#/paper">' +
        '<span class="quick-icon quick-icon-green">' +
        ui.icon('printer', 22) +
        '</span>' +
        '<span class="quick-title">组卷打印</span>' +
        '<span class="quick-desc">错题合并成卷，打印重新做</span>' +
        '</a>' +
        '</section>' +

        (aiReady
          ? ''
          : '<section class="ai-banner">' +
            '<div class="ai-banner-main">' +
            '<span class="ai-banner-icon">' +
            ui.icon('sparkle', 20) +
            '</span>' +
            '<div><b>AI 还没配置</b><p>配置你自己的大模型接口后，可用拍照识题、随机视角错因诊断、AI 讲解和同类变式题。</p></div>' +
            '</div>' +
            '<a class="btn btn-warm btn-sm" href="#/ai">去配置</a>' +
            '</section>') +

        '<div class="section-head"><h2 class="section-title">学科错题本</h2><span class="section-note">点击学科查看与筛选</span></div>' +
        '<section class="subject-grid">' +
        subjectTiles +
        '</section>' +

        '<div class="home-cols">' +
        '<section>' +
        '<div class="section-head"><h2 class="section-title">优先复习</h2><a class="section-more" href="#/mistakes">全部错题' +
        ui.icon('right', 13) +
        '</a></div>' +
        (dueList.length
          ? '<div class="due-list">' + dueList.map(dueCard).join('') + '</div>'
          : '<div class="card empty empty-sm">' +
            '<p class="empty-title">暂时没有待复习的错题</p>' +
            '<p class="empty-desc">' +
            (stats.total ? '当前空间的错题都已掌握，去随机练习巩固一下吧。' : '先去错题库录入第一道错题吧。') +
            '</p>' +
            '<a class="btn btn-soft btn-sm" href="#/mistakes">去错题库</a>' +
            '</div>') +
        '</section>' +
        '<section>' +
        '<div class="section-head"><h2 class="section-title">随机组题</h2></div>' +
        '<div class="card practice-cta">' +
        '<p class="practice-cta-text">按学科、错因类型和收录时间随机抽题，做完立刻看答案、解析和 AI 讲解。</p>' +
        '<a class="btn btn-primary" href="#/practice">' +
        ui.icon('play', 16) +
        '开始随机练习</a>' +
        '<a class="link-btn center" href="#/paper">或把错题组卷打印</a>' +
        '</div>' +
        '</section>' +
        '</div>'
      )
    },

    bind(el, signal) {
      el.addEventListener(
        'click',
        (event) => {
          const link = event.target.closest('[data-subject-link]')
          if (!link) return
          CTB.app.state.mistakeFilter = { subject: link.dataset.subjectLink }
        },
        { signal }
      )
    }
  })
})(window.CTB = window.CTB || {})
