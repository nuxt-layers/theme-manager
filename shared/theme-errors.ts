import { normaliseError, type Catalogue, type Category, type Retry, type Outcome } from '@nuxt-layers/error-normalisation'

type Policy = { status: number, message: string, category: Category, retry: Retry, outcome: Outcome }
const policies = {
  'theme.invalid': { status: 400, message: 'Invalid theme definition or request body.', category: 'invalid', retry: 'no', outcome: 'unknown' },
  'theme.id-required': { status: 400, message: 'Theme ID is required.', category: 'invalid', retry: 'no', outcome: 'rejected' },
  'theme.forbidden': { status: 403, message: 'Theme operation is not authorized.', category: 'forbidden', retry: 'no', outcome: 'unknown' },
  'theme.protected': { status: 403, message: 'This theme cannot be modified through this operation.', category: 'forbidden', retry: 'no', outcome: 'unknown' },
  'theme.not-found': { status: 404, message: 'Theme not found.', category: 'not_found', retry: 'no', outcome: 'unknown' },
  'theme.conflict': { status: 409, message: 'A theme with this ID already exists.', category: 'conflict', retry: 'conditional', outcome: 'unknown' },
  'theme.body-too-large': { status: 413, message: 'Theme request body exceeds the 256 KiB limit.', category: 'invalid', retry: 'no', outcome: 'rejected' },
  'theme.storage-unavailable': { status: 503, message: 'Theme storage is not configured.', category: 'unavailable', retry: 'conditional', outcome: 'unknown' },
  'theme.internal': { status: 500, message: 'Internal server error.', category: 'internal', retry: 'unknown', outcome: 'unknown' },
  'theme.load-failed': { status: 500, message: 'Failed to load theme.', category: 'internal', retry: 'unknown', outcome: 'unknown' },
  'theme.list-failed': { status: 500, message: 'Failed to load themes.', category: 'internal', retry: 'unknown', outcome: 'unknown' },
  'theme.save-failed': { status: 500, message: 'Failed to save theme.', category: 'internal', retry: 'unknown', outcome: 'unknown' },
  'theme.delete-failed': { status: 500, message: 'Failed to delete theme.', category: 'internal', retry: 'unknown', outcome: 'unknown' },
  'theme.select-failed': { status: 500, message: 'Failed to select theme.', category: 'internal', retry: 'unknown', outcome: 'unknown' },
  'theme.fallback': { status: 500, message: 'Selected theme unavailable. The default theme is active.', category: 'internal', retry: 'unknown', outcome: 'unknown' },
} as const satisfies Record<string, Policy>
export type ThemeErrorCode = keyof typeof policies
const catalogue: Catalogue = {
  schemaVersion: 1, source: 'theme-manager', revision: '1',
  definitions: Object.entries(policies).map(([code, policy]) => ({
    inputCode: code, code, category: policy.category, messageKey: 'theme-manager.error.' + code.slice(6),
    retry: policy.retry, severity: policy.status >= 500 ? 'error' : 'warning',
  })),
}

export function normaliseThemeFailure(raw: unknown, code: ThemeErrorCode) {
  const policy = policies[code]
  const result = normaliseError(raw, code, catalogue, { outcome: policy.outcome }, { publicCode: true, diagnostic: true })
  return { status: policy.status, message: policy.message, result }
}

/** Client presentation accepts only a fixed source-owned message, never exception text. */
export function themeFailureMessage(raw: unknown, code: ThemeErrorCode): string {
  const { result, message } = normaliseThemeFailure(raw, code)
  return result.resolution === 'recognised' ? message : 'Theme operation failed.'
}
