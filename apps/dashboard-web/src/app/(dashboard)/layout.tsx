import { logoutAction } from '@/app/actions'
import { Sidebar } from '@/components/sidebar'
import { requireAdmin } from '@/lib/session'

export const dynamic = 'force-dynamic'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin()
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <Sidebar logout={logoutAction} />
      <main className="min-w-0 flex-1 space-y-6 px-4 py-6 md:px-8">
        <div className="flex justify-end text-sm text-[var(--muted)]">
          Signed in as <span className="ml-1 font-medium text-[var(--ink)]">{admin.name}</span>&nbsp;({admin.email})
        </div>
        {children}
      </main>
    </div>
  )
}
