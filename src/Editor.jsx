import React, { useEffect, useRef, useState } from 'react'
import { ExternalLink, Trash2, X } from 'lucide-react'
import { types, priorities, stages, parseLink } from '../shared/fields'

function Choice({ name, values, initial }) {
  return <label>{name}<select name={name.toLowerCase()} defaultValue={initial}>
    {values.map(v => <option key={v}>{v}</option>)}
  </select></label>
}

export default function Editor({ item, close, save, busy, error }) {
  const dialog = useRef()
  const [confirm, setConfirm] = useState(false)
  const [invalid, setInvalid] = useState('')
  useEffect(() => { dialog.current.showModal() }, [])
  function submit(event) {
    event.preventDefault()
    if (confirm) return save('DELETE', item, {})
    const data = Object.fromEntries(new FormData(event.target))
    if (!data.title.trim()) return setInvalid('Enter a title.')
    if (!parseLink(data.url)) return setInvalid('Use https://github.com/owner/repo/issues/123 or a pull request link.')
    setInvalid('')
    save(item._id ? 'PATCH' : 'POST', item, data)
  }
  return <dialog ref={dialog} aria-labelledby="heading" onCancel={e => busy ? e.preventDefault() : close()}>
    <form onSubmit={submit}>
      <header><h2 id="heading">{confirm ? 'Delete contribution?' : item._id ? 'Edit contribution' : 'New contribution'}</h2>
        <button type="button" disabled={busy} aria-label="Close" onClick={close}><X/></button></header>
      {confirm && <p>Remove “{item.title}” from Patchboard? This can’t be undone. GitHub will be unchanged.</p>}
      <fieldset hidden={confirm} disabled={confirm || busy}>
        <label>Title<input name="title" defaultValue={item.title} required maxLength="120" placeholder="What are you working on?"/></label>
        <label>GitHub issue or pull request<input name="url" required type="url" defaultValue={item.url} maxLength="500" placeholder="https://github.com/owner/repo/issues/123"/></label>
        <div className="choices"><Choice name="Stage" values={stages} initial={item.stage}/>
          <Choice name="Type" values={types} initial={item.type}/>
          <Choice name="Priority" values={priorities} initial={item.priority || 'Medium'}/></div>
        <label>Notes<textarea name="notes" rows="4" defaultValue={item.notes} maxLength="2000" placeholder="Next steps, blockers, review feedback…"/></label>
        {item._id && <a target="_blank" rel="noreferrer" href={item.url}>Open on GitHub <ExternalLink/></a>}
      </fieldset>
      {(invalid || error) && <p role="alert">{invalid || error}</p>}
      <footer>{item._id && !confirm && <button className="remove" type="button" disabled={busy} onClick={()=>{setConfirm(true);setInvalid('')}}><Trash2/> Delete</button>}
        <button type="button" disabled={busy} onClick={confirm ? ()=>setConfirm(false) : close}>Cancel</button>
        <button disabled={busy} className={confirm ? 'danger' : 'primary'}>{busy ? 'Saving…' : confirm ? 'Delete card' : item._id ? 'Save changes' : 'Add contribution'}</button>
      </footer>
    </form>
  </dialog>
}
