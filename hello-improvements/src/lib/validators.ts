export const validators = {
  email: (value: string) => {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return regex.test(value) || 'Email inválido'
  },
  phone: (value: string) => {
    const cleaned = value.replace(/\D/g, '')
    return (cleaned.length >= 10 && cleaned.length <= 11) || 'Telefone inválido'
  },
  required: (value: unknown) => {
    return !!value || 'Campo obrigatório'
  },
  minLength: (min: number) => (value: string) => {
    return value.length >= min || `Mínimo ${min} caracteres`
  },
  maxLength: (max: number) => (value: string) => {
    return value.length <= max || `Máximo ${max} caracteres`
  },
}
