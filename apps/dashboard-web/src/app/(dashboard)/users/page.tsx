import type { Paginated, UserDto } from '@mini/shared'

import { Card, PageHeader, Pagination, td, th } from '@/components/ui'
import { api } from '@/lib/api'
import { formatDate } from '@/lib/format'

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ search?: string; page?: string }> }) {
  const { search, page = '1' } = await searchParams
  const q = new URLSearchParams({ page, limit: '20' })
  if (search) q.set('search', search)
  const data = await api<Paginated<UserDto>>(`/admin/users?${q}`)

  return (
    <div className="space-y-6">
      <PageHeader title="Users" subtitle="Everyone who has signed up" />
      <form className="flex gap-3">
        <input
          name="search"
          defaultValue={search}
          placeholder="Search name or email"
          className="w-72 rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm"
        />
        <button className="rounded-lg bg-[var(--ink)] px-4 py-2 text-sm font-medium text-white">Search</button>
      </form>
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--line)]">
              <th className={th}>Name</th>
              <th className={th}>Email</th>
              <th className={th}>Role</th>
              <th className={th}>Joined</th>
              <th className={th}>User ID</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((u) => (
              <tr key={u.id} className="border-b border-[var(--line)] last:border-0">
                <td className={`${td} font-medium`}>{u.name}</td>
                <td className={td}>{u.email}</td>
                <td className={td}>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${u.role === 'admin' ? 'bg-violet-100 text-violet-800' : 'bg-zinc-100 text-zinc-700'}`}>
                    {u.role}
                  </span>
                </td>
                <td className={`${td} whitespace-nowrap`}>{u.createdAt ? formatDate(u.createdAt) : '–'}</td>
                <td className={`${td} font-mono text-xs text-[var(--muted)]`}>{u.id}</td>
              </tr>
            ))}
            {data.items.length === 0 && (
              <tr><td className={`${td} text-[var(--muted)]`} colSpan={5}>No users match.</td></tr>
            )}
          </tbody>
        </table>
      </Card>
      <Pagination page={data.page} limit={data.limit} total={data.total} params={{ search }} />
    </div>
  )
}
