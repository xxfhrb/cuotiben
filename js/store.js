(function (CTB) {
  const DB_KEY = 'cuotiben_web_v1'
  const IDB_NAME = 'cuotiben_web'
  const IDB_STORE = 'kv'

  let memory = null
  let idb = null
  let backend = 'memory'
  let pending = Promise.resolve()
  let lastError = ''

  function openIdb() {
    return new Promise((resolve) => {
      try {
        if (typeof indexedDB === 'undefined') {
          resolve(null)
          return
        }
        const req = indexedDB.open(IDB_NAME, 1)
        req.onupgradeneeded = () => {
          const db = req.result
          if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE)
        }
        req.onsuccess = () => resolve(req.result)
        req.onerror = () => resolve(null)
        req.onblocked = () => resolve(null)
      } catch (error) {
        resolve(null)
      }
    })
  }

  function idbGet(db, key) {
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readonly')
        const req = tx.objectStore(IDB_STORE).get(key)
        req.onsuccess = () => resolve(req.result === undefined ? null : req.result)
        req.onerror = () => resolve(null)
      } catch (error) {
        resolve(null)
      }
    })
  }

  function idbPut(db, key, value) {
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readwrite')
        tx.objectStore(IDB_STORE).put(value, key)
        tx.oncomplete = () => resolve(true)
        tx.onerror = () => {
          lastError = '写入浏览器数据库失败，可能是存储空间不足'
          resolve(false)
        }
        tx.onabort = () => {
          lastError = '写入浏览器数据库被中止，可能是存储空间不足'
          resolve(false)
        }
      } catch (error) {
        lastError = error.message || '写入浏览器数据库失败'
        resolve(false)
      }
    })
  }

  function readLocal() {
    try {
      const raw = window.localStorage.getItem(DB_KEY)
      return raw ? JSON.parse(raw) : null
    } catch (error) {
      return null
    }
  }

  async function init() {
    idb = await openIdb()
    if (idb) {
      backend = 'indexeddb'
      const saved = await idbGet(idb, DB_KEY)
      if (saved) {
        memory = saved
        return { backend }
      }
      const local = readLocal()
      if (local) {
        memory = local
        idbPut(idb, DB_KEY, local)
        return { backend }
      }
      memory = null
      return { backend }
    }
    backend = 'localstorage'
    memory = readLocal()
    if (!memory) backend = 'memory'
    return { backend }
  }

  function load() {
    return memory
  }

  function save(db) {
    memory = db
    lastError = ''
    if (backend === 'indexeddb' && idb) {
      pending = idbPut(idb, DB_KEY, db)
      return true
    }
    try {
      window.localStorage.setItem(DB_KEY, JSON.stringify(db))
      return true
    } catch (error) {
      lastError = '浏览器本地存储空间不足，请删除部分带图片的错题，或先导出备份'
      throw new Error(lastError)
    }
  }

  function flush() {
    return pending
  }

  function info() {
    return { backend, lastError }
  }

  CTB.store = { init, load, save, flush, info }
})(window.CTB = window.CTB || {})
