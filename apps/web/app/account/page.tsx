'use client'
import {useEffect,useState} from 'react'
import {api} from '@/lib/api'
import {Logo} from '@/components/Logo'

export default function Account(){
 const [kind,choose]=useState('recover')
 const [token,save]=useState('')
 const [msg,report]=useState('')
 const [done,finish]=useState(false)
 useEffect(()=>{
  if(location.search==='?verify=1')report('Check your email for a verification link.')
  const [purpose,key]=location.hash.slice(1).split('/')
  if(['verify','invite','reset'].includes(purpose)&&key){
   choose(purpose);save(key);history.replaceState(null,'','/account')
  }
 },[])
 return <main className="mx-auto max-w-lg space-y-8 px-4 py-16"><Logo/>
 <section className="ca-panel space-y-5"><h1 className="text-2xl font-bold">Account access</h1>
 <p role="status">{msg}</p>
 {!done&&<form onSubmit={async e=>{
  e.preventDefault()
  const data=Object.fromEntries(new FormData(e.currentTarget))
  try{
   await api('/api/auth/'+(kind==='recover'?'recover':kind==='invite'?'join':'redeem/'+kind),{method:'POST',json:token?{token,...data}:data})
   report(kind==='recover'?'If eligible, you will receive an email shortly.':'Completed. You can continue to your workspace.')
   finish(true)
  }catch(err:any){report(err.message)}
 }}>
 {kind==='recover'&&<label>Account email<input name="email" type="email" required/></label>}
 {kind==='reset'&&<label>New password<input type="password" name="password" minLength={8} required/></label>}
 {kind==='invite'&&<p>Sign in as the invited user in another tab before accepting.</p>}
 <button className="ca-action">{({recover:'Request recovery link',invite:'Accept invitation',verify:'Verify email',reset:'Change password'} as Record<string,string>)[kind]}</button></form>}
 <a href="/login" className="underline">Sign in</a> · <a href="/dashboard" className="underline">Workspace</a></section></main>
}
