'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Mail, KeyRound } from 'lucide-react'
import { api } from '@/lib/api'
import { Button, Input, Notice } from '@/components'
import { AuthShell } from '@/components/AuthShell'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const router = useRouter()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await api('/api/auth/login', { method: 'POST', json: { email, password } })
      localStorage.removeItem('token')
      router.push('/dashboard')
    } catch (err: any) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to your RayneOps workspace."
      footer={<>Don&apos;t have an account? <Link href="/signup" className="font-semibold text-primary">Sign up</Link></>}
    >
      {error && <Notice tone="error" className="mb-space-md">{error}</Notice>}
      <form onSubmit={handleLogin} className="space-y-space-md">
        <Input id="email" label="Email" type="email" autoComplete="email" iconLeft={<Mail />} value={email} onChange={e => setEmail(e.target.value)} required />
        <Input id="password" label="Password" type="password" autoComplete="current-password" iconLeft={<KeyRound />} value={password} onChange={e => setPassword(e.target.value)} required />
        <Button type="submit" size="lg" loading={busy} className="w-full">Sign In</Button>
      </form>
      <Link href="/account" className="underline">Recover account</Link>
    </AuthShell>
  )
}
