import { createError, getHeader, readRawBody, type H3Event } from 'h3'
import { ThemeValidationError } from '../../shared/theme-definition'
import { normaliseThemeFailure, type ThemeErrorCode } from '../../shared/theme-errors'
import { ProtectedThemeError, ThemeConflictError, ThemeNotFoundError } from './theme-service'
import { ThemeAuthorizationError } from './theme-access'
import { ThemeStorageUnavailableError } from './theme-repository'

const MAX_THEME_BODY_BYTES = 256 * 1024
const projected = new WeakSet<object>()

export function createThemeHttpError(code: ThemeErrorCode, raw?: unknown) {
  const { status, message, result } = normaliseThemeFailure(raw, code)
  if (status >= 500) console.error('[theme-manager] request failed:', result.diagnostic)
  const error = createError({ statusCode: status, statusMessage: message, data: result.public })
  projected.add(error)
  return error
}

export async function readThemeBody(event: H3Event): Promise<unknown> {
  const declaredLength = Number(getHeader(event, 'content-length'))
  if (Number.isFinite(declaredLength) && declaredLength > MAX_THEME_BODY_BYTES) {
    throw createThemeHttpError('theme.body-too-large')
  }

  const raw = await readRawBody(event)
  if (raw === undefined || raw === null) throw new ThemeValidationError('Theme request body is required.')
  if (Buffer.byteLength(raw, 'utf8') > MAX_THEME_BODY_BYTES) {
    throw createThemeHttpError('theme.body-too-large')
  }

  try {
    return JSON.parse(raw)
  }
  catch {
    throw new ThemeValidationError('Theme request body must contain valid JSON.')
  }
}

export function themeHttpError(error: unknown): never {
  if (typeof error === 'object' && error !== null && projected.has(error)) throw error
  let code: ThemeErrorCode = 'theme.internal'
  try {
    if (error instanceof ThemeStorageUnavailableError) code = 'theme.storage-unavailable'
    else if (error instanceof ThemeNotFoundError) code = 'theme.not-found'
    else if (error instanceof ThemeConflictError) code = 'theme.conflict'
    else if (error instanceof ThemeAuthorizationError) code = 'theme.forbidden'
    else if (error instanceof ProtectedThemeError) code = 'theme.protected'
    else if (error instanceof ThemeValidationError) code = 'theme.invalid'
  } catch { /* Hostile exception: retain generic failure. */ }
  throw createThemeHttpError(code, error)
}
