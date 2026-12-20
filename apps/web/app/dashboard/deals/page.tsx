'use client'
import {useEffect,useState} from 'react'
import {useWorkspace} from '../workspace-context'
import {api} from '@/lib/api'

type Deal={id:string,version:number,contact:string,enquiry:string,stage:string,waiting:boolean,paused:boolean,
 service?:string,location?:string,day?:string,guests?:number,package?:string,reminder:string|null,booked:number,collected:number,
 quotes:{revision:number,total:number,expiry:string}[],approved:number|null,replies:string[],notes:string[],payments:{reference:string,amount:number}[]}
const money=(n:number)=>'₦'+(n/100).toLocaleString('en-NG')
const local=(iso:string)=>new Date(iso).toLocaleString('en-GB',{timeZone:'Africa/Lagos'})
export default function Deals(){
 const {workspace,role}=useWorkspace()
 return <Ledger key={workspace.id} path={'/api/sales/'+workspace.id} role={role}/>
}
function Ledger({path,role}:{path:string,role?:string}){
 const [rows,set]=useState<Deal[]>([])
 const [selected,select]=useState('')
 const [error,warn]=useState('')
 const [busy,wait]=useState(false)
 const [filter,show]=useState('All')
 const [search,find]=useState('')
 const d=rows.find(x=>x.id===selected)
 const q=d?.quotes?.at(-1)
 const can=role==='OWNER'||role==='ADMIN'||role==='AGENT'
 async function load(){
  try{set(await api(path));warn('')}catch(e:any){warn(e.message)}
 }
 useEffect(()=>{load();const queue=new URLSearchParams(location.search).get('queue');if(queue&&Object.hasOwn(groups,queue))show(queue)},[path])
 async function change(action:string,fields:Record<string,unknown>={}){
  if(busy)return
  wait(true)
  try{
   const result:Deal=await api(action==='new'?path:path+'/'+selected,{method:'POST',json:action==='new'?fields:{action,version:d?.version,...fields}})
   set(prev=>[result,...prev.filter(x=>x.id!==result.id)])
   select(result.id);warn('')
  }catch(e:any){warn(e.message)}finally{wait(false)}
 }
 const groups:Record<string,(x:Deal)=>boolean>={
  'All':()=>true,'Waiting for us':x=>x.waiting,'Ready to quote':x=>x.stage==='Ready to quote',
  'Follow up today':x=>!!x.reminder&&local(x.reminder).slice(0,10)===local(new Date().toISOString()).slice(0,10),
  'Overdue':x=>!!x.reminder&&Date.parse(x.reminder)<Date.now(),'Needs a human':x=>x.paused&&x.waiting}
 const list=rows.filter(groups[filter]).filter(x=>x.contact.toLowerCase().includes(search.toLowerCase()))
 const closed=d&&['Won','Lost'].includes(d.stage)
 function form(action:string,label:string,fields:string[]){
  return <form className="border-t py-4" onSubmit={e=>{
    e.preventDefault()
    const values:Record<string,any>=Object.fromEntries(new FormData(e.currentTarget))
    if(values.guests)values.guests=Number(values.guests)
    if(values.due)values.due+=':00+01:00'
    if(values.amount)values.amount=Number(values.amount)*100
    if(action==='revise'){
     const {description,quantity,price,discount,day}=values
     return void change(action,{lines:[{description,quantity:Number(quantity),kobo:Number(price)*100}],discount:Number(discount)*100,day})
    }
    if(action==='external')values.revision=q?.revision
    void change(action,values)
  }}>
  {fields.map(name=><label key={name} className="block capitalize">{name==='day'?(action==='revise'?'Expiry':action==='payment'?'Payment date':'Event date'):name==='due'?'Due (WAT)':name}
    {['price','amount','discount'].includes(name)&&' (₦)'}
    <input required name={name} type={name==='day'?'date':name==='due'?'datetime-local':['amount','guests','price','quantity','discount'].includes(name)?'number':'text'}
     defaultValue={name==='discount'?0:action==='details'?String(d?.[name as keyof Deal]??''):''}/></label>)}
   <button className="ca-action">{label}</button></form>
 }
 return <div className="space-y-5">
  <h1 className="text-3xl font-bold">Deals</h1>
  <p>Manual WhatsApp records · No messages sent · Lagos time</p>
  <p>Booked {money(rows.reduce((n,x)=>n+x.booked,0))} · Collected {money(rows.reduce((n,x)=>n+x.collected,0))}</p>
  {(role==='OWNER'||role==='ADMIN')&&<a href={path+'/export.csv'} className="underline">Export deals CSV</a>}
  {error&&<p role="alert">{error} <button className="underline" onClick={load}>Reload</button></p>}
  <div className="grid gap-4 lg:grid-cols-[1fr_2fr]">
   <aside className={'ca-panel '+(d?'hidden lg:block':'')}>
    <input aria-label="Find contact" placeholder="Find contact" value={search} onChange={e=>find(e.target.value)}/>
    <select aria-label="Queue" value={filter} onChange={e=>show(e.target.value)}>{Object.keys(groups).map(k=><option key={k}>{k}</option>)}</select>
    {list.map(x=><button key={x.id} className="block w-full border-b py-4 text-left" onClick={()=>select(x.id)}><strong>{x.contact}</strong><br/>{x.stage}{x.reminder&&' · '+local(x.reminder)}</button>)}
    {!list.length&&<p>No matching deals</p>}
    {can&&<button className="ca-action mt-4" onClick={()=>select('')}>New enquiry</button>}
   </aside>
   <section className="ca-panel">
    {d&&<button className="mb-4 underline lg:hidden" onClick={()=>select('')}>All enquiries</button>}
    {!d?can&&form('new','Record enquiry',['contact','enquiry']):<fieldset key={d.id+d.version} disabled={busy} className="min-w-0 space-y-4">
     <h2 className="text-2xl font-bold">{d.contact} · {d.stage}</h2>
     <p>{d.enquiry}</p>
     {d.replies?.map((x,i)=><p key={i}>{x}</p>)}
     {d.notes?.map((x,i)=><p key={i}>Private · {x}</p>)}
     {d.quotes?.map(x=><p key={x.revision}>Revision {x.revision} · {money(x.total)} · Expires {x.expiry}</p>)}
     {d.payments?.map((x,i)=><p key={i}>{x.reference} · {money(x.amount)}</p>)}
     {can&&!closed&&<>
      <details open={!d.service}><summary>Event details · {d.service} {d.day}</summary>{form('details','Confirm details',['service','day','location','guests','package'])}</details>
      {['Ready to quote','Quoted'].includes(d.stage)&&<details><summary>Prepare quote</summary>{form('revise','Save revision',['description','quantity','price','discount','day'])}</details>}
      {q&&d.stage==='Ready to quote'&&(q.revision===d.approved?form('external','Record quoted externally',['reference']):<button className="ca-action" onClick={()=>change('approve',{revision:q.revision})}>Approve revision {q.revision} · {money(q.total)}</button>)}
      {d.reminder&&<p>{local(d.reminder)} <button onClick={()=>change('complete')}>Complete</button> · <button onClick={()=>change('cancel')}>Cancel</button></p>}
      <details><summary>Internal reminder</summary>{form('remind','Schedule or reschedule',['due'])}</details>
      <details><summary>Record customer reply</summary>{form('reply','Record reply',['text'])}</details>
      <details><summary>Private note</summary>{form('note','Save note',['text'])}</details>
      {d.stage==='Quoted'&&<details><summary>Win reason</summary>{form('win','Confirm booking',['text'])}</details>}
      <details><summary>Loss reason</summary>{form('lose','Mark lost',['text'])}</details>
     </>}
     {can&&d.stage==='Won'&&<>{form('payment','Confirm payment',['amount','reference','day'])}{form('reverse','Reverse payment with reason',['reference','text'])}</>}
    </fieldset>}
   </section>
  </div>
 </div>
}
