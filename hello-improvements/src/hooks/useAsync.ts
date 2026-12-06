import { useState, useEffect } from 'react'

export function useAsync<T>(asyncFn: () => Promise<T>, deps: any[] = []) {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  useEffect(() => {
    setLoading(true)
    asyncFn()
      .then(setData)
      .catch(setError)
      .finally(() => setLoading(false))
  }, deps)

  return { data, loading, error }
}
