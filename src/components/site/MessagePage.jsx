import { Container, PageHero, Avatar, RichText, EmptyState } from '@/components/ui.jsx';
import { EditRecord, AddRecord } from '@/components/editor/RecordButtons.jsx';
import { cn } from '@/lib/utils.js';

export function MessagePage({ msg, resource, title, role }) {
  const align = msg?.imageAlign || 'left';
  return (
    <>
      <PageHero title={title} eyebrow="From the desk of" crumbs={[{ label: title }]} />
      <Container size="normal" className="py-14 md:py-20">
        <div className="mb-4 flex justify-end"><AddRecord resource={resource} label={msg ? undefined : `Add ${role.toLowerCase()} message`} className={msg ? 'hidden' : ''} /></div>
        {!msg ? <EmptyState title="Message coming soon" text={`The ${role.toLowerCase()}’s message has not been published yet.`} /> : (
          <article className={cn('relative rounded-3xl border border-slate-200 bg-white p-6 shadow-card sm:p-10', align === 'top' ? 'text-center' : 'grid gap-8 md:grid-cols-[260px_1fr]')}>
            <EditRecord resource={resource} id={msg.id} />
            <div className={cn(align === 'right' && 'md:order-2', align === 'top' && 'mx-auto')}>
              <Avatar src={msg.photo} name={msg.name} className={cn('w-56 object-cover shadow-lift', align === 'top' ? 'mx-auto h-64' : 'mx-auto h-72 md:mx-0')} />
              <p className={cn('mt-4 font-display text-xl font-bold text-navy-900', align !== 'top' && 'text-center md:text-left')}>{msg.name}</p>
              {msg.designation && <p className={cn('text-sm font-semibold uppercase tracking-wider text-gold-600', align !== 'top' && 'text-center md:text-left')}>{msg.designation}</p>}
            </div>
            <div className={cn(align === 'top' && 'mx-auto mt-8 max-w-3xl text-left')}>
              <span className="font-display text-6xl leading-none text-gold-400" aria-hidden>“</span>
              <RichText html={msg.message} />
            </div>
          </article>
        )}
      </Container>
    </>
  );
}
