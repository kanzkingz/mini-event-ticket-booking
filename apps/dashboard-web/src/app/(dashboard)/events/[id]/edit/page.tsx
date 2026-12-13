import type { EventDto } from '@mini/shared'
import { notFound } from 'next/navigation'

import { EventForm } from '@/components/event-form'
import { PageHeader } from '@/components/ui'
import { ApiError, api } from '@/lib/api'

export default async function EditEventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  let event: EventDto
  try {
    event = await api<EventDto>(`/events/${id}`)
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 400)) notFound()
    throw e
  }
  return (
    <div className="space-y-6">
      <PageHeader title="Edit event" subtitle={event.title} />
      <EventForm event={event} />
    </div>
  )
}
