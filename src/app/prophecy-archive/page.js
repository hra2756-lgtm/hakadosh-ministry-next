import {AccuracyCharts} from '../../lib/prophecy-accuracy'
import {fulfillmentOptions, prophecyMetrics, workflowSlices} from '../../lib/prophecy-metrics.mjs'
import {ProphecyMessage} from '../components/prophecy-message'
import {PanelArt} from '../components/panel-art'
import Link from 'next/link'

import { getLanguage } from '../../lib/language'
import { archiveFilters, archiveByYear, archiveText, recordTags, prophecyTypes, statuses, label } from '../../lib/prophecy-archive.mjs'
import styles from './page.module.css'
import {readArchive, workflowStatuses} from '../../lib/prophecy-data.mjs'

export const metadata = { title: 'Prophecy Archive | Hakadosh Ministry', robots: { index: false, follow: false } }

function ArchiveRecord({ record: r, language, text: t, selected }) {
  const date = value => Number.isFinite(Date.parse(value)) ? new Intl.DateTimeFormat(language === 'es' ? 'es-MX' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric', ...(value.includes('T')?{hour:'2-digit',minute:'2-digit'}:{}), timeZone: 'UTC' }).format(new Date(value))+(value.includes('T')?' UTC':'') : '—'
  const bilingual=(en,es)=>language==='es'?es:en
  const sourceList=items=>items?.length ? <ul>{items.map((s,i)=><li key={i}><a href={s.links?.[language]||s.url} target="_blank" rel="noopener noreferrer">{label(s.title,language)||s.url} ↗</a><p>{s.publisher}{s.publishedAt?' · '+date(s.publishedAt):''}</p><p>{label(s.context,language)}</p></li>)}</ul> : <p>{t.noEvidence}</p>
  return <details data-gold-glow data-frame="archive" data-workflow={r.workflow} className={styles.record} id={`entry-${r.id}`} open={selected===r.id}>
    <summary className={styles.row}>
      <PanelArt />
      <div className={styles.description}>
        <h3>{label(r.title, language)}</h3>
        <div className={styles.tags}><span>{label(prophecyTypes[r.type], language)}</span>{recordTags(r).map(tag=><span key={tag.key}>#{tag[language]}</span>)}</div>
      </div>
      <div className={styles.date}><small>{t.day}</small><time dateTime={r.sharedAt}>{date(r.sharedAt)}</time></div>
      <p className={styles.excerpt}><small>{t.prophecy}</small>{label(r.description, language)}</p>
      <div className={styles.count}><small>{t.followUp}</small><strong>{String(r.updates).padStart(2, '0')}</strong><span>{t.updateCount}</span></div>
      <div className={styles.result}><small>{t.status}</small><span className={styles.status}><i aria-hidden="true" />{label(workflowStatuses[r.workflow]||statuses[r.status], language)}</span></div>
      <div className={styles.count}><small>{t.evidence}</small><strong>{String(r.evidence).padStart(2, '0')}</strong><span>{t.linkCount}</span></div>
      <span className={styles.expand}><span className={styles.openLabel}>{t.expand}</span><span className={styles.closeLabel}>{t.close}</span><b aria-hidden="true">+</b></span>
    </summary>
    <div className={styles.recordBody}>
      <section className={styles.original}>
        <p className={styles.sectionLabel}>01 / {t.original}</p>
        <h4>{t.prophecy}</h4>{r.messageBlocks?<div className={styles.richMessage}><ProphecyMessage blocks={label(r.messageBlocks,language)}/></div>:<p className={styles.message}>{label(r.message,language)}</p>}
        {r.createdAt&&<p>{bilingual('Created','Creada')}: {date(r.createdAt)}</p>}
        {r.receivedAt&&<p>{bilingual('Received','Recibida')}: {date(r.receivedAt)}</p>}
        <h4 className={styles.sourceTitle}>{t.source}</h4>{sourceList(r.originalSources)}
        {r.relatedPosts?.length>0&&<><h4>{bilingual('Related blog posts','Publicaciones relacionadas')}</h4><ul>{r.relatedPosts.map(post=><li key={post.id}><Link href={`/blog/${post.slug}`}>{label(post.title,language)} ↗</Link></li>)}</ul></>}
        {r.linked?.length>0&&<><h4>{bilingual('Linked entries','Profecías relacionadas')}</h4><ul>{r.linked.map(other=><li key={other.id}><Link href={`/prophecy-archive?entry=${encodeURIComponent(other.id)}#entry-${other.id}`}>{label(other.title,language)} ↗</Link></li>)}</ul></>}
      </section>
      <section className={styles.timeline}>
        <p className={styles.sectionLabel}>02 / {t.followUp}</p>
        {r.followUps?.length ? <ol>{r.followUps.map((u,i)=><li key={i}><time dateTime={u.date}>{date(u.date)}</time><p className={styles.message}>{label(u.note,language)}</p>{u.sources.length>0&&sourceList(u.sources)}</li>)}</ol> : <p>{t.noUpdates}</p>}
      </section>
      <section className={styles.assessment}>
        <p className={styles.sectionLabel}>03 / {t.results}</p>
        {r.workflow==='closed'&&<p>{language==='es'?'Resultado final':'Final outcome'}: {fulfillmentOptions[r.fulfillment]?label(fulfillmentOptions[r.fulfillment],language):(language==='es'?'Sin evaluar':'Not assessed')}</p>}
        <h4>{label(statuses[r.status], language)}</h4><p className={styles.message}>{label(r.result,language)}</p>
        {r.reviewedAt&&<p>{t.updated}: {date(r.reviewedAt)}</p>}
        <div className={styles.evidence}><p className={styles.sectionLabel}>{t.evidence}</p>
          {sourceList(r.evidenceLinks)}
        </div>
        <p className={styles.evidenceNote}>{t.evidenceNote}</p>
      </section>
    </div>
  </details>
}

export default async function ProphecyArchivePage({ searchParams }) {


  const { language } = await getLanguage()
  const params=await searchParams
  const data=await readArchive()
  const allRecords=data.records
  const metrics = data.ok ? prophecyMetrics(allRecords) : null
  const availableTopics=new Map(allRecords.flatMap(r=>recordTags(r).map(tag=>[tag.key,tag[language]])))
  const t = archiveText[language], filters = {...archiveFilters(params),group:'timeline'}
  const {choices: years, entries: records} = archiveByYear(allRecords, filters)
  const href = patch => '/prophecy-archive?' + new URLSearchParams(Object.entries({...filters, ...patch}).filter(([,v]) => v)).toString()
  const fields = [t.description, t.day, t.prophecy, t.followUp, t.status, t.evidence]
  return <div className={styles.archive} data-archive>
    <script src="/prophecy-archive.js" defer />
    <p className="content-eyebrow">{t.eyebrow}</p>
    <header className={styles.hero} data-gold-glow data-frame="archive">
      <PanelArt />
      <h1>{t.title} <em>{t.titleAccent}</em></h1>
      <p className={styles.intro}>{t.intro}</p>
      <nav className={styles.scriptureLinks} aria-label={language==='es'?'Escrituras para discernir':'Scriptures for discernment'}>
        {[language==='es'?'1 Juan 4:1–3':'1 John 4:1–3',t.reference,language==='es'?'Mateo 7:16–20':'Matthew 7:16–20'].map(reference=><Link key={reference} className={styles.heroReference} href={'/gospel/open?'+new URLSearchParams({lang:language,q:reference})}><span>{reference}</span><span aria-hidden="true">↗</span></Link>)}
      </nav>
    </header>
    {!data.ok&&<p role="alert">{language==='es'?'No se pudo conectar con Sanity. Inténtalo de nuevo.':'Could not load Sanity records. Please try again.'}</p>}

    <section data-gold-glow data-frame="archive" data-accuracy data-workflow={filters.workflow || undefined}
      className={styles.discovery} aria-label={t.search}>
      <PanelArt />
      <nav className={styles.topics} aria-label={t.byTopic}>
        <Link href={href({topic:''})} aria-current={!filters.topic ? 'true' : undefined}>{t.allTopics}<span>{allRecords.length}</span></Link>
        {[...availableTopics].map(([key,value])=><Link key={key} href={href({topic:key})} aria-current={filters.topic===key ? 'true':undefined}>{value}<span>{allRecords.filter(r=>recordTags(r).some(tag=>tag.key===key)).length}</span></Link>)}
      </nav>
      <div className={styles.tools}>
        {metrics && <nav className={styles.workflows} aria-label={t.status}>
          {workflowSlices(metrics, language).map(({key, label, count}) => {
            const selected = filters.workflow === key
            return <Link key={key} id={`archive-status-${key}`} data-workflow-link={key}
              href={href({workflow: selected ? '' : key})} aria-current={selected ? 'true' : undefined}>
              <span>{label}</span> <strong>{count}</strong>
            </Link>
          })}
        </nav>}
        <details className={styles.filters} data-archive-search>
          <summary aria-label={metrics ? t.searchAndAccuracy : t.search}>
            <h2 id="archive-search-title">{t.search}<span aria-hidden="true" /></h2>
          </summary>
          <form id="archive-filters" action="/prophecy-archive" role="search">
            <input type="hidden" name="topic" value={filters.topic}/>
            {filters.year && <input type="hidden" name="year" value={filters.year}/>}
            <div className={styles.search}><div><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/></svg><input id="archive-q" aria-labelledby="archive-search-title" name="q" type="search" maxLength={180} defaultValue={filters.q} placeholder={t.placeholder}/><button type="submit">{t.apply} <span aria-hidden="true">↗</span></button></div></div>
            <div className={styles.filterGrid}>
              <label>{t.type}<select name="type" defaultValue={filters.type}><option value="">{t.allTypes}</option>{Object.entries(prophecyTypes).map(([key,value])=><option key={key} value={key}>{label(value,language)}</option>)}</select></label>
              <label>{t.status}<select name="workflow" defaultValue={filters.workflow}><option value="">{t.allStatuses}</option>{Object.entries(workflowStatuses).map(([key,value])=><option key={key} value={key}>{label(value,language)}</option>)}</select></label>
              <label>{t.results}<select name="status" defaultValue={filters.status}><option value="">{t.allStatuses}</option>{Object.entries(statuses).map(([key,value])=><option key={key} value={key}>{label(value,language)}</option>)}</select></label>
              <label>{t.from}<input type="date" name="from" defaultValue={filters.from}/></label>
              <label>{t.to}<input type="date" name="to" defaultValue={filters.to}/></label>
            </div>
            <div className={styles.filterBottom}>
              <Link href="/prophecy-archive">{t.clear} ↺</Link>
            </div>
          </form>
          {metrics && <section className={styles.accuracy} aria-labelledby="accuracy-title">
            <h2 id="accuracy-title">{t.accuracy}</h2>
            <p>{t.accuracyScope}</p>
            <AccuracyCharts metrics={metrics} language={language} />
          </section>}
        </details>
      </div>
    </section>
    <div className={styles.entriesHeader}>
      <h2 className={styles.entriesTitle}>{language==='es'?'Entradas de profecías':'Prophecy Entries'}</h2>
      <nav className={styles.years} data-archive-years aria-label={t.year}>
        {years.map(({year, count}) => <Link key={year} id={`archive-year-${year || 'all'}`}
          href={href({year})} aria-current={filters.year === year ? 'true' : undefined}>
          <span>{year || t.allYears}</span> <span className={styles.yearCount}>{count}</span>
        </Link>)}
      </nav>
    </div>
    <div className={styles.resultsBar}>
      <p><strong>{String(records.length).padStart(2,'0')}</strong> {t.showing}</p>
      <select id="archive-sort" form="archive-filters" name="sort" aria-label={t.sort} defaultValue={filters.sort}>
        <option value="newest">↓ {t.newest}</option>
        <option value="oldest">↑ {t.oldest}</option>
      </select>
    </div>
    {filters.from && filters.to && filters.from > filters.to && <p role="alert" data-gold-glow className={styles.empty}>{t.dateError}</p>}
    {!records.length ? <div data-gold-glow className={styles.empty}><h2>{t.empty}</h2><p>{t.emptyHelp}</p><Link href="/prophecy-archive">{t.clear} →</Link></div> : <section className={styles.group} data-workflow-filter={filters.workflow || undefined}>
      <div className={styles.columns} aria-hidden="true">{fields.map(field=><span key={field}>{field}</span>)}<span/></div>
      {records.map(record=><ArchiveRecord key={record.id} record={record} language={language} text={t} selected={params.entry}/>)}
    </section>}
  </div>
}
