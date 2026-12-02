import { afterEach, describe, expect, it } from 'vitest'
import { themeHttpError } from '../server/utils/theme-http'
import {
  clearThemeRepositoryProvider, hasThemeRepository, provideThemeRepository, ThemeStorageUnavailableError, useThemeRepository,
} from '../server/utils/theme-repository'

const repository = { findById: async () => null, list: async () => [], save: async () => {}, delete: async () => {} }

describe('stand-alone Theme Manager (no storage)', () => {
  afterEach(() => clearThemeRepositoryProvider())

  it('reports storage only when the host provides a repository', () => {
    expect(hasThemeRepository()).toBe(false)
    provideThemeRepository({ getThemeRepository: () => repository })
    expect(hasThemeRepository()).toBe(true)
  })

  it('fails closed with 503, never an implicit in-memory store', () => {
    expect(() => useThemeRepository()).toThrow(ThemeStorageUnavailableError)
    expect(() => themeHttpError(new ThemeStorageUnavailableError())).toThrow(expect.objectContaining({ statusCode: 503, data: expect.objectContaining({ code: 'theme.storage-unavailable', category: 'unavailable' }) }))
  })
})
