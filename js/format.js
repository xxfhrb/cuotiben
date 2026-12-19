(function (CTB) {
  function pad(value) {
    return value < 10 ? '0' + value : '' + value
  }

  function formatDay(ts) {
    const d = new Date(ts)
    return pad(d.getMonth() + 1) + '-' + pad(d.getDate())
  }

  function formatDateTime(ts) {
    const d = new Date(ts)
    return (
      d.getFullYear() +
      '-' +
      pad(d.getMonth() + 1) +
      '-' +
      pad(d.getDate()) +
      ' ' +
      pad(d.getHours()) +
      ':' +
      pad(d.getMinutes())
    )
  }

  function formatDate(ts) {
    const d = new Date(ts)
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
  }

  function timeAgo(ts, now) {
    const base = now || Date.now()
    const diff = Math.max(0, base - ts)
    const minute = 60 * 1000
    const hour = 60 * minute
    const day = 24 * hour
    if (diff < minute) return '刚刚'
    if (diff < hour) return Math.floor(diff / minute) + ' 分钟前'
    if (diff < day) return Math.floor(diff / hour) + ' 小时前'
    if (diff < 30 * day) return Math.floor(diff / day) + ' 天前'
    return formatDate(ts)
  }

  let counter = 0
  function uid(prefix) {
    counter += 1
    const rand = Math.random().toString(36).slice(2, 7)
    return (prefix || 'id') + '_' + Date.now().toString(36) + counter.toString(36) + rand
  }

  function shuffle(list) {
    const arr = list.slice()
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1))
      const tmp = arr[i]
      arr[i] = arr[j]
      arr[j] = tmp
    }
    return arr
  }

  function rangeSince(key) {
    if (key === '7') return Date.now() - 7 * 24 * 3600 * 1000
    if (key === '30') return Date.now() - 30 * 24 * 3600 * 1000
    if (key === '90') return Date.now() - 90 * 24 * 3600 * 1000
    return 0
  }

  function excerpt(text, max) {
    const clean = (text || '').replace(/\s+/g, ' ').trim()
    const limit = max || 60
    return clean.length > limit ? clean.slice(0, limit) + '…' : clean
  }

  CTB.format = {
    pad,
    formatDay,
    formatDate,
    formatDateTime,
    timeAgo,
    uid,
    shuffle,
    rangeSince,
    excerpt
  }
})(window.CTB = window.CTB || {})
