'use server'

import { ALL_ROLES, hasRole } from '@mini/shared'
import type { AuthResult, EventDto, Role, UserDto } from '@mini/shared'
import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

import { ApiError, TOKEN_COOKIE, api } from '@/lib/api'
import { fromLocalInput } from '@/lib/format'

export type FormState = { error?: string }

const errorOf = (e: unknown) => (e instanceof ApiError ? e.message : 'Something went wrong')

export async function loginAction(_: FormState, form: FormData): Promise<FormState> {
  try {
    const res = await api<AuthResult>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: form.get('email'), password: form.get('password') }),
    })
    if (!hasRole(res.user, 'admin')) return { error: 'This account is not an admin' }
    ;(await cookies()).set(TOKEN_COOKIE, res.accessToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24,
    })
  } catch (e) {
    return { error: errorOf(e) }
  }
  redirect('/')
}

export async function logoutAction() {
  ;(await cookies()).delete(TOKEN_COOKIE)
  redirect('/login')
}

/** Create (no id) or update an event. */
export async function saveEventAction(_: FormState, form: FormData): Promise<FormState> {
  const id = String(form.get('id') || '')
  const body = {
    title: String(form.get('title') ?? ''),
    description: String(form.get('description') ?? ''),
    venue: String(form.get('venue') ?? ''),
    date: form.get('date') ? fromLocalInput(String(form.get('date'))) : '',
    price: Number(form.get('price')),
    totalSeats: Number(form.get('totalSeats')),
  }
  try {
    await api<EventDto>(id ? `/events/${id}` : '/events', {
      method: id ? 'PATCH' : 'POST',
      body: JSON.stringify(body),
    })
  } catch (e) {
    return { error: errorOf(e) }
  }
  revalidatePath('/events')
  redirect('/events')
}

export async function deleteEventAction(id: string): Promise<FormState> {
  try {
    await api(`/events/${id}`, { method: 'DELETE' })
  } catch (e) {
    return { error: errorOf(e) }
  }
  revalidatePath('/events')
  return {}
}

export async function setRolesAction(userId: string, _: FormState, form: FormData): Promise<FormState> {
  const roles = ALL_ROLES.filter((r) => form.get(r) === 'on') as Role[]
  try {
    await api(`/admin/users/${userId}/roles`, { method: 'PATCH', body: JSON.stringify({ roles }) })
  } catch (e) {
    return { error: errorOf(e) }
  }
  revalidatePath('/users')
  return {}
}

/** PATCH /auth/me with only the changed fields. */
export async function updateProfileAction(body: Record<string, string>): Promise<{ user?: UserDto; error?: string }> {
  try {
    const user = await api<UserDto>('/auth/me', { method: 'PATCH', body: JSON.stringify(body) })
    revalidatePath('/', 'layout')
    return { user }
  } catch (e) {
    return { error: errorOf(e) }
  }
}
