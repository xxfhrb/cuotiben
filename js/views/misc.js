(function (CTB) {
  const { ui } = CTB
  CTB.views = CTB.views || {}

  CTB.views.notfound = ui.createView({
    template() {
      return (
        '<div class="card empty notfound">' +
        '<span class="empty-icon">' +
        ui.icon('search', 28) +
        '</span>' +
        '<p class="empty-title">页面不存在</p>' +
        '<p class="empty-desc">这个地址没有对应的页面，可能是链接写错了。</p>' +
        '<a class="btn btn-primary btn-sm" href="#/home">回首页</a>' +
        '</div>'
      )
    }
  })
})(window.CTB = window.CTB || {})
