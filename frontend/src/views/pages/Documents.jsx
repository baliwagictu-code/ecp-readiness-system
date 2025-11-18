import React, { useEffect, useMemo, useState } from 'react'
import { storage } from '../../services/storageServies'

const CATEGORIES = ['training_certificate','mov','portfolio','lesson_innovation']

export default function Documents(){
  const [items, setItems] = useState([])
  const [filter, setFilter] = useState({ year: 'all', category: 'all' })
  const [form, setForm] = useState({ id:'', name:'', category:'training_certificate', year: new Date().getFullYear().toString(), url:'', tags:'' })

  useEffect(()=>{ setItems(storage.get('documents', [])) }, [])

  const years = useMemo(()=>{
    const ys = new Set(items.map(i=>String(i.year)))
    ys.add(String(new Date().getFullYear()))
    return Array.from(ys).sort()
  }, [items])

  const filtered = useMemo(()=>items.filter(i => (filter.category==='all'||i.category===filter.category) && (filter.year==='all'||String(i.year)===String(filter.year))), [items, filter])

  const onChange = (e)=> setForm(prev=>({ ...prev, [e.target.name]: e.target.value }))

  const add = (e)=>{
    e.preventDefault()
    const id = crypto.randomUUID()
    const tags = form.tags.split(',').map(s=>s.trim()).filter(Boolean)
    const payload = { ...form, id, tags }
    const next = [payload, ...items]
    setItems(next)
    storage.set('documents', next)
    setForm(prev=>({ ...prev, name:'', url:'', tags:'' }))
  }

  const remove = (id)=>{
    const next = items.filter(i=>i.id!==id)
    setItems(next)
    storage.set('documents', next)
  }

  return (
    <div className="card-panel">
      <h2 style={{marginTop:0}}>Documents</h2>
      <p className="helper">Upload or link supporting documents. For now, use URL inputs or file references.</p>

      <form className="card-panel mt-2" onSubmit={add}>
        <div className="row">
          <div style={{flex:2,minWidth:220}}>
            <label className="helper">Name</label>
            <input name="name" className="input mt-1" value={form.name} onChange={onChange} />
          </div>
          <div style={{flex:1,minWidth:160}}>
            <label className="helper">Category</label>
            <select name="category" className="input mt-1" value={form.category} onChange={onChange}>
              {CATEGORIES.map(c=> <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div style={{flex:1,minWidth:120}}>
            <label className="helper">Year</label>
            <input name="year" className="input mt-1" value={form.year} onChange={onChange} />
          </div>
        </div>
        <div className="mt-2">
          <label className="helper">URL</label>
          <input name="url" className="input mt-1" placeholder="https://..." value={form.url} onChange={onChange} />
        </div>
        <div className="mt-2">
          <label className="helper">Tags (comma separated)</label>
          <input name="tags" className="input mt-1" value={form.tags} onChange={onChange} />
        </div>
        <button className="button mt-2">Add Document</button>
      </form>

      <div className="row mt-3" style={{alignItems:'center'}}>
        <div style={{flex:1}}>
          <label className="helper">Filter</label>
          <div className="row mt-1">
            <select className="input" value={filter.category} onChange={e=>setFilter(f=>({...f,category:e.target.value}))}>
              <option value="all">All Categories</option>
              {CATEGORIES.map(c=> <option key={c} value={c}>{c}</option>)}
            </select>
            <select className="input" value={filter.year} onChange={e=>setFilter(f=>({...f,year:e.target.value}))}>
              <option value="all">All Years</option>
              {years.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div className="mt-2" style={{display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(260px,1fr))', gap:'12px'}}>
        {filtered.map(d => (
          <div key={d.id} className="card-panel">
            <div className="helper" style={{textTransform:'uppercase',fontWeight:700}}>{d.category}</div>
            <h3 style={{marginTop:6}}>{d.name}</h3>
            <div className="helper">Year: {d.year}</div>
            {d.url && <a href={d.url} target="_blank" rel="noreferrer" className="button mt-2">Open</a>}
            {d.tags?.length ? (
              <div className="mt-1" style={{display:'flex',gap:6,flexWrap:'wrap'}}>
                {d.tags.map((t,i)=> <span key={i} className="helper" style={{border:'1px solid rgba(255,255,255,0.16)',borderRadius:8,padding:'2px 6px'}}>{t}</span>)}
              </div>
            ) : null}
            <button className="btn btn--ghost mt-2" onClick={()=>remove(d.id)}>Delete</button>
          </div>
        ))}
        {!filtered.length && <div className="helper">No documents.</div>}
      </div>
    </div>
  )
}
