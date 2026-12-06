/**
 * ✅ VALIDADOR DE VARIÁVEIS DE AMBIENTE
 * Garante que todas as variáveis obrigatórias estão presentes
 */

const requiredEnvVars = [
  'VITE_SUPABASE_URL',
  'VITE_SUPABASE_PUBLISHABLE_KEY',
] as const

type EnvVar = typeof requiredEnvVars[number]

export function validateEnv(): void {
  const missing: EnvVar[] = []
  
  for (const envVar of requiredEnvVars) {
    if (!import.meta.env[envVar]) {
      missing.push(envVar)
    }
  }
  
  if (missing.length > 0) {
    throw new Error(
      `❌ Variáveis de ambiente faltando:\n${missing.map(v => `  - ${v}`).join('\n')}\n\nCrie um arquivo .env baseado em .env.example`
    )
  }
  
  console.log('✅ Variáveis de ambiente validadas com sucesso')
}

// ✅ Exportar variáveis tipadas e seguras
export const env = {
  supabase: {
    url: import.meta.env.VITE_SUPABASE_URL as string,
    anonKey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string,
  },
  elevenlabs: {
    apiKey: import.meta.env.VITE_ELEVENLABS_API_KEY as string | undefined,
  },
  sentry: {
    dsn: import.meta.env.VITE_SENTRY_DSN as string | undefined,
  },
  isDev: import.meta.env.DEV,
  isProd: import.meta.env.PROD,
} as const
