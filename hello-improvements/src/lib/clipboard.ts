import { toast } from 'sonner'

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    toast.success('Copiado para área de transferência')
    return true
  } catch (error) {
    toast.error('Erro ao copiar')
    return false
  }
}
