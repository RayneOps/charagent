'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { KeyRound, Mail, User } from 'lucide-react'
import { api } from '@/lib/api'
import { Button, Input, Notice } from '@/components'
import { AuthShell } from '@/components/AuthShell'

export default function SignupPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const router = useRouter()

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const data = await api<{ access_token: string }>('/api/auth/register', {
        method: 'POST',
        json: { email, password, full_name: fullName },
      })
      localStorage.setItem('token', data.access_token)
      router.push('/dashboard')
    } catch (err: any) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Set up your AI communications workspace in a few minutes."
      footer={<>Already have an account? <Link href="/login" className="font-semibold text-primary">Sign in</Link></>}
    >
      {error && <Notice tone="error" className="mb-space-md">{error}</Notice>}
      <form onSubmit={handleSignup} className="space-y-space-md">
        <Input id="fullName" label="Full Name" autoComplete="name" iconLeft={<User />} value={fullName} onChange={e => setFullName(e.target.value)} required maxLength={120} />
        <Input id="email" label="Email" type="email" autoComplete="email" iconLeft={<Mail />} value={email} onChange={e => setEmail(e.target.value)} required />
        <Input id="password" label="Password" type="password" autoComplete="new-password" iconLeft={<KeyRound />} minLength={8} value={password} onChange={e => setPassword(e.target.value)} required
          hint="At least 8 characters." />
        <Button type="submit" size="lg" loading={busy} className="w-full">Create Account</Button>
      </form>
    </AuthShell>
  )
}
