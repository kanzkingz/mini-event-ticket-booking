'use server'

import type { AuthResult, BookingDto, UserDto } from '@mini/shared'
import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

import { ApiError, TOKEN_COOKIE, api } from '@/lib/api'

export type FormState = { error?: string }

const errorOf = (e: unknown) => (e instanceof ApiError ? e.message : 'Something went wrong')

async function saveToken(token: string) {
  ;(await cookies()).set(TOKEN_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24,
  })
}

export async function loginAction(_: FormState, form: FormData): Promise<FormState> {
  try {
    const res = await api<AuthResult>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: form.get('email'), password: form.get('password') }),
    })
    await saveToken(res.accessToken)
  } catch (e) {
    return { error: errorOf(e) }
  }
  redirect(String(form.get('next') || '/'))
}

export async function registerAction(_: FormState, form: FormData): Promise<FormState> {
  try {
    const res = await api<AuthResult>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: form.get('name'),
        email: form.get('email'),
        password: form.get('password'),
      }),
    })
    await saveToken(res.accessToken)
  } catch (e) {
    return { error: errorOf(e) }
  }
  redirect(String(form.get('next') || '/'))
}

export async function logoutAction() {
  ;(await cookies()).delete(TOKEN_COOKIE)
  redirect('/')
}

export async function bookAction(_: FormState, form: FormData): Promise<FormState> {
  const eventId = String(form.get('eventId'))
  if (!(await cookies()).get(TOKEN_COOKIE)) redirect(`/login?next=/events/${eventId}`)
  let booking: BookingDto
  try {
    booking = await api<BookingDto>('/bookings', {
      method: 'POST',
      body: JSON.stringify({ eventId, quantity: Number(form.get('quantity')) }),
    })
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) redirect(`/login?next=/events/${eventId}`)
    return { error: errorOf(e) }
  }
  revalidatePath('/')
  redirect(`/bookings?highlight=${booking.id}`)
}

/** Simulated payment: success -> CONFIRMED, failure -> FAILED (seats released). */
export async function payAction(bookingId: string, success: boolean): Promise<FormState> {
  try {
    await api<BookingDto>(`/bookings/${bookingId}/pay`, {
      method: 'POST',
      body: JSON.stringify({ success }),
    })
  } catch (e) {
    return { error: errorOf(e) }
  }
  revalidatePath('/bookings')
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
