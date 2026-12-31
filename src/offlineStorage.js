const DATABASE_NAME = 'maktabah-syamilah-offline'
const STORE_NAME = 'pages'

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      reject(new Error('Penyimpanan offline tidak tersedia di browser ini.'))
      return
    }

    const request = indexedDB.open(DATABASE_NAME, 1)
    request.onupgradeneeded = () => {
      const database = request.result
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, { keyPath: 'key' })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(new Error('Gagal membuka penyimpanan offline.'))
  })
}

async function runTransaction(mode, operation) {
  const database = await openDatabase()
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, mode)
    const request = operation(transaction.objectStore(STORE_NAME))
    let result

    if (request) {
      request.onsuccess = () => {
        result = request.result
      }
      request.onerror = () => reject(new Error('Gagal mengakses halaman offline.'))
    }
    transaction.oncomplete = () => {
      database.close()
      resolve(result)
    }
    transaction.onerror = () => {
      database.close()
      reject(new Error('Gagal menyimpan perubahan offline.'))
    }
    transaction.onabort = () => {
      database.close()
      reject(new Error('Penyimpanan offline dibatalkan.'))
    }
  })
}

export function saveOfflinePage(page) {
  return runTransaction('readwrite', (store) => store.put(page))
}

export async function listOfflinePages() {
  const pages = await runTransaction('readonly', (store) => store.getAll())
  return (pages || []).sort((a, b) => b.savedAt - a.savedAt)
}

export function removeOfflinePage(key) {
  return runTransaction('readwrite', (store) => store.delete(key))
}
