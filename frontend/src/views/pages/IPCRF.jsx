import React, { useEffect, useMemo, useState } from 'react'
import { storage } from '../../services/storageServies'

export default function IPCRF(){
  const [entries, setEntries] = useState({}) // year -> entry
  const [form, setForm] = useState({ year: new Date().getFullYear().toString(), overallRating: '', rater:'', ratee:'', ppstIndicators:'[]', rawFileRef:'' })

  useEffect(()=>{ setEntries(storage.get('ipcrf', {})) }, [])

  const years = useMemo(()=> Object.keys(entries).sort(), [entries])

  const onChange = (e)=> setForm(prev=>({ ...prev, [e.target.name]: e.target.value }))

  const add = (e)=>{
    e.preventDefault()
    let ppst
    try{ ppst = JSON.parse(form.ppstIndicators || '[]') }catch{ ppst = [] }
    const payload = {
      year: form.year,
      overallRating: Number(form.overallRating),
      rater: form.rater,
      ratee: form.ratee,
      ppstIndicators: Array.isArray(ppst) ? ppst : [],
      rawFileRef: form.rawFileRef || undefined,
    }
    const next = { ...entries, [payload.year]: payload }
    setEntries(next)
    storage.set('ipcrf', next)
    setForm(prev => ({ ...prev, overallRating:'', rater:'', ratee:'', rawFileRef:'' }))
  }

  const latest = useMemo(()=>{
    const ys = Object.keys(entries)
    if(!ys.length) return null
    const ly = ys.sort().at(-1)
    return entries[ly]
  }, [entries])

  return (
    <div className="card-panel">
      <h2 style={{marginTop:0}}>IPCRF</h2>
      <p className="helper">Upload your IPCRF per year. Paste PPST indicators as JSON array for now.</p>

      <form className="card-panel mt-2" onSubmit={add}>
        <div className="row">
          <div style={{flex:1,minWidth:120}}>
            <label className="helper">Year</label>
            <input name="year" className="input mt-1" value={form.year} onChange={onChange} />
          </div>
          <div style={{flex:1,minWidth:160}}>
            <label className="helper">Overall Rating</label>
            <input name="overallRating" className="input mt-1" type="number" step="0.01" value={form.overallRating} onChange={onChange} />
          </div>
          <div style={{flex:1,minWidth:200}}>
            <label className="helper">Rater</label>
            <input name="rater" className="input mt-1" value={form.rater} onChange={onChange} />
          </div>
          <div style={{flex:1,minWidth:200}}>
            <label className="helper">Ratee</label>
            <input name="ratee" className="input mt-1" value={form.ratee} onChange={onChange} />
          </div>
        </div>
        <div className="mt-2">
          <label className="helper">PPST Indicators (JSON)</label>
          <textarea name="ppstIndicators" className="input mt-1" rows={4} value={form.ppstIndicators} onChange={onChange} placeholder='[{"domain":"1","strand":"1","indicator":"...","rating":4}]' />
        </div>
        <div className="mt-2">
          <label className="helper">Raw File Reference (optional)</label>
          <input name="rawFileRef" className="input mt-1" placeholder="e.g., file name or link" value={form.rawFileRef} onChange={onChange} />
        </div>
        <button className="button mt-2">Save IPCRF</button>
      </form>

      <div className="mt-3">
        <h3 style={{marginTop:0}}>Entries</h3>
        {!years.length && <div className="helper">No entries.</div>}
        <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(260px,1fr))', gap:'12px'}}>
          {years.map(y => {
            const e = entries[y]
            return (
              <div key={y} className="card-panel">
                <div className="helper">Year</div>
                <h3 style={{marginTop:6}}>{y}</h3>
                <div className="helper">Overall rating: {e.overallRating}</div>
                <div className="helper">Rater: {e.rater}</div>
                <div className="helper">Ratee: {e.ratee}</div>
                <div className="helper mt-1">PPST indicators: {e.ppstIndicators?.length || 0}</div>
              </div>
            )
          })}
        </div>
      </div>

      {latest && (
        <div className="card-panel mt-3">
          <h3 style={{marginTop:0}}>Latest rating</h3>
          <div className="helper">Year: {latest.year} | Overall: {latest.overallRating}</div>
        </div>
      )}
    </div>
  )
}
