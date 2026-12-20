'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { BookOpen, FileText, FileUp, Plus, Search } from 'lucide-react'
import { api, canAdmin, type KnowledgeDoc } from '@/lib/api'
import { formatDateTime, timeAgo } from '@/lib/format'
import { Badge, Button, Card, CardHeader, EmptyState, Input, Notice, PageHeader, Textarea } from '@/components'
import { useWorkspace } from '../workspace-context'

export default function KnowledgePage() {
  const { workspace, role } = useWorkspace()
  const admin = canAdmin(role)
  const [docs, setDocs] = useState<KnowledgeDoc[] | null>(null)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [editing,edit]=useState<KnowledgeDoc|null>(null)
  async function revise(d:KnowledgeDoc,next:KnowledgeDoc|null){
    setError('')
    if(!next&&!confirm('Delete this document?'))return
    try{
      const path='/api/knowledge/'+workspace.id+'/'+d.id
      if(next)await api(path,{method:'PUT',json:next})
      else await api(path+'?version='+d.version,{method:'DELETE'})
      edit(null);await load()
    }catch(err:any){setError(err.message)}
  }
  const [added, setAdded] = useState('')

  const load = useCallback(() => api<KnowledgeDoc[]>(`/api/knowledge/${workspace.id}`).then(setDocs), [workspace.id])
  useEffect(() => { load().catch(e => setError(e.message)) }, [load])

  const add = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setAdded('')
    setBusy(true)
    try {
      if(editing){
        await revise(editing,{...editing,title,content,published:true})
        return
      }
      await api(`/api/knowledge/${workspace.id}`, { method: 'POST', json: { title, content } })
      setAdded(title)
      setTitle('')
      setContent('')
      await load()
    } catch (err: any) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (docs ?? []).filter(d => !q || d.title.toLowerCase().includes(q) || d.content.toLowerCase().includes(q))
  }, [docs, query])

  const totalChars = (docs ?? []).reduce((s, d) => s + d.content.length, 0)

  return (
    <div className="space-y-space-lg">
      <PageHeader
        title="Business Knowledge"
        badges={<Badge variant="primary">{docs?.length ?? 0} documents</Badge>}
        subtitle="The AI answers only from these documents: products, prices, hours, policies, warranties and FAQs."
      />
      {error && <Notice tone="error">{error}</Notice>}

      <div className="grid gap-gutter xl:grid-cols-12">
        <div className="space-y-gutter xl:col-span-5">
          <Card>
            <CardHeader icon={<Plus />} title="Add knowledge" subtitle="Write it the way you would brief a new team member." />
            {!admin ? (
              <Notice tone="warning">Only owners and admins can add knowledge.</Notice>
            ) : (
              <form onSubmit={add} className="space-y-space-md">
                <Input id="title" label="Title" required maxLength={200} value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Pricing & packages" />
                <Textarea id="body" label="Content" required rows={9} charLimit={50000} value={content} onChange={e => setContent(e.target.value)}
                  placeholder={'Residential 5kW system: NGN 4,500,000 installed.\nWe install Monday to Saturday, 8am–5pm.\n5-year warranty on inverters.'}
                  hint="Be specific. Anything not written here, the assistant will not claim." />
                {added && <Notice tone="success">“{added}” added. New drafts will use it immediately.</Notice>}
                <Button type="submit" loading={busy} icon={<Plus className="h-4 w-4" />}>{editing?'Publish changes':'Add document'}</Button>
                {editing&&<><p>Previous version · {editing.title}</p><p>{editing.content}</p><Button type="button" onClick={()=>{edit(null);setTitle('');setContent('')}}>Cancel edit</Button></>}
              </form>
            )}
          </Card>
          <Card variant="tonal">
            <div className="flex items-start gap-3 opacity-80">
              <FileUp className="mt-0.5 h-5 w-5 shrink-0 text-on-surface-variant" />
              <div>
                <p className="flex items-center gap-2 font-label-lg text-label-lg font-semibold">File upload & URL import <Badge variant="draft" size="sm">Not available</Badge></p>
                <p className="mt-1 text-body-sm text-on-surface-variant">Only published text is available for drafts. Review legacy documents before publishing.</p>
              </div>
            </div>
          </Card>
        </div>

        <Card className="xl:col-span-7">
          <CardHeader icon={<BookOpen />} title="Knowledge vault"
            subtitle={docs ? `${docs.length} document${docs.length === 1 ? '' : 's'} · ${totalChars.toLocaleString()} characters` : 'Loading…'} />
          <div className="mb-space-md">
            <Input aria-label="Search knowledge" placeholder="Search titles and content" iconLeft={<Search />} value={query} onChange={e => setQuery(e.target.value)} />
          </div>
          {docs && docs.length === 0 ? (
            <EmptyState icon={<BookOpen />} title="No documents yet" description="Add your products, prices, opening hours and policies so replies are grounded in facts." />
          ) : (
            <div className="space-y-2">
              {visible.map(d => {
                const expanded = open === d.id
                return (
                  <div key={d.id} className="rounded-xl bg-surface-container-low p-space-md">
                    <button type="button" className="flex w-full items-start justify-between gap-3 text-left" onClick={() => setOpen(expanded ? null : d.id)} aria-expanded={expanded}>
                      <span className="flex min-w-0 items-start gap-3">
                        <FileText className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                        <span className="min-w-0">
                          <span className="block truncate font-label-lg text-label-lg font-semibold">{d.title}</span>
                          <span className="block text-body-sm text-on-surface-variant">{d.published?"Published":"Archived"} · v{d.version} · {d.content.length.toLocaleString()} chars · added {timeAgo(d.created_at)}</span>
                        </span>
                      </span>
                      <span className="shrink-0 text-body-sm text-primary">{expanded ? 'Hide' : 'View'}</span>
                    </button>
                    <p className={expanded ? 'mt-3 whitespace-pre-wrap text-body-md text-on-surface' : 'mt-2 line-clamp-2 text-body-sm text-on-surface-variant'}>{d.content}</p>
                    {expanded && admin && (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-outline-variant/40 pt-3">
                        <span className="text-body-sm text-on-surface-variant">Added {formatDateTime(d.created_at)}</span>
                        <div className="flex gap-2">
                          <Button size="sm" variant="secondary" onClick={()=>{edit(d);setTitle(d.title);setContent(d.content);window.scrollTo(0,0)}}>Edit</Button>
                          <Button size="sm" onClick={()=>revise(d,{...d,published:!d.published})}>{d.published?'Archive':'Publish'}</Button>
                          <Button size="sm" variant="danger" onClick={()=>revise(d,null)}>Delete</Button>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
              {docs && docs.length > 0 && visible.length === 0 && <p className="text-body-sm text-on-surface-variant">No documents match “{query}”.</p>}
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
