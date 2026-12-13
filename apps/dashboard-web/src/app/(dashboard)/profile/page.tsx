import type { Metadata } from 'next'

import { PageHeader } from '@/components/ui'
import { ProfileCard } from '@/components/profile-card'
import { requireAdmin } from '@/lib/session'

export const metadata: Metadata = { title: 'My profile · Admin' }

/** Just the profile card: the sidebar already does navigation and log out. */
export default async function ProfilePage() {
  const admin = await requireAdmin()
  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader title="My profile" subtitle="Your admin account details" />
      <ProfileCard user={admin} />
    </div>
  )
}
