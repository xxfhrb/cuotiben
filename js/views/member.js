(function (CTB) {
  const { ui, repo, format } = CTB
  const e = ui.esc
  CTB.views = CTB.views || {}

  const PLANS = [
    {
      key: 'free',
      name: '免费体验',
      sub: '先看到效果',
      price: '0',
      unit: '',
      button: '当前方案',
      features: ['手动录入错题', '基础随机练习', '本机保存', '免费批改 1 张试卷']
    },
    {
      key: 'pro',
      name: '错题会员',
      sub: '家长最常用',
      price: '19.9',
      unit: '/月',
      button: '模拟开通',
      recommend: true,
      features: ['手机电脑云同步', '每月 60 次 AI 额度', 'AI 错因诊断与讲解', '学情报告与 PDF 重做卷']
    },
    {
      key: 'pack20',
      name: '小额额度包',
      sub: '偶尔用 AI',
      price: '9.9',
      unit: '/20 次',
      button: '模拟购买',
      features: ['20 次 AI 额度', '额度长期有效', '整卷批改按 5 次计', '不买会员也能用']
    },
    {
      key: 'pack70',
      name: '大额度包',
      sub: '学期集中用',
      price: '29.9',
      unit: '/70 次',
      button: '模拟购买',
      features: ['70 次 AI 额度', '额度长期有效', '适合期中期末', '比小额包更划算']
    }
  ]

  function planCard(plan, currentPlan) {
    const active = plan.key === currentPlan
    return (
      '<article class="card member-plan' +
      (active ? ' is-active' : '') +
      (plan.recommend ? ' is-recommend' : '') +
      '">' +
      '<div class="member-plan-head"><b>' +
      e(plan.name) +
      '</b>' +
      (plan.recommend ? '<span class="tag tag-warm">推荐</span>' : '') +
      '</div>' +
      '<p class="member-plan-sub">' +
      e(plan.sub) +
      '</p>' +
      '<div class="member-price">¥' +
      e(plan.price) +
      (plan.unit ? '<small>' + e(plan.unit) + '</small>' : '') +
      '</div>' +
      '<ul class="member-features">' +
      plan.features
        .map(
          (f) =>
            '<li>' +
            ui.icon('check', 13) +
            '<span>' +
            e(f) +
            '</span></li>'
        )
        .join('') +
      '</ul>' +
      '<button type="button" class="btn ' +
      (plan.recommend ? 'btn-primary' : 'btn-ghost') +
      ' btn-block" data-act="demo-plan" data-plan="' +
      e(plan.key) +
      '"' +
      (plan.key === 'free' ? ' disabled' : '') +
      '>' +
      e(plan.button) +
      '</button>' +
      '</article>'
    )
  }

  function ledgerHtml(ledger) {
    if (!ledger.length) return '<p class="empty-desc">暂无额度流水。</p>'
    return ledger
      .map(
        (row) =>
          '<div class="member-ledger-row">' +
          '<div><b>' +
          e(row.reason) +
          '</b><small>' +
          e(format.formatDateTime(row.createdAt)) +
          '</small></div>' +
          '<span class="' +
          (row.delta > 0 ? 'is-plus' : 'is-minus') +
          '">' +
          (row.delta > 0 ? '+' : '') +
          row.delta +
          '</span>' +
          '</div>'
      )
      .join('')
  }

  CTB.views.member = ui.createView({
    setup() {
      this.state = {}
    },

    template() {
      const m = repo.getMembership()
      const notice =
        '<div class="notice notice-warn">' +
        ui.icon('info', 16) +
        '<span>演示模式：尚未接入支付，点击「模拟」只会增加本机演示额度，不会真实扣款。</span>' +
        '</div>'

      return (
        '<div class="page-head"><button type="button" class="back-btn" data-act="back" aria-label="返回">' +
        ui.icon('back', 18) +
        '</button><div class="page-head-main"><h1 class="page-title">会员中心</h1>' +
        '<p class="page-sub">额度、套餐与付费功能预览</p></div></div>' +
        notice +
        '<section class="card member-status">' +
        '<div class="member-status-main">' +
        '<div><span class="member-status-label">当前方案</span><b>' +
        e(m.planName) +
        '</b></div>' +
        '<div><span class="member-status-label">可用 AI 额度</span><b class="member-credits">' +
        m.credits +
        ' 点</b></div>' +
        '<div><span class="member-status-label">有效期</span><b>' +
        e(m.expiresText) +
        '</b></div>' +
        '</div>' +
        '<p class="member-status-note">整卷批改计 5 点，单题识别 / 诊断 / 讲解 / 同类题各计 1 点。</p>' +
        '</section>' +
        '<h2 class="group-title">选择套餐</h2>' +
        '<div class="member-plans">' +
        PLANS.map((plan) => planCard(plan, m.plan)).join('') +
        '</div>' +
        '<h2 class="group-title">额度流水</h2>' +
        '<div class="card member-ledger">' +
        ledgerHtml(m.ledger) +
        '</div>' +
        '<h2 class="group-title">常见问题</h2>' +
        '<div class="card member-faq">' +
        '<div><b>为什么要云同步？</b><p>现在错题只保存在本机浏览器，换设备需要备份导入导出。正式会员会提供云同步。</p></div>' +
        '<div><b>为什么要额度？</b><p>AI 识别、批改和诊断都有模型调用成本，额度可以按使用量控制成本。</p></div>' +
        '<div><b>现在能真实付款吗？</b><p>不能。当前只是产品原型，正式支付需要接入云服务和微信支付商户号。</p></div>' +
        '</div>'
      )
    },

    bind(el, signal) {
      el.addEventListener(
        'click',
        (event) => {
          const target = event.target.closest('[data-act]')
          if (!target) return
          if (target.dataset.act === 'back') {
            CTB.app.back('/me')
          } else if (target.dataset.act === 'demo-plan') {
            const key = target.dataset.plan
            if (!key || key === 'free') return
            try {
              repo.grantDemoPlan(key)
              ui.toast('已增加演示额度')
              this.rerender()
            } catch (error) {
              ui.toast(error.message || '操作失败', 'err')
            }
          }
        },
        { signal }
      )
    }
  })
})(window.CTB = window.CTB || {})
