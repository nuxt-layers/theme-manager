import { describe, expect, it, vi } from 'vitest'
import { createThemeHttpError, themeHttpError } from '../server/utils/theme-http'
import { ThemeValidationError } from '../shared/theme-definition'
import { ProtectedThemeError, ThemeConflictError, ThemeNotFoundError } from '../server/utils/theme-service'
import { ThemeAuthorizationError } from '../server/utils/theme-access'
import { ThemeStorageUnavailableError } from '../server/utils/theme-repository'
import { normaliseThemeFailure, themeFailureMessage } from '../shared/theme-errors'

describe('Theme Manager operational error normalisation', () => {
  it('preserves the existing HTTP statuses and projects only safe public data', () => {
    const cases = [
      [new ThemeValidationError('private-payload'), 400, 'theme.invalid', 'invalid'],
      [new ThemeAuthorizationError('theme.read', 'private-payload'), 403, 'theme.forbidden', 'forbidden'],
      [new ProtectedThemeError('private-payload'), 403, 'theme.protected', 'forbidden'],
      [new ThemeNotFoundError('private-payload'), 404, 'theme.not-found', 'not_found'],
      [new ThemeConflictError('private-payload'), 409, 'theme.conflict', 'conflict'],
      [new ThemeStorageUnavailableError(), 503, 'theme.storage-unavailable', 'unavailable'],
    ] as const
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      for (const [raw, status, code, category] of cases) {
        expect(() => themeHttpError(raw)).toThrow(expect.objectContaining({
          statusCode: status,
          data: expect.objectContaining({ schemaVersion: 1, code, category, messageKey: 'theme-manager.error.' + code.slice(6) }),
        }))
        try { themeHttpError(raw) } catch (error) {
          const e = error as { statusMessage: string, data: object }
          expect(JSON.stringify([e.statusMessage, e.data])).not.toContain('private-payload')
          expect(e.data).not.toHaveProperty('diagnostic')
          expect(e.data).not.toHaveProperty('outcome')
          expect(e.data).not.toHaveProperty('source')
        }
      }
    } finally { spy.mockRestore() }
  })
  it('preserves source-owned request size, missing ID and hidden/not-found responses', () => {
    for (const [code, status] of [['theme.body-too-large', 413], ['theme.id-required', 400], ['theme.not-found', 404]] as const) {
      const error = createThemeHttpError(code)
      expect(error.statusCode).toBe(status)
      expect(error.data.code).toBe(code)
      try { themeHttpError(error) } catch (projected) { expect(projected).toBe(error) }
    }
  })
  it('rejects fabricated HTTP errors and hostile exceptions, with sanitised diagnostics', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      for (const raw of [{ statusCode: 418, data: { secret: 'private-payload' } }, new Error('private-payload'), new Proxy({}, { getPrototypeOf() { throw Error('private-payload') } })]) {
        expect(() => themeHttpError(raw)).toThrow(expect.objectContaining({
          statusCode: 500, statusMessage: 'Internal server error.',
          data: { schemaVersion: 1, code: 'theme.internal', category: 'internal', messageKey: 'theme-manager.error.internal', retry: 'unknown' },
        }))
      }
      expect(JSON.stringify(spy.mock.calls)).not.toContain('private-payload')
      expect(spy.mock.calls[0]?.[1]).toMatchObject({ source: 'theme-manager', revision: '1', outcome: 'unknown' })
    } finally { spy.mockRestore() }
  })
  it('does not infer write outcome, retry safety or expose raw failure text in presentation', () => {
    const raw = new Error('private-payload')
    expect(normaliseThemeFailure(raw, 'theme.save-failed').result.diagnostic).toMatchObject({ outcome: 'unknown', retry: 'unknown' })
    expect(themeFailureMessage(raw, 'theme.save-failed')).toBe('Failed to save theme.')
    expect(themeFailureMessage(raw, 'theme.fallback')).toBe('Selected theme unavailable. The default theme is active.')
    expect(themeFailureMessage(new Proxy({}, { get() { throw Error('private-payload') } }), 'theme.load-failed')).toBe('Failed to load theme.')
  })
})
