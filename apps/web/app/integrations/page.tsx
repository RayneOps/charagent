import { redirect } from 'next/navigation'

// Kept for existing links; the screen lives inside the authenticated dashboard shell.
export default function Page() {
  redirect('/dashboard/integrations')
}
