import { useState } from 'react'

export function useForm<T extends Record<string, any>>(initial: T) {
  const [values, setValues] = useState<T>(initial)
  const [errors, setErrors] = useState<Partial<Record<keyof T, string>>>({})

  const setValue = (key: keyof T, value: any) => {
    setValues(prev => ({ ...prev, [key]: value }))
  }

  const reset = () => {
    setValues(initial)
    setErrors({})
  }

  return { values, errors, setValue, setErrors, reset }
}
