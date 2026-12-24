import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { GitPullRequest, Plus, Search, Columns3, List, Clock3, RefreshCw, GitMerge, CircleDashed, CircleDot, SlidersHorizontal, ArrowUpRight, Flag, BookMarked, CircleCheck } from 'lucide-react'
import { stages, types, priorities } from '../shared/fields'
import { request } from './api'
import Editor from './Editor'
import './style.css'

const icons = [CircleDashed, CircleDot, GitPullRequest, GitMerge]
function age(date) {
  const minutes = Math.max(0, Math.floor((Date.now() - Date.parse(date))/60000))
  if (!minutes) return 'Just now'
  return minutes < 60 ? minutes+'m ago' : minutes < 1440 ? Math.floor(minutes/60)+'h ago' : Math.floor(minutes/1440)+'d ago'
}

function Card({ item, edit, move, busy }) {
  return <article draggable={!busy} onDragStart={event => event.dataTransfer.setData('text/plain', item._id)}>
    <a className="repo" href={item.url} target="_blank" rel="noreferrer" draggable="false">
      <BookMarked/><span>{item.repository}</span> #{item.number}<ArrowUpRight/>
    </a>
    <button className="title" onClick={()=>edit(item)} disabled={busy}>{item.title}</button>
    <div className="tags"><span className={item.type}>{item.type}</span>
      <span className={item.priority}><Flag/>{item.priority}</span></div>
    <footer><span title={new Date(item.updatedAt).toLocaleString()}><Clock3/>{age(item.updatedAt)}</span>
      <select aria-label={'Move '+item.title} disabled={busy} value={item.stage} onChange={e=>move(item,e.target.value)}>
        {stages.map(s=><option key={s}>{s}</option>)}
      </select></footer>
  </article>
}

function App() {
  const [items, setItems] = useState([])
  const [demo, setDemo] = useState(false)
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  const [editor, setEditor] = useState(null)
  const [list, setList] = useState(false)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('')
  const [drop, setDrop] = useState('')
  const [message, setMessage] = useState('')
  useEffect(()=>{load()}, [])
  useEffect(()=>{
    if (!message) return
    const timer = setTimeout(()=>setMessage(''), 2600)
    return ()=>clearTimeout(timer)
  },[message])

  function edit(value) { setError(''); setEditor(value) }
  function reset() { setQuery(''); setFilter('') }
  async function load() {
    setBusy(true)
    setError('')
    try {
      const result = await request()
      setItems(result.items)
      setDemo(result.demo)
    } catch { setError('Could not load contributions. Check the server and refresh.') }
    finally { setBusy(false) }
  }
  async function save(method, item, fields) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const updated = await request(method, item, fields)
      const rest = items.filter(other => other._id !== item._id)
      setItems(updated ? [updated, ...rest] : rest)
      if (editor) reset()
      setEditor(null)
      setMessage(updated ? 'Saved to ' + updated.stage : 'Contribution deleted')
    } catch (e) { setError(e.message) }
    finally { setBusy(false) }
  }
  function move(item, stage) {
    if (item && stage !== item.stage) save('PATCH', item, { stage })
  }
  const filtered = items.filter(item =>
    (!filter || [item.priority,item.type].includes(filter)) &&
    [item.title,item.key,item.notes].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  const merged = items.filter(i=>i.stage==='Merged').length

  return <>
    <nav><div className="wrap"><b><i><GitPullRequest/></i>Patchboard</b>
      {demo && <small>Demo · temporary data</small>}
      <button title="Refresh board" aria-label="Refresh board" disabled={busy} onClick={load}><RefreshCw/></button>
    </div></nav>
    <main className="wrap">
      <header className="intro"><div><h1>Contributions</h1>
        <p>{items.length-merged} open <em>·</em> {merged} merged <em>·</em> {new Set(items.map(i=>i.repository)).size} repositories</p></div>
        <button className="primary" disabled={busy} onClick={()=>edit({stage:'Saved'})}><Plus/> New contribution</button>
      </header>
      <div className="tools">
        <div className="switch">{[Columns3,List].map((Icon,index)=><button key={index} aria-pressed={list===!!index} onClick={()=>setList(!!index)}><Icon/>{index?'List':'Board'}</button>)}</div>
        <label className="search"><Search/><input type="search" placeholder="Search contributions…" aria-label="Search contributions" value={query} onChange={e=>setQuery(e.target.value)}/></label>
        <label className="filter"><SlidersHorizontal/><select aria-label="Filter" value={filter} onChange={e=>setFilter(e.target.value)}>
          <option value="">Filter</option><optgroup label="Priority">{priorities.map(v=><option key={v}>{v}</option>)}</optgroup>
          <optgroup label="Type">{types.map(v=><option key={v}>{v}</option>)}</optgroup>
        </select></label>
      </div>
      {error && !editor && <p role="alert">{error} <button onClick={load}>Refresh</button></p>}
      {!filtered.length && <div className="empty">{busy ? 'Loading…' : query || filter ? <>No matches. <button onClick={reset}>Clear filters</button></> : 'Add a GitHub issue or pull request to get started.'}</div>}
      <div className={list?'list':'board'} onDragEnd={()=>setDrop('')}>
        {stages.map((stage,index)=>{
          const StageIcon = icons[index]
          const cards = filtered.filter(i=>i.stage===stage)
          return <section key={stage} className={drop===stage?'over':''}
            onDragOver={event=>{event.preventDefault();setDrop(stage)}}
            onDrop={event=>{
              event.preventDefault()
              const id = event.dataTransfer.getData('text/plain')
              setDrop('')
              move(items.find(i=>i._id===id),stage)
            }}>
            <header><StageIcon/>{stage}<small>{cards.length}</small>
              <button aria-label={'Add to '+stage} disabled={busy} onClick={()=>edit({stage})}><Plus/></button>
            </header>
            {cards.map(item=><Card key={item._id} {...{item,edit,move,busy}}/>)}
            {!cards.length && <button className="placeholder" disabled={busy} onClick={()=>edit({stage})}><Plus/> Add contribution</button>}
          </section>
        })}
      </div>
    </main>
    {message && <div role="status"><CircleCheck/>{message}</div>}
    {editor && <Editor item={editor} close={()=>edit(null)} {...{save,busy,error}}/>}
  </>
}
createRoot(document.getElementById('root')).render(<App/>)
