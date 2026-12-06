const PREFIX = 'hello_'

export const storage = {
  set: (key: string, value: unknown) => {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value))
    } catch (e) {
      console.error('Storage error:', e)
    }
  },
  
  get: <T>(key: string): T | null => {
    try {
      const item = localStorage.getItem(PREFIX + key)
      return item ? JSON.parse(item) : null
    } catch (e) {
      return null
    }
  },
  
  remove: (key: string) => {
    localStorage.removeItem(PREFIX + key)
  },
  
  clear: () => {
    Object.keys(localStorage)
      .filter(key => key.startsWith(PREFIX))
      .forEach(key => localStorage.removeItem(key))
  },
}
