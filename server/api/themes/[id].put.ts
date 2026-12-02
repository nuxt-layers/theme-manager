import { getRouterParam } from 'h3'
import { createThemeService } from '../../utils/theme-service'
import { createThemeHttpError, readThemeBody, themeHttpError } from '../../utils/theme-http'
import { useThemeRepository } from '../../utils/theme-repository'
import { useThemeAccessIntegration } from '../../utils/theme-access'

export default defineEventHandler(async (event) => {
  try {
    const id = getRouterParam(event, 'id')
    if (!id) throw createThemeHttpError('theme.id-required')
    const theme = await createThemeService(useThemeRepository(), useThemeAccessIntegration()).update(id, await readThemeBody(event))
    return { success: true, id: theme.id }
  }
  catch (error) {
    themeHttpError(error)
  }
})
