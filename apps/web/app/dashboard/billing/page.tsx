'use client'
import {useEffect,useState} from 'react'
import {api,type Billing} from '@/lib/api'
import {useWorkspace} from '../workspace-context'

export default function BillingPage(){
 const {workspace,role}=useWorkspace()
 const [data,set]=useState<Billing|null>(null)
 const [history,record]=useState<{reference:string,created:string,status:string}[]>([])
 useEffect(()=>{
  let active=true
  record([])
  if(role==='OWNER')api('/api/billing/'+workspace.id+'/history').then(rows=>{if(active)record(rows)}).catch(e=>{if(active)warn(e.message)})
  return ()=>{active=false}
 },[workspace.id,role])
 const [error,warn]=useState('')
 useEffect(()=>{set(null);api('/api/billing/'+workspace.id).then(set).catch(e=>warn(e.message))},[workspace.id])
 return <div className="space-y-6"><h1 className="text-3xl font-bold">Billing</h1>
 <section className="ca-panel space-y-3">
 <h2 className="text-xl font-bold">Current allowance</h2>
 {error?<p role="alert">{error}</p>:data?<><p>{data.plan_name} · {data.status}</p>
 {data.paid_through&&<p>Paid through {new Date(data.paid_through+'Z').toLocaleString('en-GB',{timeZone:'Africa/Lagos'})} WAT</p>}
 {data.access==='grace'&&<p role="alert">Renewal failed. The three-day grace period has started. Ask the owner to check the billing arrangement and reconcile the existing payment reference.</p>}
 {data.access==='expired'&&<p role="alert">Paid access has expired. Outbound service is paused. Review the last payment before retrying. Records and exports remain available.</p>}
 <progress max={data.monthly_reply_limit} value={data.replies_used} className="w-full"/>
 <p>{data.replies_used} of {data.monthly_reply_limit} AI drafts used</p></>:<p>Loading…</p>}
 <p>Existing allowances stay in place until the owner explicitly changes them.</p></section>
 <section className="ca-panel space-y-3"><h2 className="text-xl font-bold">CharAgent Business</h2>
 <p className="text-3xl font-bold text-primary">₦25,000 / month</p>
 <p>Pilot price for one workspace, one WhatsApp number, three active seats including the owner, one assistant and 1,500 AI-generated replies. Meta charges are separate and require your own eligible billing arrangement.</p>
 <p>{role==='OWNER'?'Checkout is closed. No charge has been initiated.':'Only the owner can manage payments.'}</p>
 <p>Hosting and provider costs are unknown.</p></section>
 {role==='OWNER'&&<section className="ca-panel"><h2 className="text-xl font-bold">Checkout history</h2>
 {history.length?<table className="w-full text-left"><thead><tr><th>Reference</th><th>Status</th></tr></thead><tbody>{history.map(row=><tr key={row.reference}><td>{row.reference}</td><td>{row.status}</td></tr>)}</tbody></table>:<p>No checkout records.</p>}</section>}</div>
}
