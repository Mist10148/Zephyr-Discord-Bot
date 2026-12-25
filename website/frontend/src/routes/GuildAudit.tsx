import { useInfiniteQuery } from '@tanstack/react-query'
import { ErrorNote } from '../components/ErrorNote'
import { Button, EmptyState, ListGroup, PageHeader, SectionHead, Skeleton } from '../components/ui'
import { actionLabel, payloadFacts, sourceLabel } from '../lib/activity'
import { api } from '../lib/api'
import { groupByDay, timeOfDay } from '../lib/audit-groups'
import { useGuildId } from '../lib/guild'
import { useGuildMeta } from '../lib/player'
import type { AuditEntry, AuditPage, GuildMeta } from '../types/api'

function Entry({ entry, meta }: { entry: AuditEntry; meta: GuildMeta | undefined }) {
  const facts = payloadFacts(entry.payload, meta)
  return <li className="row activity">
    <time className="muted tnum" dateTime={entry.created_at ?? undefined}>{timeOfDay(entry.created_at)}</time>
    <div className="row-text"><span className="row-label">{actionLabel(entry.action)}</span>{facts.length > 0 && <dl className="activity-facts">{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}</div>
    <span className="tag">{sourceLabel(entry.source)}</span>
  </li>
}

export function GuildAudit() {
  const guildId = useGuildId()
  const meta = useGuildMeta(guildId)
  const query = useInfiniteQuery({
    queryKey: ['audit', guildId],
    queryFn: ({ pageParam }) => api<AuditPage>(`/guilds/${guildId}/audit${pageParam ? `?before=${pageParam}` : ''}`),
    initialPageParam: 0,
    // 0 is "the first page" (no cursor); null from the server means no older rows.
    getNextPageParam: last => last.next_before ?? undefined,
  })
  // Grouped over the flattened list, not per page, so a day that straddles a
  // pagination boundary stays one group rather than two.
  const groups = groupByDay(query.data?.pages.flatMap(page => page.entries) ?? [])

  return <main className="page narrow">
    <PageHeader title="Activity" subtitle="What was changed in this server, and whether it was done here or in Discord." />
    {query.isPending && <Skeleton />}
    {query.error && !query.data && <ErrorNote error={query.error} onRetry={() => query.refetch()} />}
    {query.data && groups.length === 0 && <EmptyState icon="log" title="No activity yet">Changes to settings, alerts, music and AI show up here.</EmptyState>}
    {groups.map(group => <section key={group.key} aria-labelledby={`day-${group.key}`}><SectionHead id={`day-${group.key}`} title={group.date} /><ListGroup>{group.entries.map(entry => <Entry key={entry.id} entry={entry} meta={meta.data} />)}</ListGroup></section>)}
    {query.isFetchNextPageError && <ErrorNote error={query.error} />}
    {query.hasNextPage && <Button variant="secondary" disabled={query.isFetchingNextPage} onClick={() => query.fetchNextPage()}>{query.isFetchingNextPage ? 'Loading…' : 'Show older'}</Button>}
  </main>
}
