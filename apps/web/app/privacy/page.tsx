import Link from 'next/link'
export default function Privacy(){
 return <main className="mx-auto max-w-2xl space-y-6 p-6"><Link href="/">CharAgent by RayneOps</Link>
 <h1 className="text-3xl font-bold">Privacy notice · Review draft</h1>
 <p>The sample uses synthetic data. Avoid entering customer information during evaluation. Workspace records can contain contact details, messages, service requests, team notes, quotes and payment references. They support enquiry handling, follow-up and reporting.</p>
 <p>Access depends on workspace membership. Sign-in requires a session cookie. The browser remembers the selected workspace. Operators must verify vendors, processing locations, access controls and international transfer arrangements before activation.</p>
 <p>Proposed defaults are 90 days for message content and 14 days for daily backups. Automated deletion is incomplete. Financial records need a separate approved retention schedule.</p>
 <p>Public launch is closed pending verified business identity, privacy contact, lawful bases, individual rights procedures and applicable Nigerian privacy review.</p></main>
}
