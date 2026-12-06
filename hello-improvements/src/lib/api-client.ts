/**
 * ✅ API CLIENT WRAPPER
 */

import { logger } from './logger'
import { ExternalAPIError } from './errors'

interface RequestConfig extends RequestInit {
  timeout?: number
}

export class ApiClient {
  constructor(private baseURL: string) {}

  private async request<T>(
    endpoint: string,
    config: RequestConfig = {}
  ): Promise<T> {
    const { timeout = 30000, ...fetchConfig } = config
    
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), timeout)

    try {
      const response = await fetch(`${this.baseURL}${endpoint}`, {
        ...fetchConfig,
        signal: controller.signal,
      })

      clearTimeout(timeoutId)

      if (!response.ok) {
        throw new ExternalAPIError(this.baseURL)
      }

      return await response.json()
    } catch (error) {
      logger.error(`API request failed: ${endpoint}`, error)
      throw new ExternalAPIError(this.baseURL, error)
    }
  }

  get<T>(endpoint: string, config?: RequestConfig): Promise<T> {
    return this.request<T>(endpoint, { ...config, method: 'GET' })
  }

  post<T>(endpoint: string, data: unknown, config?: RequestConfig): Promise<T> {
    return this.request<T>(endpoint, {
      ...config,
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...config?.headers },
      body: JSON.stringify(data),
    })
  }
}
