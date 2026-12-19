(function (CTB) {
  const { ui, repo } = CTB
  const e = ui.esc
  CTB.views = CTB.views || {}

  function pctOf(part, total) {
    if (!total) return 0
    return Math.round((part / total) * 100)
  }

  CTB.views.stats = ui.createView({
    template() {
      const stats = repo.getStats()
      const account = repo.getCurrentAccount()
      const space = repo.getCurrentSpace()
      const total = stats.total

      let html =
        '<div class="page-head"><button type="button" class="back-btn" data-act="back" aria-label="返回">' +
        ui.icon('back', 18) +
        '</button><div class="page-head-main"><h1 class="page-title">学习统计</h1>' +
        '<p class="page-sub">' +
        e(account.nickname) +
        ' · ' +
        e(space.name) +
        ' · 数据来自本机错题与练习记录</p></div></div>'

      if (total === 0) {
        html +=
          '<div class="card empty"><span class="empty-icon">' +
          ui.icon('chart', 28) +
          '</span><p class="empty-title">还没有错题数据</p>' +
          '<p class="empty-desc">添加错题并完成练习后，这里会生成你的掌握度与错因分析。</p>' +
          '<a class="btn btn-primary btn-sm" href="#/mistakes">去添加错题</a></div>'
        return html
      }

      const masteredPct = pctOf(stats.mastered, total)
      const reviewPct = pctOf(stats.review, total)
      const freshPct = pctOf(stats.fresh, total)
      let maxSubject = 0
      let maxError = 0
      stats.bySubject.forEach((item) => {
        if (item.count > maxSubject) maxSubject = item.count
      })
      stats.byError.forEach((item) => {
        if (item.count > maxError) maxError = item.count
      })

      const subjectRows = stats.bySubject
        .map((item) => {
          const barPct = maxSubject > 0 ? Math.max(6, Math.round((item.count / maxSubject) * 100)) : 0
          return (
            '<div class="bar-row">' +
            '<span class="bar-label"><span class="subject-badge" style="background:' +
            e(item.bg) +
            ';color:' +
            e(item.color) +
            '">' +
            e(item.short) +
            '</span><span class="bar-name">' +
            e(item.name) +
            '</span></span>' +
            '<span class="bar-track"><span class="bar-fill" style="width:' +
            barPct +
            '%;background:' +
            e(item.color) +
            '"></span></span>' +
            '<span class="bar-value">' +
            item.count +
            ' 题</span>' +
            '</div>'
          )
        })
        .join('')

      const errorRows = stats.byError
        .map((item) => {
          const barPct = maxError > 0 ? Math.max(6, Math.round((item.count / maxError) * 100)) : 0
          return (
            '<div class="bar-row">' +
            '<span class="bar-label"><span class="error-badge" style="background:' +
            e(item.bg) +
            ';color:' +
            e(item.color) +
            '">' +
            e(item.name) +
            '</span></span>' +
            '<span class="bar-track"><span class="bar-fill" style="width:' +
            barPct +
            '%;background:' +
            e(item.color) +
            '"></span></span>' +
            '<span class="bar-value">' +
            item.count +
            ' 题 · ' +
            item.pct +
            '%</span>' +
            '</div>'
          )
        })
        .join('')

      const weekCols = stats.recent7
        .map(
          (item) =>
            '<div class="week-col">' +
            '<span class="week-count">' +
            (item.count > 0 ? item.count : '') +
            '</span>' +
            '<span class="week-bar-wrap"><span class="week-bar" style="height:' +
            item.height +
            '%"></span></span>' +
            '<span class="week-label">' +
            e(item.label) +
            '</span>' +
            '</div>'
        )
        .join('')

      html +=
        '<div class="stat-grid">' +
        '<div class="stat-cell"><b class="stat-num">' +
        total +
        '</b><span class="stat-label">错题总数</span></div>' +
        '<div class="stat-cell"><b class="stat-num stat-blue">' +
        stats.mastered +
        '</b><span class="stat-label">已掌握</span></div>' +
        '<div class="stat-cell"><b class="stat-num stat-orange">' +
        stats.masteryPct +
        '%</b><span class="stat-label">掌握率</span></div>' +
        '<div class="stat-cell"><b class="stat-num stat-green">' +
        stats.accuracy +
        '%</b><span class="stat-label">复习正确率</span></div>' +
        '</div>' +

        '<section class="card block-card">' +
        '<div class="block-head"><h2 class="block-title">掌握进度</h2>' +
        '<span class="block-more">共练习 ' +
        stats.totalPractices +
        ' 次 · 本周 ' +
        stats.weekPractices +
        ' 次</span></div>' +
        '<div class="mastery-bar">' +
        '<span class="mastery-seg seg-mastered" style="width:' +
        masteredPct +
        '%"></span>' +
        '<span class="mastery-seg seg-review" style="width:' +
        reviewPct +
        '%"></span>' +
        '<span class="mastery-seg seg-fresh" style="width:' +
        freshPct +
        '%"></span>' +
        '</div>' +
        '<div class="legend-row">' +
        '<span class="legend-item"><i class="legend-dot dot-mastered"></i>已掌握 ' +
        stats.mastered +
        '</span>' +
        '<span class="legend-item"><i class="legend-dot dot-review"></i>复习中 ' +
        stats.review +
        '</span>' +
        '<span class="legend-item"><i class="legend-dot dot-fresh"></i>未复习 ' +
        stats.fresh +
        '</span>' +
        '</div>' +
        '<p class="block-tip">连续两次自评答对会记为「已掌握」；答错会回到「复习中」。</p>' +
        '</section>' +

        (stats.bySubject.length
          ? '<section class="card block-card">' +
            '<div class="block-head"><h2 class="block-title">学科分布</h2><span class="block-more">' +
            stats.bySubject.length +
            ' 个学科</span></div>' +
            subjectRows +
            '</section>'
          : '') +

        (stats.byError.length
          ? '<section class="card block-card">' +
            '<div class="block-head"><h2 class="block-title">错因分布</h2><span class="block-more">AI 诊断与手动标记</span></div>' +
            errorRows +
            '</section>'
          : '') +

        '<section class="card block-card">' +
        '<div class="block-head"><h2 class="block-title">最近 7 天练习</h2><span class="block-more">本周共 ' +
        stats.weekPractices +
        ' 次</span></div>' +
        '<div class="week-chart">' +
        weekCols +
        '</div>' +
        '</section>' +

        '<div class="result-actions">' +
        '<button type="button" class="btn btn-primary btn-block" data-act="go-practice">去随机练习巩固错题</button>' +
        '</div>'

      return html
    },

    bind(el, signal) {
      el.addEventListener(
        'click',
        (event) => {
          const target = event.target.closest('[data-act]')
          if (!target) return
          if (target.dataset.act === 'back') CTB.app.back('/me')
          else if (target.dataset.act === 'go-practice') CTB.app.navigate('/practice')
        },
        { signal }
      )
    }
  })
})(window.CTB = window.CTB || {})
