/**
 * ✅ AUTENTICAÇÃO - Helper Functions
 */

import { supabase } from '@/integrations/supabase/client'
import { AuthenticationError } from './errors'
import { logger } from './logger'

export async function requireAuth() {
  const { data: { session }, error } = await supabase.auth.getSession()
  
  if (!session || error) {
    logger.warn('Auth required but no session found')
    throw new AuthenticationError('Sessão expirada. Faça login novamente.')
  }
  
  return session
}

export async function getCurrentUser() {
  const { data: { user }, error } = await supabase.auth.getUser()
  
  if (error || !user) {
    return null
  }
  
  return user
}

export async function signOut() {
  const { error } = await supabase.auth.signOut()
  if (error) {
    logger.error('Sign out failed:', error)
    throw error
  }
}
