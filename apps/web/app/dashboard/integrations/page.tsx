import Link from 'next/link'

export default function Connections(){
 return <article className="ca-panel space-y-5">
 <h1 className="text-3xl font-bold">WhatsApp Business</h1>
 <p className="font-bold text-amber-900">Activation closed · No live sends</p>
 <p>Prepare an eligible business account, a registered phone number and a Meta billing arrangement. Meta determines number eligibility and whether your existing app can stay connected.</p>
 <p>Only workspace owners may connect a number. Never share access tokens in chat.</p>
 <Link className="ca-action" href="/sample">Try a sample enquiry</Link></article>
}
