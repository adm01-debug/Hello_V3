import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, ShieldCheck, CheckCircle } from 'lucide-react';

interface Props {
  factorId: string;
  code: string;
  onCodeChange: (v: string) => void;
  onConfirm: () => void;
  verifying: boolean;
}

// Mostrado quando a conta ja tem 2o fator: o login leva para ca e so entra
// depois do codigo (E195).
export function ConfirmLoginCard({ factorId, code, onCodeChange, onConfirm, verifying }: Props) {
  return (
    <Card className="border-warning/30 bg-warning/5">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5" />
          Confirme o seu código
        </CardTitle>
        <CardDescription>
          Sua conta tem verificação em duas etapas. Informe o código gerado pelo aplicativo para entrar.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          <Label htmlFor="confirm-login-code">Código de Verificação</Label>
          <div className="flex gap-2">
            <Input
              id="confirm-login-code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="000000"
              maxLength={6}
              value={code}
              onChange={(e) => onCodeChange(e.target.value.replace(/\D/g, ''))}
              className="text-center text-2xl font-mono tracking-widest"
            />
            <Button onClick={onConfirm} disabled={!factorId || code.length !== 6 || verifying}>
              {verifying ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4" />}
              <span className="ml-2">Entrar</span>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
