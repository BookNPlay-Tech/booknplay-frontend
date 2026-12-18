import { env } from '../config/env'

export class ApiError extends Error {
  readonly status: number
  readonly details?: unknown
  readonly retryAfterSeconds?: number

  constructor(
    message: string,
    status: number,
    details?: unknown,
    retryAfterSeconds?: number,
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
    this.retryAfterSeconds = retryAfterSeconds
  }
}

interface ApiRequestOptions {
  method?: string
  body?: unknown
  token?: string
  headers?: Record<string, string>
  signal?: AbortSignal
}

type UnauthorizedHandler = (token: string) => void
let unauthorizedHandler: UnauthorizedHandler | null = null

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null) {
  unauthorizedHandler = handler
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (!isRecord(payload)) return fallback

  if (typeof payload.message === 'string' && payload.message.trim()) {
    return payload.message
  }

  if (typeof payload.title === 'string' && payload.title.trim()) {
    return payload.title
  }

  const errors = payload.errors
  if (isRecord(errors)) {
    const messages = Object.values(errors).flatMap((value) => {
      if (Array.isArray(value)) {
        return value.filter((item): item is string => typeof item === 'string')
      }
      return typeof value === 'string' ? [value] : []
    })

    if (messages.length > 0) return messages.join(' ')
  }

  return fallback
}

function parseRetryAfter(
  payload: unknown,
  response: Response,
): number | undefined {
  if (isRecord(payload) && typeof payload.retryAfterSeconds === 'number') {
    return payload.retryAfterSeconds
  }

  const header = response.headers?.get('Retry-After')
  if (!header) return undefined

  const value = Number(header)
  return Number.isFinite(value) ? value : undefined
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const baseUrl = env.apiBaseUrl.replace(/\/$/, '')
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-BookNPlay': '1',
    ...options.headers,
  }

  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`
  }

  let body: BodyInit | undefined
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(options.body)
  }

  let response: Response
  try {
    response = await fetch(`${baseUrl}${normalizedPath}`, {
      method: options.method ?? 'GET',
      headers,
      body,
      credentials: 'include',
      signal: options.signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error
    }
    throw new ApiError('Unable to reach the server. Please try again.', 0)
  }

  const text = await response.text()
  let payload: unknown
  if (text) {
    try {
      payload = JSON.parse(text)
    } catch {
      payload = undefined
    }
  }

  if (!response.ok) {
    if (response.status === 401 && options.token) {
      unauthorizedHandler?.(options.token)
    }

    const message = extractErrorMessage(
      payload,
      `Request failed with status ${response.status}.`,
    )
    throw new ApiError(
      message,
      response.status,
      payload,
      parseRetryAfter(payload, response),
    )
  }

  if (text && payload === undefined) {
    throw new ApiError(
      'The server returned an unexpected response.',
      response.status,
    )
  }

  return payload as T
}
