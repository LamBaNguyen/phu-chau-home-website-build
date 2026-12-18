import type { Metadata } from 'next'
import { AdminWorkspace } from '@/components/admin/admin-workspace'

export const metadata: Metadata = { title: 'Quản trị nội dung', robots: { index: false, follow: false } }

export default function AdminPage() {
  return <AdminWorkspace />
}
