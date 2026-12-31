import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Phone, Shield, ArrowLeft, UserCheck } from 'lucide-react';
import { motion } from 'framer-motion';
import { usePageTitle } from '@/hooks/usePageTitle';

/**
 * O cadastro livre esta fechado no servidor: entra so quem for convidado ou
 * criado por um administrador. A tela existe para nao deixar link quebrado e
 * para dizer o caminho certo a quem chega aqui.
 */
export default function Register() {
  usePageTitle('Acesso ao sistema');

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4 relative overflow-hidden">
      <div className="absolute inset-0 gradient-mesh-intense opacity-30 pointer-events-none" />
      <div className="absolute top-0 right-0 w-96 h-96 rounded-full bg-primary/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-80 h-80 rounded-full bg-[hsl(280,80%,60%)]/8 blur-[100px] pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.25, 0.1, 0.25, 1] }}
        className="w-full max-w-md space-y-8 relative"
      >
        <div className="flex flex-col items-center text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/15 border border-primary/25 mb-4 shadow-[0_0_30px_hsl(var(--primary)/0.25)]">
            <Phone className="h-8 w-8 text-primary-text" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-display">CallCenter Pro</h1>
          <p className="text-muted-foreground mt-2">Acesso por convite</p>
        </div>

        <Card className="border-border/30 shadow-[0_0_40px_hsl(var(--primary)/0.08)] bg-card/80 backdrop-blur-xl">
          <CardHeader className="space-y-1">
            <CardTitle className="text-xl text-display">Pe?a acesso ao administrador</CardTitle>
            <CardDescription>
              O cadastro de contas novas e feito pela administracao do sistema.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-muted-foreground">
            <div className="flex gap-3">
              <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary-text" />
              <p>
                Se voc? j? foi convidado, abra o link do convite que recebeu por e-mail para
                definir sua senha.
              </p>
            </div>
            <div className="flex gap-3">
              <Shield className="mt-0.5 h-4 w-4 shrink-0 text-primary-text" />
              <p>
                Ainda n?o tem convite? Fale com o administrador da sua opera??o e pe?a o acesso
                com o seu e-mail de trabalho.
              </p>
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-3">
            <Button asChild className="w-full font-semibold">
              <Link to="/login">Ir para o login</Link>
            </Button>
            <Button asChild variant="ghost" className="w-full">
              <Link to="/">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Voltar para o site
              </Link>
            </Button>
          </CardFooter>
        </Card>
      </motion.div>
    </div>
  );
}