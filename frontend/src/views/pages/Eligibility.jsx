import React, { useEffect, useMemo, useState } from 'react'
import { storage } from '../../services/storageServies'

const TARGETS = [
  'Teacher I -> Teacher II',
  'Teacher II -> Teacher III',
  'Teacher III -> Teacher IV',
]

const REQUIREMENTS = {
  'Teacher I -> Teacher II': { requiredHours: 12, requiredYears: 1, minRating: 3.5 },
  'Teacher II -> Teacher III': { requiredHours: 18, requiredYears: 2, minRating: 4.0 },
  'Teacher III -> Teacher IV': { requiredHours: 24, requiredYears: 3, minRating: 4.2 },
}

function mapRatingTo30(overall){
  if(!overall) return 0
  // Simple linear scale 5.0 -> 30, 3.0 -> 18
  const minSrc = 3.0, maxSrc = 5.0
  const minDst = 18, maxDst = 30
  const clamped = Math.max(minSrc, Math.min(maxSrc, overall))
  const t = (clamped - minSrc) / (maxSrc - minSrc)
  return Math.round(minDst + t * (maxDst - minDst))
}

export default function Eligibility(){
  const [target, setTarget] = useState(storage.get('eligibility:cachedTarget', TARGETS[0]))
  const profile = storage.get('profile', {})
  const achievements = storage.get('achievements', [])
  const ipcrf = storage.get('ipcrf', {})

  useEffect(()=>{ storage.set('eligibility:cachedTarget', target) }, [target])

  const totals = useMemo(()=>{
    const trainingHours = achievements.filter(a=>a.type==='training').reduce((s,a)=> s + (Number(a.hours)||0), 0)
    return { trainingHours }
  }, [achievements])

  const latestIPCRF = useMemo(()=>{
    const ys = Object.keys(ipcrf)
    if(!ys.length) return null
    const ly = ys.sort().at(-1)
    return ipcrf[ly]
  }, [ipcrf])

  // Placeholder for experience years; compute from profile.position history in the future
  const experienceYears = profile?.position ? 2 : 0

  const req = REQUIREMENTS[target]

  const educationPoints = 8 + 2 // placeholder 10
  const trainingPoints = Math.min(10, Math.floor((totals.trainingHours / req.requiredHours) * 10))
  const experiencePoints = Math.min(10, Math.floor((experienceYears / req.requiredYears) * 10))
  const performancePoints = mapRatingTo30(latestIPCRF?.overallRating)

  const missing = []
  if(totals.trainingHours < req.requiredHours) missing.push(`Training hours: need ${req.requiredHours - totals.trainingHours} more`)
  if(experienceYears < req.requiredYears) missing.push(`Experience: need ${req.requiredYears - experienceYears} more year(s)`) 
  if((latestIPCRF?.overallRating??0) < req.minRating) missing.push(`Performance: need overall rating ≥ ${req.minRating}`)

  let status = 'QUALIFIED'
  if(missing.length && missing.length <= 2) status = 'ALMOST QUALIFIED'
  if(missing.length > 2) status = 'NOT YET QUALIFIED'

  return (
    <div className="card-panel">
      <h2 style={{marginTop:0}}>Eligibility</h2>
      <p className="helper">Select your target position and review your readiness.</p>

      <div className="row mt-2">
        <div style={{minWidth:260}}>
          <label className="helper">Target Position</label>
          <select className="input mt-1" value={target} onChange={e=>setTarget(e.target.value)}>
            {TARGETS.map(t=> <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
      </div>

      <div className="row mt-3">
        <div className="card-panel" style={{flex:1}}>
          <h3 style={{marginTop:0}}>Education</h3>
          <div className="helper">Points: {educationPoints}/10</div>
          <div className="helper mt-1">Placeholder rule: degree + MA/MS units assumed satisfied.</div>
        </div>
        <div className="card-panel" style={{flex:1}}>
          <h3 style={{marginTop:0}}>Training</h3>
          <div className="helper">Required hours: {req.requiredHours}</div>
          <div className="helper">Your hours: {totals.trainingHours}</div>
          <div className="helper">Points: {trainingPoints}/10</div>
        </div>
        <div className="card-panel" style={{flex:1}}>
          <h3 style={{marginTop:0}}>Experience</h3>
          <div className="helper">Required years: {req.requiredYears}</div>
          <div className="helper">Your years: {experienceYears}</div>
          <div className="helper">Points: {experiencePoints}/10</div>
        </div>
        <div className="card-panel" style={{flex:1}}>
          <h3 style={{marginTop:0}}>Performance (IPCRF)</h3>
          <div className="helper">Latest overall: {latestIPCRF?.overallRating ?? 'N/A'}</div>
          <div className="helper">Points: {performancePoints}/30</div>
        </div>
      </div>

      <div className="card-panel mt-3" style={{borderColor:'rgba(255,255,255,0.2)'}}>
        <h3 style={{marginTop:0}}>System Output: {status}</h3>
        {missing.length ? (
          <ul className="helper">
            {missing.map((m,i)=> <li key={i}>{m}</li>)}
          </ul>
        ) : (
          <p className="helper">All core requirements met.</p>
        )}
      </div>
    </div>
  )
}
