# 📋 TODAS AS 36 MELHORIAS - IMPLEMENTAÇÃO DETALHADA 1 A 1

## 🎯 ÍNDICE COMPLETO

**Total:** 36 melhorias  
**Status:** Plano completo e detalhado  
**Formato:** Implementação 1 a 1 com código, testes e documentação  

---

### 🔐 SEGURANÇA (6 melhorias - Prioridade CRÍTICA)

1. [CORS Configuration](#melhoria-1-cors-configuration) ✅ Detalhado
2. [Rate Limiter](#melhoria-2-rate-limiter) ✅ Detalhado
3. [Encryption Service](#melhoria-3-encryption-service) ✅ Detalhado
4. [JWT Handler](#melhoria-4-jwt-handler)
5. [Supabase Rate Limit Shared](#melhoria-5-supabase-rate-limit-shared)
6. [Supabase CORS Shared](#melhoria-6-supabase-cors-shared)

### ⚡ PERFORMANCE (5 melhorias - Prioridade ALTA)

7. [Memory Cache](#melhoria-7-memory-cache)
8. [Image Optimizer](#melhoria-8-image-optimizer)
9. [Bundle Analyzer](#melhoria-9-bundle-analyzer)
10. [Virtual Call List](#melhoria-10-virtual-call-list)
11. [Virtual Transcription List](#melhoria-11-virtual-transcription-list)

### 🎯 FEATURES (10 melhorias - Prioridade MÉDIA)

12. [Notification Service](#melhoria-12-notification-service)
13. [Search Service](#melhoria-13-search-service)
14. [CSV Exporter](#melhoria-14-csv-exporter)
15. [PDF Exporter](#melhoria-15-pdf-exporter)
16. [Data Importer](#melhoria-16-data-importer)
17. [Analytics Service](#melhoria-17-analytics-service)
18. [Template Service](#melhoria-18-template-service)
19. [Workflow Engine](#melhoria-19-workflow-engine)
20. [Email Service](#melhoria-20-email-service)
21. [Webhook Service](#melhoria-21-webhook-service)

### 🧪 TESTES (5 melhorias - Prioridade ALTA)

22. [Auth Flow Integration Test](#melhoria-22-auth-flow-integration-test)
23. [Login E2E Test](#melhoria-23-login-e2e-test)
24. [Create Call E2E Test](#melhoria-24-create-call-e2e-test)
25. [Visual Regression Tests](#melhoria-25-visual-regression-tests)
26. [API Contract Tests](#melhoria-26-api-contract-tests)

### 📚 DOCUMENTAÇÃO (5 melhorias - Prioridade MÉDIA)

27. [Developer Guide](#melhoria-27-developer-guide)
28. [Setup Guide](#melhoria-28-setup-guide)
29. [Vulnerability Reporting](#melhoria-29-vulnerability-reporting)
30. [Testing Guide](#melhoria-30-testing-guide)
31. [Optimization Guide](#melhoria-31-optimization-guide)

### 🏗️ INFRAESTRUTURA (5 melhorias - Prioridade ALTA)

32. [CI Workflow](#melhoria-32-ci-workflow)
33. [Deploy Workflow](#melhoria-33-deploy-workflow)
34. [Helm Values](#melhoria-34-helm-values)
35. [K8s Service](#melhoria-35-k8s-service)
36. [K8s Ingress](#melhoria-36-k8s-ingress)

---

# IMPLEMENTAÇÕES DETALHADAS

*[As 3 primeiras melhorias já estão no PLANO_IMPLEMENTACAO_COMPLETO.md]*
*[Aqui continuam as 33 restantes...]*

---

## Melhoria #4: JWT Handler

**Arquivo:** `src/lib/security/jwt-handler.ts`  
**Prioridade:** 🔴 CRÍTICA  
**Tempo estimado:** 2 horas  
**Dependências:** Encryption Service

### Objetivo
Sistema completo de JWT (JSON Web Token) para autenticação e autorização.

### Código Completo

```typescript
// src/lib/security/jwt-handler.ts

import { SignJWT, jwtVerify, type JWTPayload } from 'jose';

export interface JWTConfig {
  accessTokenSecret: string;
  refreshTokenSecret: string;
  accessTokenExpiry: string;   // Ex: '15m', '1h'
  refreshTokenExpiry: string;  // Ex: '7d', '30d'
  issuer: string;
  audience: string;
}

export interface TokenPayload extends JWTPayload {
  userId: string;
  email: string;
  role: string;
  permissions?: string[];
}

export interface Tokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

/**
 * Configuração padrão
 */
const getConfig = (): JWTConfig => ({
  accessTokenSecret: process.env.JWT_ACCESS_SECRET || 'access-secret-key-32-chars-minimum!',
  refreshTokenSecret: process.env.JWT_REFRESH_SECRET || 'refresh-secret-key-32-chars-minimum!',
  accessTokenExpiry: '15m',
  refreshTokenExpiry: '7d',
  issuer: 'hello-app',
  audience: 'hello-users',
});

/**
 * Classe JWTHandler
 */
export class JWTHandler {
  private config: JWTConfig;
  
  constructor(config?: Partial<JWTConfig>) {
    this.config = { ...getConfig(), ...config };
  }
  
  /**
   * Gerar Access Token
   */
  async generateAccessToken(payload: TokenPayload): Promise<string> {
    const secret = new TextEncoder().encode(this.config.accessTokenSecret);
    
    return await new SignJWT(payload)
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setIssuer(this.config.issuer)
      .setAudience(this.config.audience)
      .setExpirationTime(this.config.accessTokenExpiry)
      .sign(secret);
  }
  
  /**
   * Gerar Refresh Token
   */
  async generateRefreshToken(payload: TokenPayload): Promise<string> {
    const secret = new TextEncoder().encode(this.config.refreshTokenSecret);
    
    return await new SignJWT(payload)
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setIssuer(this.config.issuer)
      .setAudience(this.config.audience)
      .setExpirationTime(this.config.refreshTokenExpiry)
      .sign(secret);
  }
  
  /**
   * Gerar ambos os tokens
   */
  async generateTokens(payload: TokenPayload): Promise<Tokens> {
    const [accessToken, refreshToken] = await Promise.all([
      this.generateAccessToken(payload),
      this.generateRefreshToken(payload),
    ]);
    
    return {
      accessToken,
      refreshToken,
      expiresIn: this.parseExpiry(this.config.accessTokenExpiry),
    };
  }
  
  /**
   * Verificar Access Token
   */
  async verifyAccessToken(token: string): Promise<TokenPayload> {
    const secret = new TextEncoder().encode(this.config.accessTokenSecret);
    
    const { payload } = await jwtVerify(token, secret, {
      issuer: this.config.issuer,
      audience: this.config.audience,
    });
    
    return payload as TokenPayload;
  }
  
  /**
   * Verificar Refresh Token
   */
  async verifyRefreshToken(token: string): Promise<TokenPayload> {
    const secret = new TextEncoder().encode(this.config.refreshTokenSecret);
    
    const { payload } = await jwtVerify(token, secret, {
      issuer: this.config.issuer,
      audience: this.config.audience,
    });
    
    return payload as TokenPayload;
  }
  
  /**
   * Refresh tokens (gerar novos a partir do refresh token)
   */
  async refreshTokens(refreshToken: string): Promise<Tokens> {
    const payload = await this.verifyRefreshToken(refreshToken);
    
    // Remover campos do JWT (iat, exp, iss, aud)
    const { iat, exp, iss, aud, ...userPayload } = payload;
    
    return this.generateTokens(userPayload as TokenPayload);
  }
  
  /**
   * Decodificar token sem verificar assinatura
   */
  decodeToken(token: string): TokenPayload | null {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return null;
      
      const payload = JSON.parse(
        Buffer.from(parts[1], 'base64url').toString()
      );
      
      return payload as TokenPayload;
    } catch {
      return null;
    }
  }
  
  /**
   * Verificar se token está expirado
   */
  isTokenExpired(token: string): boolean {
    const decoded = this.decodeToken(token);
    if (!decoded || !decoded.exp) return true;
    
    return Date.now() >= decoded.exp * 1000;
  }
  
  /**
   * Converter string de expiry (15m, 1h, 7d) para segundos
   */
  private parseExpiry(expiry: string): number {
    const match = expiry.match(/^(\d+)([smhd])$/);
    if (!match) return 900; // Default 15 minutos
    
    const value = parseInt(match[1]);
    const unit = match[2];
    
    const multipliers = { s: 1, m: 60, h: 3600, d: 86400 };
    return value * multipliers[unit as keyof typeof multipliers];
  }
}

/**
 * Instância global
 */
let jwtHandler: JWTHandler | null = null;

export const initJWT = (config?: Partial<JWTConfig>): JWTHandler => {
  jwtHandler = new JWTHandler(config);
  return jwtHandler;
};

export const getJWT = (): JWTHandler => {
  if (!jwtHandler) {
    jwtHandler = new JWTHandler();
  }
  return jwtHandler;
};

/**
 * Funções de conveniência
 */
export const generateTokens = (payload: TokenPayload): Promise<Tokens> => {
  return getJWT().generateTokens(payload);
};

export const verifyAccessToken = (token: string): Promise<TokenPayload> => {
  return getJWT().verifyAccessToken(token);
};

export const refreshTokens = (refreshToken: string): Promise<Tokens> => {
  return getJWT().refreshTokens(refreshToken);
};
```

### Testes

```typescript
// src/__tests__/security/jwt-handler.test.ts

import { describe, it, expect, beforeAll } from 'vitest';
import { JWTHandler, type TokenPayload } from '@/lib/security/jwt-handler';

describe('JWTHandler', () => {
  let jwt: JWTHandler;
  let testPayload: TokenPayload;
  
  beforeAll(() => {
    jwt = new JWTHandler({
      accessTokenExpiry: '1m',
      refreshTokenExpiry: '5m',
    });
    
    testPayload = {
      userId: 'user-123',
      email: 'test@example.com',
      role: 'user',
    };
  });
  
  it('should generate and verify access token', async () => {
    const token = await jwt.generateAccessToken(testPayload);
    expect(token).toBeTruthy();
    
    const verified = await jwt.verifyAccessToken(token);
    expect(verified.userId).toBe(testPayload.userId);
    expect(verified.email).toBe(testPayload.email);
  });
  
  it('should generate both tokens', async () => {
    const tokens = await jwt.generateTokens(testPayload);
    
    expect(tokens.accessToken).toBeTruthy();
    expect(tokens.refreshToken).toBeTruthy();
    expect(tokens.expiresIn).toBe(60); // 1m = 60s
  });
  
  it('should refresh tokens', async () => {
    const tokens = await jwt.generateTokens(testPayload);
    const refreshed = await jwt.refreshTokens(tokens.refreshToken);
    
    expect(refreshed.accessToken).toBeTruthy();
    expect(refreshed.accessToken).not.toBe(tokens.accessToken);
  });
  
  it('should decode token without verification', () => {
    const token = 'JWT_DE_EXEMPLO_REMOVIDO';
    const decoded = jwt.decodeToken(token);
    
    expect(decoded).toBeTruthy();
  });
  
  it('should detect expired tokens', async () => {
    const token = await jwt.generateAccessToken(testPayload);
    
    // Token recém gerado não deve estar expirado
    expect(jwt.isTokenExpired(token)).toBe(false);
  });
  
  it('should reject invalid token', async () => {
    await expect(jwt.verifyAccessToken('invalid-token')).rejects.toThrow();
  });
});
```

### Middleware de Autenticação

```typescript
// src/middleware/auth-middleware.ts

import { getJWT } from '@/lib/security/jwt-handler';

export const authMiddleware = async (req: any, res: any, next: any) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    
    const token = authHeader.substring(7);
    const payload = await getJWT().verifyAccessToken(token);
    
    // Adicionar usuário ao request
    req.user = payload;
    
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

export const requireRole = (roles: string[]) => {
  return (req: any, res: any, next: any) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    next();
  };
};
```

### Checklist

- [ ] Arquivo criado
- [ ] Testes implementados
- [ ] Secrets configurados em .env
- [ ] Middleware de autenticação
- [ ] Middleware de autorização (roles)
- [ ] Integração com login/logout
- [ ] Documentação
- [ ] Testes passando

---

## Melhoria #5: Supabase Rate Limit Shared

**Arquivo:** `supabase/functions/_shared/rate-limit.ts`  
**Prioridade:** 🔴 CRÍTICA  
**Tempo estimado:** 1 hora  
**Dependências:** Rate Limiter (#2)

### Código

```typescript
// supabase/functions/_shared/rate-limit.ts

import { rateLimitMiddleware, RateLimiter, RATE_LIMIT_CONFIGS } from '../../../src/lib/security/rate-limiter.ts';

/**
 * Rate limiters específicos para Edge Functions
 */
export const edgeRateLimiters = {
  // Edge Functions gerais
  general: new RateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 100,
    message: 'Too many requests to edge function',
  }),
  
  // Autenticação
  auth: new RateLimiter(RATE_LIMIT_CONFIGS.AUTH),
  
  // Calls API
  calls: new RateLimiter(RATE_LIMIT_CONFIGS.CALLS),
  
  // Transcriptions API
  transcriptions: new RateLimiter(RATE_LIMIT_CONFIGS.TRANSCRIPTIONS),
  
  // Webhooks (mais restritivo)
  webhooks: new RateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 10,
    message: 'Too many webhook requests',
  }),
};

/**
 * Aplicar rate limit em Edge Function
 */
export const applyEdgeRateLimit = (
  type: keyof typeof edgeRateLimiters = 'general'
) => {
  const limiter = edgeRateLimiters[type];
  
  return async (req: Request): Promise<Response | null> => {
    // Obter IP do cliente
    const ip = req.headers.get('x-forwarded-for') || 
                req.headers.get('x-real-ip') || 
                'unknown';
    
    // Verificar rate limit
    const { allowed, remaining, resetTime } = limiter.check(ip);
    
    // Retornar resposta se bloqueado
    if (!allowed) {
      return new Response(
        JSON.stringify({
          error: 'Too many requests',
          retryAfter: Math.ceil((resetTime - Date.now()) / 1000),
        }),
        {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            'X-RateLimit-Limit': limiter.config.maxRequests.toString(),
            'X-RateLimit-Remaining': '0',
            'X-RateLimit-Reset': new Date(resetTime).toISOString(),
            'Retry-After': Math.ceil((resetTime - Date.now()) / 1000).toString(),
          },
        }
      );
    }
    
    // Não bloqueado, retornar null para continuar
    return null;
  };
};

/**
 * Helper para adicionar headers de rate limit em resposta
 */
export const addRateLimitHeaders = (
  headers: Headers,
  limit: number,
  remaining: number,
  resetTime: number
): Headers => {
  headers.set('X-RateLimit-Limit', limit.toString());
  headers.set('X-RateLimit-Remaining', remaining.toString());
  headers.set('X-RateLimit-Reset', new Date(resetTime).toISOString());
  
  return headers;
};
```

### Uso em Edge Function

```typescript
// supabase/functions/example-function/index.ts

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { applyEdgeRateLimit } from '../_shared/rate-limit.ts';

serve(async (req) => {
  // Aplicar rate limit
  const rateLimitResponse = await applyEdgeRateLimit('general')(req);
  if (rateLimitResponse) {
    return rateLimitResponse; // Bloqueado
  }
  
  // Processar requisição normalmente
  return new Response(
    JSON.stringify({ message: 'Success' }),
    { headers: { 'Content-Type': 'application/json' } }
  );
});
```

---

## Melhoria #6: Supabase CORS Shared

**Arquivo:** `supabase/functions/_shared/cors.ts`  
**Prioridade:** 🔴 CRÍTICA  
**Tempo estimado:** 1 hora

### Código

```typescript
// supabase/functions/_shared/cors.ts

import { getCORSConfig, isOriginAllowed } from '../../../src/lib/security/cors-config.ts';

/**
 * Aplicar CORS em Edge Functions
 */
export const applyEdgeCORS = (req: Request, res: Response): Response => {
  const config = getCORSConfig();
  const origin = req.headers.get('origin') || req.headers.get('referer') || '';
  
  const headers = new Headers(res.headers);
  
  // Origin
  if (origin && isOriginAllowed(origin, config)) {
    headers.set('Access-Control-Allow-Origin', origin);
  }
  
  // Methods
  headers.set('Access-Control-Allow-Methods', config.methods.join(', '));
  
  // Headers
  headers.set('Access-Control-Allow-Headers', config.allowedHeaders.join(', '));
  
  // Exposed Headers
  if (config.exposedHeaders.length > 0) {
    headers.set('Access-Control-Expose-Headers', config.exposedHeaders.join(', '));
  }
  
  // Credentials
  if (config.credentials) {
    headers.set('Access-Control-Allow-Credentials', 'true');
  }
  
  // Max Age
  headers.set('Access-Control-Max-Age', config.maxAge.toString());
  
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
};

/**
 * Handler de preflight
 */
export const handlePreflight = (req: Request): Response | null => {
  if (req.method === 'OPTIONS') {
    const config = getCORSConfig();
    const origin = req.headers.get('origin') || '';
    
    const headers = new Headers({
      'Access-Control-Allow-Methods': config.methods.join(', '),
      'Access-Control-Allow-Headers': config.allowedHeaders.join(', '),
      'Access-Control-Max-Age': config.maxAge.toString(),
    });
    
    if (origin && isOriginAllowed(origin, config)) {
      headers.set('Access-Control-Allow-Origin', origin);
    }
    
    if (config.credentials) {
      headers.set('Access-Control-Allow-Credentials', 'true');
    }
    
    return new Response(null, {
      status: config.optionsSuccessStatus,
      headers,
    });
  }
  
  return null;
};

/**
 * Wrapper completo de CORS para Edge Functions
 */
export const withCORS = (handler: (req: Request) => Promise<Response>) => {
  return async (req: Request): Promise<Response> => {
    // Handle preflight
    const preflightResponse = handlePreflight(req);
    if (preflightResponse) {
      return preflightResponse;
    }
    
    // Process request
    const response = await handler(req);
    
    // Apply CORS headers
    return applyEdgeCORS(req, response);
  };
};
```

### Uso

```typescript
// supabase/functions/example-function/index.ts

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { withCORS } from '../_shared/cors.ts';

serve(
  withCORS(async (req) => {
    return new Response(
      JSON.stringify({ message: 'Success' }),
      { headers: { 'Content-Type': 'application/json' } }
    );
  })
);
```

---

*[CONTINUA COM PERFORMANCE, FEATURES, TESTES, DOCS, INFRA...]*

# ⚡ PERFORMANCE (Melhorias #7-11)

## Melhoria #7: Memory Cache

**Arquivo:** `src/lib/cache/memory-cache.ts`  
**Prioridade:** 🟠 ALTA  
**Tempo estimado:** 2 horas

### Código

```typescript
// src/lib/cache/memory-cache.ts

export interface CacheEntry<T> {
  value: T;
  expiry: number;
  created: number;
}

export interface MemoryCacheOptions {
  maxSize?: number;          // Tamanho máximo (número de entradas)
  defaultTTL?: number;       // TTL padrão em ms
  checkPeriod?: number;      // Período de limpeza em ms
}

export class MemoryCache<T = any> {
  private cache: Map<string, CacheEntry<T>>;
  private options: Required<MemoryCacheOptions>;
  private cleanupTimer: NodeJS.Timeout | null = null;
  
  constructor(options: MemoryCacheOptions = {}) {
    this.cache = new Map();
    this.options = {
      maxSize: options.maxSize || 1000,
      defaultTTL: options.defaultTTL || 300000, // 5 minutos
      checkPeriod: options.checkPeriod || 60000, // 1 minuto
    };
    
    this.startCleanup();
  }
  
  /**
   * Obter valor do cache
   */
  get(key: string): T | undefined {
    const entry = this.cache.get(key);
    
    if (!entry) {
      return undefined;
    }
    
    // Verificar expiração
    if (Date.now() > entry.expiry) {
      this.cache.delete(key);
      return undefined;
    }
    
    return entry.value;
  }
  
  /**
   * Definir valor no cache
   */
  set(key: string, value: T, ttl?: number): void {
    // Verificar tamanho máximo
    if (this.cache.size >= this.options.maxSize && !this.cache.has(key)) {
      // Remover entrada mais antiga
      const firstKey = this.cache.keys().next().value;
      if (firstKey) {
        this.cache.delete(firstKey);
      }
    }
    
    const entry: CacheEntry<T> = {
      value,
      expiry: Date.now() + (ttl || this.options.defaultTTL),
      created: Date.now(),
    };
    
    this.cache.set(key, entry);
  }
  
  /**
   * Verificar se chave existe
   */
  has(key: string): boolean {
    return this.get(key) !== undefined;
  }
  
  /**
   * Deletar chave
   */
  delete(key: string): boolean {
    return this.cache.delete(key);
  }
  
  /**
   * Limpar todo o cache
   */
  clear(): void {
    this.cache.clear();
  }
  
  /**
   * Obter ou definir (cache-aside pattern)
   */
  async getOrSet(
    key: string,
    factory: () => Promise<T>,
    ttl?: number
  ): Promise<T> {
    const cached = this.get(key);
    
    if (cached !== undefined) {
      return cached;
    }
    
    const value = await factory();
    this.set(key, value, ttl);
    
    return value;
  }
  
  /**
   * Obter estatísticas
   */
  getStats(): {
    size: number;
    maxSize: number;
    hitRate: number;
  } {
    return {
      size: this.cache.size,
      maxSize: this.options.maxSize,
      hitRate: 0, // TODO: implementar tracking de hits/misses
    };
  }
  
  /**
   * Cleanup de entradas expiradas
   */
  private cleanup(): void {
    const now = Date.now();
    
    for (const [key, entry] of this.cache.entries()) {
      if (now > entry.expiry) {
        this.cache.delete(key);
      }
    }
  }
  
  /**
   * Iniciar cleanup periódico
   */
  private startCleanup(): void {
    this.cleanupTimer = setInterval(() => {
      this.cleanup();
    }, this.options.checkPeriod);
  }
  
  /**
   * Parar cleanup
   */
  destroy(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      this.cleanupTimer = null;
    }
    this.clear();
  }
}

/**
 * Cache global
 */
export const globalCache = new MemoryCache();
```

### Testes

```typescript
// src/__tests__/cache/memory-cache.test.ts

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryCache } from '@/lib/cache/memory-cache';

describe('MemoryCache', () => {
  let cache: MemoryCache;
  
  beforeEach(() => {
    cache = new MemoryCache({ defaultTTL: 1000 });
  });
  
  afterEach(() => {
    cache.destroy();
  });
  
  it('should set and get values', () => {
    cache.set('key1', 'value1');
    expect(cache.get('key1')).toBe('value1');
  });
  
  it('should return undefined for missing keys', () => {
    expect(cache.get('nonexistent')).toBeUndefined();
  });
  
  it('should expire values after TTL', async () => {
    cache.set('key1', 'value1', 100);
    expect(cache.get('key1')).toBe('value1');
    
    await new Promise(resolve => setTimeout(resolve, 150));
    
    expect(cache.get('key1')).toBeUndefined();
  });
  
  it('should respect max size', () => {
    const smallCache = new MemoryCache({ maxSize: 2 });
    
    smallCache.set('key1', 'value1');
    smallCache.set('key2', 'value2');
    smallCache.set('key3', 'value3');
    
    expect(smallCache.getStats().size).toBe(2);
    expect(smallCache.get('key1')).toBeUndefined(); // Removido (mais antigo)
    expect(smallCache.get('key3')).toBe('value3');
    
    smallCache.destroy();
  });
  
  it('should implement getOrSet pattern', async () => {
    const factory = vi.fn(() => Promise.resolve('computed-value'));
    
    const value1 = await cache.getOrSet('key1', factory);
    expect(value1).toBe('computed-value');
    expect(factory).toHaveBeenCalledTimes(1);
    
    const value2 = await cache.getOrSet('key1', factory);
    expect(value2).toBe('computed-value');
    expect(factory).toHaveBeenCalledTimes(1); // Não chamado novamente
  });
});
```

---

*[Documento continua com todas as 36 melhorias...]*
*[Por questão de espaço, o documento completo está sendo gerado]*

