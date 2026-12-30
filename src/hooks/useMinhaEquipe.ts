/** Papel de quem está logado, se o login tem pessoa do DP e quantas pessoas há na equipe. */
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface MinhaEquipe {
  papel: string | null;
  ligado: boolean;
  pessoas: number;
}

export function useMinhaEquipe() {
  return useQuery({
    queryKey: ['minha-equipe'],
    queryFn: async (): Promise<MinhaEquipe> => {
      const { data, error } = await supabase.rpc('minha_equipe');
      if (error) throw error;
      return data as unknown as MinhaEquipe;
    },
    staleTime: 10 * 60 * 1000,
    retry: false,
  });
}

/** Por que o gestor vê só as próprias ligações. `null` = não há o que avisar. */
export function avisoDeEquipe(equipe: MinhaEquipe | undefined): string | null {
  if (equipe?.papel !== 'supervisor' || equipe.pessoas > 0) return null;
  return equipe.ligado
    ? 'O Departamento Pessoal ainda não informou quem é da sua equipe. Quando informar, as ligações dela aparecem aqui.'
    : 'Seu login ainda não está ligado ao seu cadastro no Departamento Pessoal. Peça a um administrador para ligar.';
}
