(function (CTB) {
  const ICON_PATHS = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/><path d="M9.5 20v-6h5v6"/>',
    book: '<path d="M5 5.5h10.5A2.5 2.5 0 0 1 18 8v11.5H7.5A2.5 2.5 0 0 1 5 17z"/><path d="M5 17a2.5 2.5 0 0 1 2.5-2.5H18"/><path d="M8.5 9.5h6"/>',
    pen: '<path d="M4 20l4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10z"/><path d="M13.5 7.5l3 3"/>',
    printer: '<path d="M7 8V4h10v4"/><rect x="4" y="8" width="16" height="8" rx="2"/><path d="M7 13h10v7H7z"/>',
    user: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/>',
    camera: '<path d="M4 8h3l1.5-2.5h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
    copy: '<rect x="8" y="8" width="11" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h2"/>',
    download: '<path d="M12 4v11"/><path d="M7.5 11L12 15.5 16.5 11"/><path d="M5 19.5h14"/>',
    trash: '<path d="M4.5 7h15"/><path d="M9 7V4.5h6V7"/><path d="M6.5 7l1 12.5h9l1-12.5"/><path d="M10 11v5M14 11v5"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    right: '<path d="M9 5l7 7-7 7"/>',
    image: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="M4.5 17l5-4.5 3.5 3 3-2.5 4 3.5"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    refresh: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4.5v4.5H15"/>',
    chart: '<path d="M4 20h16"/><path d="M7 20v-6M12 20V8M17 20v-9"/>',
    users: '<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19c.6-3 2.8-4.6 5.5-4.6s4.9 1.6 5.5 4.6"/><circle cx="17" cy="9.5" r="2.4"/><path d="M16 14.6c2.4.2 4 1.7 4.5 4.4"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    play: '<path d="M8 5.5v13l10.5-6.5z"/>',
    settings: '<circle cx="12" cy="12" r="3.2"/><path d="M12 3.5v2.2M12 18.3v2.2M4.9 7.6l1.9 1.1M17.2 15.3l1.9 1.1M4.9 16.4l1.9-1.1M17.2 8.7l1.9-1.1"/>',
    archive: '<rect x="4" y="4.5" width="16" height="5" rx="1.5"/><path d="M5.5 9.5V19a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V9.5"/><path d="M10 13.5h4"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5"/><circle cx="12" cy="7.8" r=".6" fill="currentColor"/>',
    print: '<path d="M7 8V4h10v4"/><rect x="4" y="8" width="16" height="8" rx="2"/><path d="M7 13h10v7H7z"/>'
  }

  function icon(name, size) {
    const path = ICON_PATHS[name] || ICON_PATHS.info
    const s = size || 18
    return (
      '<svg class="ic" viewBox="0 0 24 24" width="' +
      s +
      '" height="' +
      s +
      '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      path +
      '</svg>'
    )
  }

  const ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
  function esc(value) {
    return String(value === null || value === undefined ? '' : value).replace(/[&<>"']/g, (ch) => ESC_MAP[ch])
  }

  function range(count) {
    const list = []
    for (let i = 0; i < count; i += 1) list.push(i)
    return list
  }

  function toast(message, kind) {
    const root = document.getElementById('toasts')
    if (!root) return
    const node = document.createElement('div')
    node.className = 'toast' + (kind === 'err' ? ' toast-err' : '')
    node.textContent = message || ''
    root.appendChild(node)
    setTimeout(() => {
      node.classList.add('is-out')
      setTimeout(() => node.remove(), 260)
    }, 2400)
  }

  function confirmDialog(options) {
    const opt = options || {}
    return new Promise((resolve) => {
      const root = document.getElementById('modal-root') || document.body
      const mask = document.createElement('div')
      mask.className = 'modal-mask dialog-mask'
      const cancelHtml =
        opt.cancelText === null
          ? ''
          : '<button type="button" class="btn btn-ghost" data-role="cancel">' + esc(opt.cancelText || '取消') + '</button>'
      const okClass = opt.danger ? 'btn-danger' : 'btn-primary'
      mask.innerHTML =
        '<div class="modal confirm-modal" role="dialog" aria-modal="true" aria-label="' +
        esc(opt.title || '提示') +
        '">' +
        '<h3 class="modal-title">' +
        esc(opt.title || '提示') +
        '</h3>' +
        '<p class="modal-text">' +
        esc(opt.message || '').replace(/\n/g, '<br>') +
        '</p>' +
        '<div class="modal-foot">' +
        cancelHtml +
        '<button type="button" class="btn ' +
        okClass +
        '" data-role="ok">' +
        esc(opt.okText || '确定') +
        '</button>' +
        '</div>' +
        '</div>'
      let done = false
      const finish = (result) => {
        if (done) return
        done = true
        document.removeEventListener('keydown', onKey)
        mask.remove()
        resolve(result)
      }
      const onKey = (event) => {
        if (event.key === 'Escape') finish(false)
      }
      mask.addEventListener('click', (event) => {
        if (event.target === mask) {
          finish(false)
          return
        }
        const btn = event.target.closest('[data-role]')
        if (!btn) return
        finish(btn.dataset.role === 'ok')
      })
      document.addEventListener('keydown', onKey)
      root.appendChild(mask)
      const okBtn = mask.querySelector('[data-role="ok"]')
      if (okBtn) okBtn.focus()
    })
  }

  function alertDialog(options) {
    const opt = Object.assign({ okText: '知道了', cancelText: null }, options || {})
    return confirmDialog(opt)
  }

  async function copy(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text)
        return true
      }
    } catch (error) {
      // fallback below
    }
    try {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.setAttribute('readonly', '')
      ta.style.position = 'fixed'
      ta.style.left = '-9999px'
      ta.style.top = '0'
      document.body.appendChild(ta)
      ta.select()
      ta.setSelectionRange(0, text.length)
      const ok = document.execCommand('copy')
      ta.remove()
      return ok
    } catch (error) {
      return false
    }
  }

  function download(filename, text, mime) {
    try {
      const blob = new Blob([text], { type: (mime || 'application/json') + ';charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      a.style.display = 'none'
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1500)
      return true
    } catch (error) {
      return false
    }
  }

  function readImageFile(file, options) {
    const opt = options || {}
    return new Promise((resolve, reject) => {
      if (!file) {
        reject(new Error('未选择图片'))
        return
      }
      if (!/^image\//.test(file.type || '')) {
        reject(new Error('请选择图片文件（JPG / PNG 等）'))
        return
      }
      if (file.size > 25 * 1024 * 1024) {
        reject(new Error('图片过大（超过 25MB），请换一张'))
        return
      }
      const reader = new FileReader()
      reader.onerror = () => reject(new Error('读取图片失败，请重试'))
      reader.onload = () => {
        const img = new Image()
        img.onerror = () => reject(new Error('图片解析失败，请换一张图片'))
        img.onload = () => {
          try {
            const limit = opt.maxSide || 1280
            const rawW = img.naturalWidth || img.width
            const rawH = img.naturalHeight || img.height
            const scale = Math.min(1, limit / Math.max(rawW, rawH))
            const w = Math.max(1, Math.round(rawW * scale))
            const h = Math.max(1, Math.round(rawH * scale))
            const canvas = document.createElement('canvas')
            canvas.width = w
            canvas.height = h
            const ctx = canvas.getContext('2d')
            ctx.fillStyle = '#FFFFFF'
            ctx.fillRect(0, 0, w, h)
            ctx.drawImage(img, 0, 0, w, h)
            resolve(canvas.toDataURL('image/jpeg', opt.quality || 0.62))
          } catch (error) {
            reject(new Error('图片压缩失败，请换一张图片'))
          }
        }
        img.src = reader.result
      }
      reader.readAsDataURL(file)
    })
  }

  // 从整图中按归一化矩形裁剪出一块区域，返回压缩后的 JPEG data URL
  // box: { x, y, w, h } 均为 0~1 的相对比例（左上角为原点）
  function cropBox(dataUrl, box, options) {
    const opt = options || {}
    return new Promise((resolve, reject) => {
      if (!dataUrl) {
        reject(new Error('没有可裁剪的图片'))
        return
      }
      const b = box || {}
      if (!(b.w > 0.02) || !(b.h > 0.02)) {
        reject(new Error('框选区域太小，请重新框选'))
        return
      }
      const img = new Image()
      img.onerror = () => reject(new Error('图片解析失败，请重新上传'))
      img.onload = () => {
        try {
          const rawW = img.naturalWidth || img.width
          const rawH = img.naturalHeight || img.height
          const sx = Math.max(0, Math.round((b.x || 0) * rawW))
          const sy = Math.max(0, Math.round((b.y || 0) * rawH))
          const sw = Math.min(rawW - sx, Math.max(1, Math.round(b.w * rawW)))
          const sh = Math.min(rawH - sy, Math.max(1, Math.round(b.h * rawH)))
          const limit = opt.maxSide || 1280
          const scale = Math.min(1, limit / Math.max(sw, sh))
          const w = Math.max(1, Math.round(sw * scale))
          const h = Math.max(1, Math.round(sh * scale))
          const canvas = document.createElement('canvas')
          canvas.width = w
          canvas.height = h
          const ctx = canvas.getContext('2d')
          ctx.fillStyle = '#FFFFFF'
          ctx.fillRect(0, 0, w, h)
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h)
          resolve(canvas.toDataURL('image/jpeg', opt.quality || 0.72))
        } catch (error) {
          reject(new Error('裁剪失败，请重新框选'))
        }
      }
      img.src = dataUrl
    })
  }

  // 从题目图中裁出"原题插图"（不含手写作答）。
  // 没有有效插图框时返回空：练习时只显示干净插图，绝不展示带作答的整图。
  function cropFigure(imageDataUrl, figureBox, options) {
    if (!imageDataUrl) return Promise.resolve('')
    if (!figureBox || !(figureBox.w > 0.02) || !(figureBox.h > 0.02)) {
      return Promise.resolve('')
    }
    return cropBox(imageDataUrl, figureBox, options || { maxSide: 1280, quality: 0.72 })
  }

  function createView(def) {
    const view = Object.assign({}, def, {
      el: null,
      params: null,
      ctrl: null,
      alive: false,
      mount(el, params) {
        this.el = el
        this.params = params || {}
        this.alive = true
        if (def.setup) def.setup.call(this, this.params)
        this.paint()
      },
      paint() {
        if (!this.el) return
        if (this.ctrl) this.ctrl.abort()
        this.ctrl = new AbortController()
        this.el.innerHTML = def.template.call(this)
        if (def.bind) def.bind.call(this, this.el, this.ctrl.signal)
        if (def.afterRender) def.afterRender.call(this)
      },
      rerender() {
        if (this.alive) this.paint()
      },
      destroy() {
        if (this.ctrl) {
          this.ctrl.abort()
          this.ctrl = null
        }
        this.alive = false
        if (def.destroy) def.destroy.call(this)
      }
    })
    return view
  }

  function greetingOf(hour) {
    if (hour < 6) return '夜深了'
    if (hour < 11) return '早上好'
    if (hour < 14) return '中午好'
    if (hour < 18) return '下午好'
    return '晚上好'
  }

  function dateTextOf(date) {
    const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
    return date.getMonth() + 1 + ' 月 ' + date.getDate() + ' 日 · ' + weekdays[date.getDay()]
  }

  CTB.ui = {
    icon,
    esc,
    range,
    toast,
    confirm: confirmDialog,
    alert: alertDialog,
    copy,
    download,
    readImageFile,
    cropBox,
    cropFigure,
    createView,
    greetingOf,
    dateTextOf
  }
})(window.CTB = window.CTB || {})
