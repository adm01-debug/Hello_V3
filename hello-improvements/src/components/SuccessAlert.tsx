import { Alert, AlertDescription, AlertTitle } from './ui/alert'
import { CheckCircle2 } from 'lucide-react'

interface SuccessAlertProps {
  title?: string
  message: string
}

export function SuccessAlert({ title = 'Sucesso', message }: SuccessAlertProps) {
  return (
    <Alert className="border-green-200 bg-green-50">
      <CheckCircle2 className="h-4 w-4 text-green-600" />
      <AlertTitle className="text-green-800">{title}</AlertTitle>
      <AlertDescription className="text-green-700">{message}</AlertDescription>
    </Alert>
  )
}
