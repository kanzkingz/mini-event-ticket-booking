import 'server-only'
import type { UserDto } from '@mini/shared'
import { cookies } from 'next/headers'

import { ApiError, TOKEN_COOKIE, api } from './api'

/** Current user, or null when signed out / token expired. */
export async function getUser(): Promise<UserDto | null> {
  if (!(await cookies()).get(TOKEN_COOKIE)) return null
  try {
    return await api<UserDto>('/auth/me')
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return null
    throw e
  }
}
