import { EventForm } from '@/components/event-form'
import { PageHeader } from '@/components/ui'

export default function NewEventPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="New event" />
      <EventForm />
    </div>
  )
}
