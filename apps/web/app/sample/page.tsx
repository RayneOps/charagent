'use client'
import { useEffect, useState } from 'react'
import { Logo } from '@/components/Logo'
import { api } from '@/lib/api'

const actions=['Confirm corrected date and Classic package','Prepare ₦300,000 quote','Approve revision 1','Record external quote','Set internal reminder','Simulate customer reply','Confirm booking','Record ₦100,000 deposit','Start another enquiry']
const money=(n:number)=>'₦'+(n/100).toLocaleString('en-NG')
type Sample={stage:string,enquiry:string,tentative:string,confirmed_date:string,evidence_fields:Record<string,string>,booked:number,collected:number,replies:string[],reminder:string|null}
export default function SamplePage(){
  const [step,setStep]=useState(0)
  const [sale,setSale]=useState<Sample|null>(null)
  const [failed,setFailed]=useState(false)
  const [previous,setPrevious]=useState(0)
  const [attempt,retry]=useState(0)
  useEffect(()=>{
    let active=true
    api<Sample>('/api/sample/'+step).then(x=>{if(active)setSale(x)}).catch(()=>{if(active)setFailed(true)})
    return ()=>{active=false}
  },[step,attempt])
  return <main className="mx-auto max-w-4xl px-4 pb-16 text-on-surface">
    <nav className="flex flex-wrap items-center justify-between gap-3 py-6"><Logo/><span>Synthetic demo · No live sends</span></nav>
    {failed?<button className="ca-action" onClick={()=>{setFailed(false);retry(attempt+1)}}>Could not load sample. Retry</button>:!sale?<p role="status">Loading sample…</p>:
    <div className="grid gap-4 md:grid-cols-2">
      <section className="ca-panel">
        <p className="mb-4 text-sm font-semibold text-primary">Sample contact 01 · Enquiry {previous+1}</p>
        <blockquote className="rounded-xl bg-indigo-50 p-4 text-lg">{sale.enquiry}</blockquote>
        <dl className="my-5">{Object.entries(sale.evidence_fields).map(([field,value])=><div key={field} className="flex justify-between gap-2 border-b py-2"><dt>{field}</dt><dd>“{value}”</dd></div>)}</dl>
        <p>Tentative date · {sale.tentative} (Lagos)</p>
        <p className="mt-4 rounded-xl bg-emerald-50 p-4"><strong>Suggested reply</strong><br/>Could you confirm the exact date and which package you prefer?</p>
        <p className="mt-4">Sample correction · {sale.confirmed_date}, Classic package</p>
        {sale.replies.map(r=><p key={r} className="mt-4 bg-indigo-50 p-4">{r}</p>)}
      </section>
      <section className="ca-panel space-y-5" aria-live="polite">
        <p>Step {step+1} of 9 · Owner review</p>
        <progress className="w-full accent-indigo-700" max={9} value={step+1}/>
        <h1 className="text-3xl font-bold">{sale.stage}</h1>
        {step>=1&&<p>Confirmed · {sale.confirmed_date} · Classic</p>}
        {step>=2&&<p>Revision 1 · 150 × ₦2,000 = ₦300,000<br/>{step===2?'Awaiting approval':step===3?'Approved, unsent':'Recorded externally'}</p>}
        {sale.reminder&&<p>Reminder · {new Date(sale.reminder).toLocaleString('en-GB',{timeZone:'Africa/Lagos'})} WAT</p>}
        {step>=6&&<p>Reply received · Reminder cancelled{step===6?' · Owner to respond':''}</p>}
        <div className="rounded-xl bg-indigo-950 p-4 text-white"><p>Booked {money(sale.booked)}</p><p>Collected {money(sale.collected)}</p></div>
        {previous>0&&<p>Previous bookings · {money(previous*30000000)} booked · {money(previous*10000000)} collected</p>}
        <button className="ca-action w-full" onClick={()=>{setSale(null);if(step===8)setPrevious(previous+1);setStep((step+1)%9)}}>{actions[step]}</button>
      </section>
    </div>}
  </main>
}
