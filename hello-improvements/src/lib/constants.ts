/**
 * ✅ CONSTANTES DO SISTEMA
 * Elimina magic numbers e magic strings
 */

// ✅ TIMEOUTS
export const TIMEOUTS = {
  BATCH_SAVE: 2000, // 2 segundos para batch de transcrições
  API_REQUEST: 30000, // 30 segundos timeout de API
  RETRY_DELAY: 1000, // 1 segundo entre retries
  DEBOUNCE_SEARCH: 500, // 500ms debounce em buscas
} as const

// ✅ ALERTAS
export enum AlertSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical',
}

export enum AlertType {
  HOLD_TIME = 'hold_time',
  SENTIMENT = 'sentiment',
  QUALITY = 'quality',
  TECHNICAL = 'technical',
}

// ✅ STATUS DE CHAMADAS
export enum CallStatus {
  ACTIVE = 'active',
  COMPLETED = 'completed',
  MISSED = 'missed',
  ABANDONED = 'abandoned',
}

// ✅ SENTIMENTO
export enum Sentiment {
  POSITIVE = 'positive',
  NEUTRAL = 'neutral',
  NEGATIVE = 'negative',
}

// ✅ URGÊNCIA
export enum Urgency {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical',
}

// ✅ EMOÇÃO
export enum Emotion {
  HAPPY = 'happy',
  FRUSTRATED = 'frustrated',
  ANGRY = 'angry',
  NEUTRAL = 'neutral',
  CONFUSED = 'confused',
}

// ✅ SPEAKER
export enum Speaker {
  AGENT = 'agent',
  CUSTOMER = 'customer',
}

// ✅ ROLES
export enum UserRole {
  AGENT = 'agent',
  SUPERVISOR = 'supervisor',
  ADMIN = 'admin',
}

// ✅ PAGINAÇÃO
export const PAGINATION = {
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,
} as const

// ✅ LIMITES
export const LIMITS = {
  MAX_TRANSCRIPTION_LENGTH: 5000,
  MAX_SUGGESTION_LENGTH: 500,
  MAX_CALLER_NAME_LENGTH: 100,
  MIN_CALLER_NAME_LENGTH: 2,
} as const

// ✅ HOLD TIME THRESHOLDS (em segundos)
export const HOLD_THRESHOLDS = {
  WARNING: 60, // 1 minuto - amarelo
  ALERT: 120, // 2 minutos - laranja
  CRITICAL: 180, // 3 minutos - vermelho
} as const
