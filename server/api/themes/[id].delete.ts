import { getRouterParam } from 'h3'
import { createThemeService } from '../../utils/theme-service'
import { createThemeHttpError, themeHttpError } from '../../utils/theme-http'
import { useThemeRepository } from '../../utils/theme-repository'
import { useThemeAccessIntegration } from '../../utils/theme-access'

export default defineEventHandler(async (event) => {
  try {
    const id = getRouterParam(event, 'id')
    if (!id) throw createThemeHttpError('theme.id-required')
    await createThemeService(useThemeRepository(), useThemeAccessIntegration()).delete(id)
    return { success: true, id }
  }
  catch (error) {
    themeHttpError(error)
  }
})
