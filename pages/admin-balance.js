import { useState } from 'react'
import Head from 'next/head'

const PACKS = [
  { key: 'mini',     label: 'Mini Pack — 2,500 credits (NPR 199)' },
  { key: 'starter',  label: 'Starter Pack — 8,000 credits (NPR 499)' },
  { key: 'creator',  label: 'Creator Pack — 20,000 credits (NPR 999)' },
  { key: 'founders', label: "Founders' Lifetime Pack — 50,000 credits (NPR 2,500) + music bonus" },
  { key: 'custom',   label: 'Custom credits' },
]

export default function AdminBalance() {
  const [password, setPassword] = useState('')
  const [email, setEmail] = useState('')
  const [pack, setPack] = useState('starter')
  const [plan, setPlan] = useState('')
  const [custom, setCustom] = useState('')
  // Verified payment (sent to GA as payment_confirmed only after credits are added)
  const [payType, setPayType] = useState('paid')
  const [payMethod, setPayMethod] = useState('esewa')
  const [payCurrency, setPayCurrency] = useState('NPR')
  const [payAmount, setPayAmount] = useState('499')
  const [payTxId, setPayTxId] = useState('')
  const PACK_NPR = { mini: '199', starter: '499', creator: '999', founders: '2500' }
  const [status, setStatus] = useState('idle')
  const [result, setResult] = useState(null)
  function handleSort(column) {
  if (sortColumn === column) {
    setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
  } else {
    setSortColumn(column)
    setSortDirection('desc')
  }
}
  async function fetchChatLog() {
    setChatLoading(true); setChatError(null)
    try {
      const res = await fetch('/api/admin-chat-log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminPassword: password })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed')
      setChatItems(data.items)
    } catch (e) {
      setChatError(e.message)
    }
    setChatLoading(false)
  }
  async function fetchLeads() {
  setLeadsLoading(true)
  try {
    const res = await fetch('/api/admin-demo-leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ adminPassword: password })
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error)
    setLeads(data.leads)
  } catch (e) {
    console.error(e)
  }
  setLeadsLoading(false)
}
  async function saveCustomerNotes() {
  setEditSaving(true)
  setEditMessage(null)
  try {
    const res = await fetch('/api/admin-update-customer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        adminPassword: password,
        email: editingCustomer.email,
        name: editForm.name,
        phone: editForm.phone,
        notes: editForm.notes,
        tags: editForm.tags ? editForm.tags.split(',').map(t => t.trim()) : []
      })
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error)
    setEditMessage('✅ Saved successfully!')
    // Update local state
    setCustomers(prev => prev.map(c => 
      c.email === editingCustomer.email 
        ? { ...c, adminName: editForm.name, adminPhone: editForm.phone, adminNotes: editForm.notes }
        : c
    ))
    setTimeout(() => {
      setEditingCustomer(null)
      setEditMessage(null)
    }, 1500)
  } catch (e) {
    setEditMessage('❌ ' + e.message)
  }
  setEditSaving(false)
}
  async function downloadExport() {
    setExportBusy(true)
    try {
      const res = await fetch('/api/admin-export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminPassword: password })
      })
      if (!res.ok) {
        const d = await res.json().catch(() => ({}))
        throw new Error(d.error || 'Export failed')
      }
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'swor-ai-export-' + new Date().toISOString().slice(0, 10) + '.csv'
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch (e) {
      setCustomersError(e.message)
    }
    setExportBusy(false)
  }
  async function fetchCustomers() {
  setCustomersLoading(true)
  setCustomersError(null)
  try {
    const res = await fetch('/api/admin-customers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ adminPassword: password })
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error)
    setCustomers(data.customers)
  } catch (e) {
    setCustomersError(e.message)
  }
  setCustomersLoading(false)
}

  // Check user balance
  const [checkEmail, setCheckEmail] = useState('')
  const [checkStatus, setCheckStatus] = useState('idle')
  const [checkResult, setCheckResult] = useState(null)
  const [customers, setCustomers] = useState([])
  const [leads, setLeads] = useState([])
const [leadsLoading, setLeadsLoading] = useState(false)
const [chatItems, setChatItems] = useState(null)
const [chatLoading, setChatLoading] = useState(false)
const [chatError, setChatError] = useState(null)
const [customersLoading, setCustomersLoading] = useState(false)
const [customersError, setCustomersError] = useState(null)
const [exportBusy, setExportBusy] = useState(false)
const [customerFilter, setCustomerFilter] = useState('all')
  const [editingCustomer, setEditingCustomer] = useState(null)
const [editForm, setEditForm] = useState({ name: '', phone: '', notes: '', tags: '' })
const [editSaving, setEditSaving] = useState(false)
const [editMessage, setEditMessage] = useState(null)
  const [sortColumn, setSortColumn] = useState('credits')
const [sortDirection, setSortDirection] = useState('desc')

  // Generate API key
  const [keyEmail, setKeyEmail] = useState('')
  const [keyStatus, setKeyStatus] = useState('idle')
  const [keyResult, setKeyResult] = useState(null)

  // Remove credits
  const [rmEmail, setRmEmail] = useState('')
  const [rmAmount, setRmAmount] = useState('')
  const [rmResetPlan, setRmResetPlan] = useState(true)
  const [rmStatus, setRmStatus] = useState('idle')
  const [rmResult, setRmResult] = useState(null)

  // Freeze / unfreeze
  const [frzEmail, setFrzEmail] = useState('')
  const [frzStatus, setFrzStatus] = useState('idle')
  const [frzResult, setFrzResult] = useState(null)

  // Payments by week
  const [payStatus, setPayStatus] = useState('idle')
  const [payReport, setPayReport] = useState(null)
  const [payError, setPayError] = useState(null)

  // Set Legacy Status
  const [legacyEmail, setLegacyEmail] = useState('')
  const [legacyStatus, setLegacyStatus] = useState('idle')
  const [legacyMsg, setLegacyMsg] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setStatus('loading'); setResult(null)
    try {
      const res = await fetch('/api/add-balance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email, pack, customCredits: custom, adminPassword: password, plan,
          paymentType: payType,
          ...(payType === 'paid' ? { paymentMethod: payMethod, currency: payCurrency, amount: payAmount, transactionId: payTxId } : {}),
        }),
      })
      const data = await res.json()
      setResult(res.ok ? { success: true, ...data } : { success: false, error: data.error })
      if (res.ok) { setEmail(''); setPayTxId('') }
    } catch (err) { setResult({ success: false, error: err.message }) }
    setStatus('idle')
  }

  async function handleCheckUser(e) {
    e.preventDefault()
    setCheckStatus('loading'); setCheckResult(null)
    try {
      const res = await fetch('/api/check-user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: checkEmail, adminPassword: password }),
      })
      const data = await res.json()
      setCheckResult(res.ok ? { success: true, ...data } : { success: false, error: data.error })
    } catch (err) { setCheckResult({ success: false, error: err.message }) }
    setCheckStatus('idle')
  }

  async function handleRemoveCredits(e) {
    e.preventDefault()
    if (!window.confirm(`Remove ${rmAmount} credits from ${rmEmail}?`)) return
    setRmStatus('loading'); setRmResult(null)
    try {
      const res = await fetch('/api/remove-credits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: rmEmail, amount: rmAmount, resetPlan: rmResetPlan, adminPassword: password }),
      })
      const data = await res.json()
      setRmResult(res.ok ? { success: true, ...data } : { success: false, error: data.error })
      if (res.ok) setRmAmount('')
    } catch (err) { setRmResult({ success: false, error: err.message }) }
    setRmStatus('idle')
  }

  async function loadPayments() {
    setPayStatus('loading'); setPayError(null)
    try {
      const res = await fetch('/api/payments-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminPassword: password, weeks: 8 }),
      })
      const data = await res.json()
      if (res.ok) setPayReport(data); else { setPayReport(null); setPayError(data.error || 'Failed') }
    } catch (err) { setPayReport(null); setPayError(err.message) }
    setPayStatus('idle')
  }

  async function handleFreeze(frozen) {
    if (!frzEmail) return
    const ask = frozen
      ? `Put ${frzEmail} on hold? They keep their credits and can see them, but cannot generate.`
      : `Unlock ${frzEmail}?`
    if (!window.confirm(ask)) return
    setFrzStatus('loading'); setFrzResult(null)
    try {
      const res = await fetch('/api/freeze-account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: frzEmail, frozen, adminPassword: password }),
      })
      const data = await res.json()
      setFrzResult(res.ok ? { success: true, ...data } : { success: false, error: data.error })
    } catch (err) { setFrzResult({ success: false, error: err.message }) }
    setFrzStatus('idle')
  }

  async function handleGenerateKey(e) {
    e.preventDefault()
    setKeyStatus('loading'); setKeyResult(null)
    try {
      const res = await fetch('/api/generate-api-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: keyEmail, adminPassword: password }),
      })
      const data = await res.json()
      setKeyResult(res.ok ? { success: true, ...data } : { success: false, error: data.error })
    } catch (err) { setKeyResult({ success: false, error: err.message }) }
    setKeyStatus('idle')
  }
async function handleSetLegacy(action) {
    if (!legacyEmail || !password) return
    setLegacyStatus('loading'); setLegacyMsg('')
    try {
      const res = await fetch('/api/set-legacy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: legacyEmail, adminPassword: password, action }),
      })
      const data = await res.json()
      setLegacyMsg(data.message || data.error)
    } catch (err) { setLegacyMsg('Error: ' + err.message) }
    setLegacyStatus('idle')
  }
  const inputStyle = {width:'100%',padding:'11px 14px',borderRadius:10,border:'1.5px solid #E0DDD7',fontSize:14,outline:'none',fontFamily:'inherit'}
  const labelStyle = {fontSize:11,fontWeight:700,color:'#888',letterSpacing:'0.08em',textTransform:'uppercase',display:'block',marginBottom:5}

  return (
    <>
      <Head><title>Swor AI — Admin</title></Head>
      <style>{`*{box-sizing:border-box;margin:0;padding:0}body{font-family:sans-serif;background:#0E0E16;min-height:100vh;display:flex;align-items:flex-start;justify-content:center;padding:40px 20px;gap:20px;flex-wrap:wrap}`}</style>

      {/* ── ACTIVATE CREDITS ── */}
      <div style={{background:'#fff',borderRadius:20,padding:'36px 32px',width:'100%',maxWidth:440,boxShadow:'0 24px 60px rgba(0,0,0,.3)'}}>
        <div style={{textAlign:'center',marginBottom:28}}>
          <div style={{fontSize:22,fontWeight:800,background:'linear-gradient(135deg,#DC143C,#FF9500)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',letterSpacing:'2px',marginBottom:4}}>SWOR AI</div>
          <div style={{fontSize:13,color:'#999'}}>Admin — Activate Credits</div>
        </div>
        <form onSubmit={handleSubmit} style={{display:'flex',flexDirection:'column',gap:12}}>
          <div>
            <label style={labelStyle}>Admin Password</label>
            <input type="password" placeholder="Enter password" required value={password} onChange={e=>setPassword(e.target.value)} style={inputStyle}/>
          </div>
          <div>
            <label style={labelStyle}>Customer Email</label>
            <input type="email" placeholder="customer@email.com" required value={email} onChange={e=>setEmail(e.target.value)} style={inputStyle}/>
          </div>
          <div>
            <label style={labelStyle}>Pack to Activate</label>
            <select value={pack} onChange={e=>{setPack(e.target.value);if(PACK_NPR[e.target.value]){setPayCurrency('NPR');setPayAmount(PACK_NPR[e.target.value])}else{setPayAmount('')}}} style={{...inputStyle,cursor:'pointer'}}>
              {PACKS.map(p=><option key={p.key} value={p.key}>{p.label}</option>)}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Plan (for perks like Auto tag)</label>
            <select value={plan} onChange={e=>setPlan(e.target.value)} style={{...inputStyle,cursor:'pointer'}}>
              <option value="">Automatic (from pack above)</option>
              <option value="starter">Starter</option>
              <option value="creator">Creator</option>
              <option value="founders">Founders</option>
            </select>
          </div>
          {pack==='custom'&&(
            <div>
              <label style={labelStyle}>Custom Credits</label>
              <input type="number" min="1" placeholder="e.g. 500" value={custom} onChange={e=>setCustom(e.target.value)} style={inputStyle}/>
            </div>
          )}
          <div style={{border:'1px solid #E0DDD7',borderRadius:12,padding:'12px 14px',display:'flex',flexDirection:'column',gap:10}}>
            <div>
              <label style={labelStyle}>Is this a real payment?</label>
              <select value={payType} onChange={e=>setPayType(e.target.value)} style={{...inputStyle,cursor:'pointer'}}>
                <option value="paid">Yes, payment received and checked</option>
                <option value="none">No: gift, bonus, test or bridge credits</option>
              </select>
            </div>
            {payType==='paid' && (<>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}>
                <div>
                  <label style={labelStyle}>Paid with</label>
                  <select value={payMethod} onChange={e=>{const m=e.target.value;setPayMethod(m);if(['paypal','venmo','zelle'].includes(m))setPayCurrency('USD')}} style={{...inputStyle,cursor:'pointer'}}>
                    <option value="esewa">eSewa</option><option value="khalti">Khalti</option><option value="imepay">IME Pay</option>
                    <option value="fonepay">Fonepay QR</option><option value="bank">Bank transfer</option><option value="paypal">PayPal</option>
                    <option value="venmo">Venmo</option><option value="zelle">Zelle</option><option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Amount paid</label>
                  <div style={{display:'flex',gap:6}}>
                    <select value={payCurrency} onChange={e=>setPayCurrency(e.target.value)} style={{...inputStyle,width:78,padding:'11px 6px',cursor:'pointer'}}>
                      <option value="NPR">NPR</option><option value="USD">USD</option>
                    </select>
                    <input type="number" min="0" step="0.01" required value={payAmount} onChange={e=>setPayAmount(e.target.value)} style={inputStyle}/>
                  </div>
                </div>
              </div>
              <div>
                <label style={labelStyle}>Transaction ID (from the payment screenshot)</label>
                <input type="text" required placeholder="e.g. 0A1B2C3D4E" value={payTxId} onChange={e=>setPayTxId(e.target.value)} style={inputStyle}/>
                <div style={{fontSize:11,color:'#999',marginTop:4}}>Each ID works once. A repeat is refused and adds no credits.</div>
              </div>
            </>)}
          </div>
          <div style={{background:'#FFF5F5',border:'1px solid rgba(220,20,60,.15)',borderRadius:10,padding:'10px 14px',fontSize:12,color:'#555'}}>
            <strong style={{color:'#DC143C'}}>Credit rates:</strong> 1 voiceover = 25 cr · 30s music = 100 cr · 60s music = 200 cr
          </div>
          <button type="submit" disabled={status==='loading'}
            style={{background:status==='loading'?'#ccc':'#DC143C',color:'#fff',border:'none',padding:'13px',borderRadius:10,fontSize:15,fontWeight:700,cursor:status==='loading'?'not-allowed':'pointer',marginTop:4}}>
            {status==='loading'?'Activating...':'Activate Credits →'}
          </button>
        </form>
        {result&&(
          <div style={{marginTop:14,padding:'14px',borderRadius:10,background:result.success?'#F0FAF5':'#FFF0F0',border:`1px solid ${result.success?'#1A9E6A':'#FFB8B8'}`}}>
            {result.success?(
              <div style={{fontSize:13,color:'#1A9E6A',lineHeight:1.7}}>
                ✅ <strong>{result.message}</strong><br/>
                Credits: {result.newCredits || result.creditsAdded}
                {result.isFounder&&<><br/>🏆 Founders status activated — 5 music tracks/month</>}
                {result.analytics&&<><br/>📊 Analytics: {result.analytics.sent ? 'payment_confirmed sent' : result.analytics.reason==='not_a_payment' ? 'not a payment, nothing sent' : `not sent (${result.analytics.reason})`}</>}
              </div>
            ):(
              <div style={{fontSize:13,color:'#CC3333'}}>❌ {result.error}</div>
            )}
          </div>
        )}
        <div style={{marginTop:16,paddingTop:14,borderTop:'1px solid #f0f0f0',fontSize:11,color:'#ccc',textAlign:'center',lineHeight:1.7}}>
          Credits activated daily at 8AM and 6PM NST<br/>
          Customer pays → screenshots WhatsApp → you activate here
        </div>
      </div>

      {/* ── REMOVE CREDITS ── */}
      <div style={{background:'#fff',borderRadius:20,padding:'36px 32px',width:'100%',maxWidth:440,boxShadow:'0 24px 60px rgba(0,0,0,.3)'}}>
        <div style={{textAlign:'center',marginBottom:28}}>
          <div style={{fontSize:22,fontWeight:800,background:'linear-gradient(135deg,#DC143C,#FF9500)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',letterSpacing:'2px',marginBottom:4}}>SWOR AI</div>
          <div style={{fontSize:13,color:'#999'}}>Admin — Remove Credits</div>
        </div>
        <form onSubmit={handleRemoveCredits} style={{display:'flex',flexDirection:'column',gap:12}}>
          <div>
            <label style={labelStyle}>Customer Email</label>
            <input type="email" placeholder="customer@email.com" required value={rmEmail} onChange={e=>setRmEmail(e.target.value)} style={inputStyle}/>
          </div>
          <div>
            <label style={labelStyle}>Credits to Remove</label>
            <input type="number" min="1" required placeholder="e.g. 20000" value={rmAmount} onChange={e=>setRmAmount(e.target.value)} style={inputStyle}/>
          </div>
          <label style={{display:'flex',alignItems:'center',gap:8,fontSize:13,color:'#555'}}>
            <input type="checkbox" checked={rmResetPlan} onChange={e=>setRmResetPlan(e.target.checked)}/>
            Also move a Creator plan back to Starter
          </label>
          <div style={{fontSize:12,color:'#888'}}>Uses the admin password entered above. Credits never go below zero.</div>
          <button type="submit" disabled={rmStatus==='loading'||!password}
            style={{background:rmStatus==='loading'||!password?'#ccc':'#DC143C',color:'#fff',border:'none',padding:'13px',borderRadius:10,fontSize:15,fontWeight:700,cursor:rmStatus==='loading'||!password?'not-allowed':'pointer',marginTop:4}}>
            {rmStatus==='loading'?'Removing...':'Remove Credits →'}
          </button>
        </form>
        {rmResult&&(
          <div style={{marginTop:14,padding:'14px',borderRadius:10,background:rmResult.success?'#F0FAF5':'#FFF0F0',border:`1px solid ${rmResult.success?'#1A9E6A':'#FFB8B8'}`}}>
            {rmResult.success?(
              <div style={{fontSize:13,color:'#1A9E6A',lineHeight:1.7}}>
                ✅ <strong>{rmResult.message}</strong><br/>
                Before: {rmResult.oldCredits} · After: {rmResult.newCredits}
                {rmResult.planReset&&<><br/>Plan moved back to Starter</>}
              </div>
            ):(
              <div style={{fontSize:13,color:'#CC3333'}}>❌ {rmResult.error}</div>
            )}
          </div>
        )}
      </div>

      {/* ── FREEZE ACCOUNT ── */}
      <div style={{background:'#fff',borderRadius:20,padding:'36px 32px',width:'100%',maxWidth:440,boxShadow:'0 24px 60px rgba(0,0,0,.3)'}}>
        <div style={{textAlign:'center',marginBottom:28}}>
          <div style={{fontSize:22,fontWeight:800,background:'linear-gradient(135deg,#FF9500,#FFCC00)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',letterSpacing:'2px',marginBottom:4}}>SWOR AI</div>
          <div style={{fontSize:13,color:'#999'}}>Admin — Hold / Unlock Account</div>
        </div>
        <div style={{display:'flex',flexDirection:'column',gap:12}}>
          <div>
            <label style={labelStyle}>Customer Email</label>
            <input type="email" placeholder="customer@email.com" value={frzEmail} onChange={e=>setFrzEmail(e.target.value)} style={inputStyle}/>
          </div>
          <div style={{fontSize:12,color:'#888'}}>On hold: the customer still sees their credits but cannot generate voice, Voice Changer, Auto tag or music. Credits are never changed. Uses the admin password entered above.</div>
          <div style={{display:'flex',gap:10}}>
            <button type="button" onClick={()=>handleFreeze(true)} disabled={frzStatus==='loading'||!password||!frzEmail}
              style={{flex:1,background:frzStatus==='loading'||!password||!frzEmail?'#ccc':'#FF9500',color:'#fff',border:'none',padding:'13px',borderRadius:10,fontSize:15,fontWeight:700,cursor:frzStatus==='loading'||!password||!frzEmail?'not-allowed':'pointer'}}>
              Put on hold
            </button>
            <button type="button" onClick={()=>handleFreeze(false)} disabled={frzStatus==='loading'||!password||!frzEmail}
              style={{flex:1,background:frzStatus==='loading'||!password||!frzEmail?'#ccc':'#1A9E6A',color:'#fff',border:'none',padding:'13px',borderRadius:10,fontSize:15,fontWeight:700,cursor:frzStatus==='loading'||!password||!frzEmail?'not-allowed':'pointer'}}>
              Unlock
            </button>
          </div>
        </div>
        {frzResult&&(
          <div style={{marginTop:14,padding:'14px',borderRadius:10,background:frzResult.success?'#F0FAF5':'#FFF0F0',border:`1px solid ${frzResult.success?'#1A9E6A':'#FFB8B8'}`}}>
            {frzResult.success?(
              <div style={{fontSize:13,color:'#1A9E6A',lineHeight:1.7}}>✅ <strong>{frzResult.message}</strong></div>
            ):(
              <div style={{fontSize:13,color:'#CC3333'}}>❌ {frzResult.error}</div>
            )}
          </div>
        )}
      </div>

      {/* ── PAYMENTS BY WEEK ── */}
      <div style={{background:'#fff',borderRadius:20,padding:'36px 32px',width:'100%',maxWidth:440,boxShadow:'0 24px 60px rgba(0,0,0,.3)'}}>
        <div style={{textAlign:'center',marginBottom:20}}>
          <div style={{fontSize:22,fontWeight:800,background:'linear-gradient(135deg,#1A9E6A,#00C7A0)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',letterSpacing:'2px',marginBottom:4}}>SWOR AI</div>
          <div style={{fontSize:13,color:'#999'}}>Admin — Payments by Week</div>
        </div>
        <div style={{fontSize:12,color:'#888',marginBottom:12}}>Counts each standard pack you activate above (not Custom credits). Weeks start Monday, Nepal time. Counting started when this was released, so older payments are not included. "New" means the customer had not paid before. Uses the admin password entered above.</div>
        <button type="button" onClick={loadPayments} disabled={payStatus==='loading'||!password}
          style={{width:'100%',background:payStatus==='loading'||!password?'#ccc':'#1A9E6A',color:'#fff',border:'none',padding:'13px',borderRadius:10,fontSize:15,fontWeight:700,cursor:payStatus==='loading'||!password?'not-allowed':'pointer'}}>
          {payStatus==='loading'?'Loading...':'Show payments →'}
        </button>
        {payError&&<div style={{marginTop:14,fontSize:13,color:'#CC3333'}}>❌ {payError}</div>}
        {payReport&&(
          <div style={{marginTop:16}}>
            <table style={{width:'100%',borderCollapse:'collapse',fontSize:13}}>
              <thead>
                <tr style={{textAlign:'left',color:'#888',fontSize:11,textTransform:'uppercase',letterSpacing:'0.06em'}}>
                  <th style={{padding:'6px 4px'}}>Week of</th><th style={{padding:'6px 4px'}}>Paid</th><th style={{padding:'6px 4px'}}>New</th><th style={{padding:'6px 4px'}}>Returning</th><th style={{padding:'6px 4px',textAlign:'right'}}>NPR</th>
                </tr>
              </thead>
              <tbody>
                {[...payReport.weeks].reverse().map(w=>(
                  <tr key={w.weekStart} style={{borderTop:'1px solid #eee'}}>
                    <td style={{padding:'7px 4px'}}>{w.weekStart}</td><td style={{padding:'7px 4px'}}>{w.payments}</td><td style={{padding:'7px 4px'}}>{w.newCustomers}</td><td style={{padding:'7px 4px'}}>{w.returning}</td><td style={{padding:'7px 4px',textAlign:'right'}}>{w.npr.toLocaleString()}</td>
                  </tr>
                ))}
                <tr style={{borderTop:'2px solid #ccc',fontWeight:700}}>
                  <td style={{padding:'8px 4px'}}>Total</td><td style={{padding:'8px 4px'}}>{payReport.totals.payments}</td><td style={{padding:'8px 4px'}}>{payReport.totals.newCustomers}</td><td style={{padding:'8px 4px'}}>{payReport.totals.returning}</td><td style={{padding:'8px 4px',textAlign:'right'}}>{payReport.totals.npr.toLocaleString()}</td>
                </tr>
              </tbody>
            </table>
            <div style={{marginTop:8,fontSize:11,color:'#999'}}>{payReport.logged} payment{payReport.logged===1?'':'s'} logged so far.</div>
          </div>
        )}
      </div>

      {/* ── CHECK USER BALANCE ── */}
      <div style={{background:'#fff',borderRadius:20,padding:'36px 32px',width:'100%',maxWidth:440,boxShadow:'0 24px 60px rgba(0,0,0,.3)'}}>
        <div style={{textAlign:'center',marginBottom:28}}>
          <div style={{fontSize:22,fontWeight:800,background:'linear-gradient(135deg,#0077CC,#00C7FF)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',letterSpacing:'2px',marginBottom:4}}>SWOR AI</div>
          <div style={{fontSize:13,color:'#999'}}>Admin — Check User Balance</div>
        </div>
        <form onSubmit={handleCheckUser} style={{display:'flex',flexDirection:'column',gap:12}}>
          <div>
            <label style={labelStyle}>Admin Password</label>
            <input type="password" placeholder="Enter password" required value={password} onChange={e=>setPassword(e.target.value)} style={inputStyle}/>
          </div>
          <div>
            <label style={labelStyle}>Customer Email</label>
            <input type="email" placeholder="customer@email.com" required value={checkEmail} onChange={e=>setCheckEmail(e.target.value)} style={inputStyle}/>
          </div>
          <button type="submit" disabled={checkStatus==='loading'}
            style={{background:checkStatus==='loading'?'#ccc':'#0077CC',color:'#fff',border:'none',padding:'13px',borderRadius:10,fontSize:15,fontWeight:700,cursor:checkStatus==='loading'?'not-allowed':'pointer',marginTop:4}}>
            {checkStatus==='loading'?'Checking...':'Check User Balance →'}
          </button>
        </form>

        {checkResult&&(
          <div style={{marginTop:14,padding:'16px',borderRadius:10,background:checkResult.success?'#F0F8FF':'#FFF0F0',border:`1px solid ${checkResult.success?'#0077CC':'#FFB8B8'}`}}>
            {checkResult.success?(
              <div style={{fontSize:13,lineHeight:2}}>
                <div style={{fontWeight:700,color:'#0077CC',marginBottom:8,fontSize:14}}>
                  👤 {checkResult.email}
                </div>
                {[
                  {label:'Credits',value:`${checkResult.credits} Swor Credits`,color: checkResult.credits > 0 ? '#1A9E6A' : '#CC3333'},
                  {label:'Account',value:checkResult.frozen ? '⏸ On hold (cannot generate)' : 'Active',color: checkResult.frozen ? '#FF9500' : '#1A9E6A'},
                  {label:'Plan',value:checkResult.plan || 'none'},
                  {label:'Tier',value:checkResult.tier || 'beta'},
                  {label:'Beta Active',value:checkResult.betaActive ? `✅ Yes (${checkResult.betaRemaining} gens left)` : '❌ No'},
                  {label:'Founders Status',value:checkResult.isFounder ? '🏆 Yes' : 'No'},
                  {label:'Founder Music This Month',value:checkResult.isFounder ? `${checkResult.founderMusicRemaining}/5 remaining` : 'N/A'},
                  {label:'Free Music Trial Used',value:checkResult.musicFreeUsed ? '✅ Used' : '🎁 Available'},
                  {label:'Account Created',value:checkResult.createdAt ? new Date(checkResult.createdAt).toLocaleDateString() : 'Unknown'},
                ].map(row=>(
                  <div key={row.label} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'4px 0',borderBottom:'1px solid rgba(0,0,0,.05)'}}>
                    <span style={{color:'#888',fontSize:12,fontWeight:600}}>{row.label}</span>
                    <span style={{color:row.color||'#1d1d1f',fontWeight:700,fontSize:13}}>{row.value}</span>
                  </div>
                ))}
              </div>
            ):(
              <div style={{fontSize:13,color:'#CC3333'}}>❌ {checkResult.error}</div>
            )}
          </div>
        )}
      </div>
      {/* ── GENERATE API KEY ── */}
      <div style={{background:'#fff',borderRadius:20,padding:'36px 32px',width:'100%',maxWidth:440,boxShadow:'0 24px 60px rgba(0,0,0,.3)'}}>
        <div style={{textAlign:'center',marginBottom:28}}>
          <div style={{fontSize:22,fontWeight:800,background:'linear-gradient(135deg,#1A9E6A,#34C759)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',letterSpacing:'2px',marginBottom:4}}>SWOR AI</div>
          <div style={{fontSize:13,color:'#999'}}>Admin — Generate API Key</div>
        </div>
        <form onSubmit={handleGenerateKey} style={{display:'flex',flexDirection:'column',gap:12}}>
          <div>
            <label style={labelStyle}>Admin Password</label>
            <input type="password" placeholder="Enter password" required value={password} onChange={e=>setPassword(e.target.value)} style={inputStyle}/>
          </div>
          <div>
            <label style={labelStyle}>Customer Email</label>
            <input type="email" placeholder="customer@email.com" required value={keyEmail} onChange={e=>setKeyEmail(e.target.value)} style={inputStyle}/>
          </div>
          <div style={{background:'#F0FAF5',border:'1px solid rgba(26,158,106,.15)',borderRadius:10,padding:'10px 14px',fontSize:12,color:'#555'}}>
            <strong style={{color:'#1A9E6A'}}>API costs:</strong> Same credits system · 25 cr per voiceover · Rate limit: 10 req/min
          </div>
          <button type="submit" disabled={keyStatus==='loading'}
            style={{background:keyStatus==='loading'?'#ccc':'#1A9E6A',color:'#fff',border:'none',padding:'13px',borderRadius:10,fontSize:15,fontWeight:700,cursor:keyStatus==='loading'?'not-allowed':'pointer',marginTop:4}}>
            {keyStatus==='loading'?'Generating...':'Generate API Key →'}
          </button>
        </form>
        {keyResult&&(
          <div style={{marginTop:14,padding:'16px',borderRadius:10,background:keyResult.success?'#F0FAF5':'#FFF0F0',border:`1px solid ${keyResult.success?'#1A9E6A':'#FFB8B8'}`}}>
            {keyResult.success?(
              <div style={{fontSize:13,lineHeight:1.8}}>
                <div style={{fontWeight:700,color:'#1A9E6A',marginBottom:8}}>✅ API Key Generated!</div>
                <div style={{background:'#1d1d1f',borderRadius:8,padding:'10px 12px',marginBottom:8,wordBreak:'break-all'}}>
                  <div style={{fontSize:10,color:'#888',marginBottom:4,fontWeight:600}}>API KEY — SEND THIS VIA WHATSAPP:</div>
                  <div style={{fontSize:12,color:'#34C759',fontWeight:700,fontFamily:'monospace'}}>{keyResult.api_key}</div>
                </div>
                <div style={{fontSize:11,color:'#888',lineHeight:1.7}}>
                  <div><strong>Endpoint:</strong> POST /api/v1/voiceover</div>
                  <div><strong>Header:</strong> x-swor-api-key: {keyResult.api_key}</div>
                  <div><strong>Credits check:</strong> GET /api/v1/credits</div>
                </div>
              </div>
            ):(
              <div style={{fontSize:13,color:'#CC3333'}}>❌ {keyResult.error}</div>
            )}
          </div>
        )}
      </div>
          {/* ── SET LEGACY STATUS ── */}
      <div style={{background:'#fff',borderRadius:20,padding:'36px 32px',width:'100%',maxWidth:440,boxShadow:'0 24px 60px rgba(0,0,0,.3)'}}>
        <div style={{textAlign:'center',marginBottom:28}}>
          <div style={{fontSize:22,fontWeight:800,background:'linear-gradient(135deg,#FF9500,#FFD60A)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',letterSpacing:'2px',marginBottom:4}}>SWOR AI</div>
          <div style={{fontSize:13,color:'#999'}}>Admin — Set Legacy Status</div>
        </div>
        <div style={{background:'#FFF8EC',border:'1px solid rgba(255,149,0,.2)',borderRadius:10,padding:'10px 14px',fontSize:12,color:'#555',marginBottom:16}}>
          <strong style={{color:'#FF9500'}}>Legacy users:</strong> Charged flat 25 credits per generation (500 char limit) until Aug 31, 2026. Use for all 10 existing customers.
        </div>
        <div style={{display:'flex',flexDirection:'column',gap:12}}>
          <div>
            <label style={labelStyle}>Customer Email</label>
            <input type="email" placeholder="customer@email.com" value={legacyEmail} onChange={e=>setLegacyEmail(e.target.value)} style={inputStyle}/>
          </div>
          <div style={{display:'flex',gap:8}}>
            <button
              onClick={() => handleSetLegacy('set')}
              disabled={legacyStatus==='loading'}
              style={{flex:1,background:'#FF9500',color:'#fff',border:'none',padding:'12px',borderRadius:10,fontSize:14,fontWeight:700,cursor:'pointer'}}>
              ✓ Enable Legacy
            </button>
            <button
              onClick={() => handleSetLegacy('remove')}
              disabled={legacyStatus==='loading'}
              style={{flex:1,background:'#888',color:'#fff',border:'none',padding:'12px',borderRadius:10,fontSize:14,fontWeight:700,cursor:'pointer'}}>
              ✗ Remove Legacy
            </button>
          </div>
          {legacyMsg && (
            <div style={{padding:'12px 14px',borderRadius:10,background:legacyMsg.includes('enabled')||legacyMsg.includes('success')?'#F0FAF5':'#FFF0F0',border:`1px solid ${legacyMsg.includes('enabled')||legacyMsg.includes('success')?'#1A9E6A':'#FFB8B8'}`,fontSize:13,fontWeight:600,color:legacyMsg.includes('enabled')||legacyMsg.includes('success')?'#1A9E6A':'#CC3333'}}>
              {legacyMsg.includes('enabled') ? '✅ ' : '❌ '}{legacyMsg}
            </div>
          )}
        </div>
      </div>
          {/* CUSTOMER DASHBOARD */}
<div style={{marginTop:32,background:'#fff',borderRadius:16,border:'1.5px solid #e8e8ed',padding:24}}>
  <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:16,flexWrap:'wrap',gap:12}}>
    <div>
      <div style={{fontSize:16,fontWeight:700,color:'#1d1d1f'}}>👥 Customer Dashboard</div>
      <div style={{fontSize:12,color:'#888',marginTop:2}}>All customers — credits assigned vs remaining</div>
    </div>
  <div style={{display:'flex',gap:8}}>
  <button
    onClick={fetchCustomers}
    disabled={customersLoading || !password}
    style={{
      background: customersLoading || !password ? '#ccc' : '#1976D2',
      color:'#fff',border:'none',padding:'10px 20px',
      borderRadius:10,fontSize:13,fontWeight:700,cursor:'pointer'
    }}>
    {customersLoading ? '⏳ Loading...' : '🔄 Load Customers'}
  </button>
  <button
    onClick={downloadExport}
    disabled={exportBusy || !password}
    style={{
      background: exportBusy || !password ? '#ccc' : '#2e7d32',
      color:'#fff',border:'none',padding:'10px 20px',
      borderRadius:10,fontSize:13,fontWeight:700,cursor:'pointer'
    }}>
    {exportBusy ? '⏳ Preparing...' : '⬇️ Download CSV (no emails)'}
  </button>
  {customers.length > 0 && (
    <button
      onClick={() => {
        const headers = ['Email','Tier','Credits Left','Generations Used','Is Founder','Is Legacy','Joined']
        const rows = customers.map(c => [
          c.email,
          c.tier || 'free',
          c.credits || 0,
          c.generationsUsed || 0,
          c.isFounder ? 'Yes' : 'No',
          c.isLegacy ? 'Yes' : 'No',
          c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-GB') : 'Unknown'
        ])
        const csv = [headers, ...rows].map(r => r.join(',')).join('\n')
        const blob = new Blob([csv], { type: 'text/csv' })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = `swor-ai-customers-${new Date().toISOString().slice(0,10)}.csv`
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        URL.revokeObjectURL(url)
      }}
      style={{
        background:'#34C759',color:'#fff',border:'none',
        padding:'10px 20px',borderRadius:10,fontSize:13,
        fontWeight:700,cursor:'pointer'
      }}>
      ⬇ Export CSV
    </button>
  )}
</div>
  </div>

  {customersError && (
    <div style={{color:'#DC143C',fontSize:13,marginBottom:12}}>❌ {customersError}</div>
  )}

  {customers.length > 0 && (
    <>
      {/* Stats summary */}
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(150px,1fr))',gap:12,marginBottom:16}}>
        <div style={{background:'#f5f5f7',borderRadius:10,padding:12,textAlign:'center'}}>
          <div style={{fontSize:24,fontWeight:800,color:'#1d1d1f'}}>{customers.length}</div>
          <div style={{fontSize:11,color:'#888'}}>Total Customers</div>
        </div>
        <div style={{background:'#f5f5f7',borderRadius:10,padding:12,textAlign:'center'}}>
          <div style={{fontSize:24,fontWeight:800,color:'#34C759'}}>{customers.filter(c => c.tier === 'paid').length}</div>
          <div style={{fontSize:11,color:'#888'}}>Paid Customers</div>
        </div>
        <div style={{background:'#f5f5f7',borderRadius:10,padding:12,textAlign:'center'}}>
          <div style={{fontSize:24,fontWeight:800,color:'#DC143C'}}>{customers.filter(c => c.credits < 1000).length}</div>
          <div style={{fontSize:11,color:'#888'}}>Low Credits</div>
        </div>
        <div style={{background:'#f5f5f7',borderRadius:10,padding:12,textAlign:'center'}}>
          <div style={{fontSize:24,fontWeight:800,color:'#FF9500'}}>{customers.reduce((sum, c) => sum + (c.credits || 0), 0).toLocaleString()}</div>
          <div style={{fontSize:11,color:'#888'}}>Total Credits Remaining</div>
        </div>
      </div>

      {/* Filter */}
<div style={{display:'flex',gap:8,marginBottom:12,flexWrap:'wrap'}}>
  {[
    {key:'all',label:'All'},
    {key:'paid',label:'💳 Paid'},
    {key:'low',label:'⚠️ Low Credits'},
    {key:'founders',label:'👑 Founders'},
    {key:'legacy',label:'🕰️ Legacy'},
    {key:'recent',label:'🆕 Joined This Month'},
    {key:'oldest',label:'📅 Oldest First'},
    {key:'mostcredits',label:'💰 Most Credits'},
  ].map(f => (
          <button key={f.key}
            onClick={() => setCustomerFilter(f.key)}
            style={{
              padding:'6px 14px',borderRadius:20,border:'1.5px solid',
              borderColor: customerFilter === f.key ? '#1976D2' : '#e8e8ed',
              background: customerFilter === f.key ? 'rgba(25,118,210,.08)' : '#fff',
              color: customerFilter === f.key ? '#1976D2' : '#555',
              fontSize:12,fontWeight:600,cursor:'pointer'
            }}>
            {f.label}
          </button>
        ))}
      </div>

      {/* Customer table */}
      <div style={{overflowX:'auto'}}>
        <table style={{width:'100%',borderCollapse:'collapse',fontSize:13}}>
     <thead>
  <tr style={{background:'#f5f5f7'}}>
    {[
      {key:'email',label:'Email',align:'left'},
      {key:'tier',label:'Tier',align:'center'},
      {key:'credits',label:'Credits Left',align:'center'},
      {key:'generations',label:'Generations',align:'center'},
      {key:'status',label:'Status',align:'center'},
      {key:'joined',label:'Joined',align:'center'},
      {key:'edit',label:'Edit',align:'center'},
    ].map((col, i) => (
      <th key={col.key}
        onClick={() => col.key !== 'edit' ? handleSort(col.key) : null}
        style={{
          padding:'10px 12px',
          textAlign:col.align,
          fontWeight:700,
          color: sortColumn === col.key ? '#1976D2' : '#555',
          cursor: col.key !== 'edit' ? 'pointer' : 'default',
          userSelect:'none',
          borderRadius: i === 0 ? '8px 0 0 8px' : i === 6 ? '0 8px 8px 0' : 0,
          whiteSpace:'nowrap'
        }}>
        {col.label} {sortColumn === col.key ? (sortDirection === 'asc' ? '↑' : '↓') : '↕'}
      </th>
    ))}
  </tr>
</thead>
          <tbody>
            {customers
              .filter(c => {
                
  if (customerFilter === 'paid') return c.tier === 'paid'
  if (customerFilter === 'low') return c.credits < 1000
  if (customerFilter === 'founders') return c.isFounder
  if (customerFilter === 'legacy') return c.isLegacy
  if (customerFilter === 'recent') {
    const thisMonth = new Date()
    thisMonth.setDate(1)
    return c.createdAt && new Date(c.createdAt) >= thisMonth
  }
  return true
})
.sort((a, b) => {
  if (customerFilter === 'oldest') return new Date(a.createdAt) - new Date(b.createdAt)
  if (customerFilter === 'mostcredits') return b.credits - a.credits
  return 0
})
          .sort((a, b) => {
  const dir = sortDirection === 'asc' ? 1 : -1
  if (sortColumn === 'email') return dir * a.email.localeCompare(b.email)
  if (sortColumn === 'tier') return dir * (a.tier || '').localeCompare(b.tier || '')
  if (sortColumn === 'credits') return dir * ((a.credits || 0) - (b.credits || 0))
  if (sortColumn === 'generations') return dir * ((a.generationsUsed || 0) - (b.generationsUsed || 0))
  if (sortColumn === 'joined') return dir * (new Date(a.createdAt) - new Date(b.createdAt))
  return 0
})
              .map((c, i) => (
                <tr key={c.email} style={{borderBottom:'1px solid #f0f0f0',background: i % 2 === 0 ? '#fff' : '#fafafa'}}>
                 <td style={{padding:'10px 12px',color:'#1d1d1f',fontWeight:500}}>
  <div>{c.email}</div>
  {c.adminName && <div style={{fontSize:11,color:'#DC143C',fontWeight:700}}>{c.adminName}</div>}
  {c.adminPhone && (
    <a href={`https://wa.me/${c.adminPhone.replace(/\D/g,'')}`}
      target="_blank" rel="noreferrer"
      style={{fontSize:11,color:'#25D366',fontWeight:700,textDecoration:'none'}}>
      💬 {c.adminPhone}
    </a>
  )}
  {c.adminNotes && <div style={{fontSize:10,color:'#888',marginTop:2}}>{c.adminNotes}</div>}
</td>
                  <td style={{padding:'10px 12px',textAlign:'center'}}>
                    <span style={{
                      background: c.tier === 'paid' ? 'rgba(52,199,89,.1)' : '#f5f5f7',
                      color: c.tier === 'paid' ? '#34C759' : '#888',
                      padding:'3px 10px',borderRadius:20,fontSize:11,fontWeight:700
                    }}>
                      {c.tier}
                    </span>
                  </td>
                  <td style={{padding:'10px 12px',textAlign:'center'}}>
                    <span style={{
                      fontWeight:700,
                      color: c.credits < 1000 ? '#DC143C' : c.credits < 5000 ? '#FF9500' : '#34C759'
                    }}>
                      {c.credits?.toLocaleString() || 0}
                    </span>
                  </td>
                  <td style={{padding:'10px 12px',textAlign:'center',color:'#555'}}>
                    {c.generationsUsed || 0}
                  </td>
                  <td style={{padding:'10px 12px',textAlign:'center'}}>
                    <div style={{display:'flex',gap:4,justifyContent:'center',flexWrap:'wrap'}}>
                      {c.isFounder && <span style={{background:'rgba(201,148,10,.1)',color:'#C9940A',padding:'2px 8px',borderRadius:20,fontSize:10,fontWeight:700}}>👑 Founder</span>}
                      {c.isLegacy && <span style={{background:'rgba(92,107,192,.1)',color:'#5C6BC0',padding:'2px 8px',borderRadius:20,fontSize:10,fontWeight:700}}>Legacy</span>}
                      {!c.isFounder && !c.isLegacy && <span style={{color:'#888',fontSize:11}}>—</span>}
                    </div>
                  </td>
              <td style={{padding:'10px 12px',textAlign:'center',color:'#888',fontSize:12}}>
  {c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-GB', {day:'numeric',month:'short',year:'2-digit'}) : '—'}
</td>
<td style={{padding:'10px 12px',textAlign:'center'}}>
  <button
    onClick={() => {
      setEditingCustomer(c)
      setEditForm({
        name: c.adminName || '',
        phone: c.adminPhone || '',
        notes: c.adminNotes || '',
        tags: c.adminTags?.join(', ') || ''
      })
    }}
    style={{background:'#f5f5f7',border:'1px solid #e8e8ed',borderRadius:6,padding:'4px 10px',fontSize:11,fontWeight:600,cursor:'pointer',color:'#555'}}>
    ✏️ Edit
  </button>
</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </>
  )}

  {customers.length === 0 && !customersLoading && (
    <div style={{textAlign:'center',color:'#888',fontSize:13,padding:'20px 0'}}>
      Enter your admin password above and click "Load Customers" to view all customers.
    </div>
  )}
</div>
          {/* DEMO LEADS */}
<div style={{marginTop:32,background:'#fff',borderRadius:16,border:'1.5px solid #e8e8ed',padding:24}}>
  <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:16,flexWrap:'wrap',gap:12}}>
    <div>
      <div style={{fontSize:16,fontWeight:700,color:'#1d1d1f'}}>📱 Demo Leads</div>
      <div style={{fontSize:12,color:'#888',marginTop:2}}>People who tried the free demo — potential customers</div>
    </div>
    <div style={{display:'flex',gap:8}}>
      <button
        onClick={fetchLeads}
        disabled={leadsLoading || !password}
        style={{
          background: leadsLoading || !password ? '#ccc' : '#DC143C',
          color:'#fff',border:'none',padding:'10px 20px',
          borderRadius:10,fontSize:13,fontWeight:700,cursor:'pointer'
        }}>
        {leadsLoading ? '⏳ Loading...' : '🔄 Load Leads'}
      </button>
      {leads.length > 0 && (
        <button
          onClick={() => {
            const headers = ['Name','Phone','Email','Script','Date']
            const rows = leads.map(l => [
              l.name,
              l.phone,
              l.email,
              l.text?.slice(0,50),
              l.createdAt ? new Date(l.createdAt).toLocaleDateString('en-GB') : ''
            ])
            const csv = [headers, ...rows].map(r => r.join(',')).join('\n')
            const blob = new Blob([csv], { type: 'text/csv' })
            const url = URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.href = url
            link.download = `swor-ai-demo-leads-${new Date().toISOString().slice(0,10)}.csv`
            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)
            URL.revokeObjectURL(url)
          }}
          style={{
            background:'#34C759',color:'#fff',border:'none',
            padding:'10px 20px',borderRadius:10,fontSize:13,
            fontWeight:700,cursor:'pointer'
          }}>
          ⬇ Export CSV
        </button>
      )}
    </div>
  </div>

  {leads.length > 0 && (
    <div style={{overflowX:'auto'}}>
      <table style={{width:'100%',borderCollapse:'collapse',fontSize:13}}>
        <thead>
          <tr style={{background:'#f5f5f7'}}>
            <th style={{padding:'10px 12px',textAlign:'left',fontWeight:700,color:'#555',borderRadius:'8px 0 0 8px'}}>Name</th>
            <th style={{padding:'10px 12px',textAlign:'left',fontWeight:700,color:'#555'}}>Phone</th>
            <th style={{padding:'10px 12px',textAlign:'left',fontWeight:700,color:'#555'}}>Email</th>
            <th style={{padding:'10px 12px',textAlign:'left',fontWeight:700,color:'#555'}}>Script</th>
            <th style={{padding:'10px 12px',textAlign:'center',fontWeight:700,color:'#555',borderRadius:'0 8px 8px 0'}}>Date</th>
          </tr>
        </thead>
        <tbody>
          {leads.map((l, i) => (
            <tr key={i} style={{borderBottom:'1px solid #f0f0f0',background: i % 2 === 0 ? '#fff' : '#fafafa'}}>
              <td style={{padding:'10px 12px',fontWeight:600}}>{l.name}</td>
              <td style={{padding:'10px 12px'}}>
                <a href={`https://wa.me/${l.phone?.replace(/\D/g,'')}`}
                  target="_blank" rel="noreferrer"
                  style={{color:'#25D366',fontWeight:700,textDecoration:'none'}}>
                  💬 {l.phone}
                </a>
              </td>
              <td style={{padding:'10px 12px',color:'#555'}}>{l.email}</td>
              <td style={{padding:'10px 12px',color:'#888',fontSize:11,maxWidth:200,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',fontFamily:'Noto Sans Devanagari,sans-serif'}}>
                {l.text?.slice(0,60)}...
              </td>
              <td style={{padding:'10px 12px',textAlign:'center',color:'#888',fontSize:12}}>
                {l.createdAt ? new Date(l.createdAt).toLocaleDateString('en-GB', {day:'numeric',month:'short'}) : '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )}

  {leads.length === 0 && !leadsLoading && (
    <div style={{textAlign:'center',color:'#888',fontSize:13,padding:'20px 0'}}>
      Enter your admin password and click "Load Leads" to see demo users.
    </div>
  )}
</div>

{/* CHAT QUESTIONS WE COULD NOT ANSWER */}
<div style={{marginTop:32,background:'#fff',borderRadius:16,border:'1.5px solid #e8e8ed',padding:24}}>
  <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:16,flexWrap:'wrap',gap:12}}>
    <div>
      <div style={{fontSize:16,fontWeight:700,color:'#1d1d1f'}}>💬 Chat: Unanswered Questions</div>
      <div style={{fontSize:12,color:'#888',marginTop:2}}>What visitors asked that the chat assistant could not answer. Add the answer to lib/knowledge.js.</div>
    </div>
    <button onClick={fetchChatLog} disabled={chatLoading || !password}
      style={{background: chatLoading || !password ? '#ccc' : '#DC143C',color:'#fff',border:'none',padding:'10px 20px',borderRadius:10,fontSize:13,fontWeight:700,cursor:'pointer'}}>
      {chatLoading ? '⏳ Loading...' : '🔄 Load Questions'}
    </button>
  </div>
  {chatError && <div style={{color:'#C62828',fontSize:13}}>{chatError}</div>}
  {chatItems && chatItems.length === 0 && <div style={{color:'#888',fontSize:13}}>No unanswered questions yet.</div>}
  {chatItems && chatItems.length > 0 && (
    <div style={{display:'flex',flexDirection:'column',gap:8}}>
      {chatItems.map((it, i) => (
        <div key={i} style={{border:'1px solid #f0f0f0',borderRadius:10,padding:'10px 12px'}}>
          <div style={{fontSize:14,color:'#1d1d1f'}}>{it.q}</div>
          <div style={{fontSize:11,color:'#999',marginTop:4}}>{new Date(it.at).toLocaleString()} {it.page ? '· ' + it.page : ''}</div>
        </div>
      ))}
    </div>
  )}
</div>

    {/* EDIT CUSTOMER MODAL */}
{editingCustomer && (
  <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,.5)',zIndex:9999,display:'flex',alignItems:'center',justifyContent:'center',padding:16}}>
    <div style={{background:'#fff',borderRadius:20,padding:28,maxWidth:480,width:'100%',boxShadow:'0 20px 60px rgba(0,0,0,.2)'}}>
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:20}}>
        <div style={{fontSize:16,fontWeight:700,color:'#1d1d1f'}}>✏️ Edit Customer Notes</div>
        <button onClick={() => setEditingCustomer(null)}
          style={{background:'#f5f5f7',border:'none',borderRadius:'50%',width:32,height:32,cursor:'pointer',fontSize:16}}>
          ✕
        </button>
      </div>
      <div style={{fontSize:12,color:'#888',marginBottom:16}}>{editingCustomer.email}</div>
      <div style={{display:'flex',flexDirection:'column',gap:12}}>
        <div>
          <label style={{fontSize:12,fontWeight:700,color:'#555',display:'block',marginBottom:4}}>Name</label>
          <input
            type="text"
            placeholder="Customer name"
            value={editForm.name}
            onChange={e => setEditForm({...editForm, name: e.target.value})}
            style={{width:'100%',padding:'10px 12px',borderRadius:8,border:'1.5px solid #e8e8ed',fontSize:13,outline:'none'}}
          />
        </div>
        <div>
          <label style={{fontSize:12,fontWeight:700,color:'#555',display:'block',marginBottom:4}}>Phone / WhatsApp</label>
          <input
            type="text"
            placeholder="e.g. 9812345678"
            value={editForm.phone}
            onChange={e => setEditForm({...editForm, phone: e.target.value})}
            style={{width:'100%',padding:'10px 12px',borderRadius:8,border:'1.5px solid #e8e8ed',fontSize:13,outline:'none'}}
          />
        </div>
        <div>
          <label style={{fontSize:12,fontWeight:700,color:'#555',display:'block',marginBottom:4}}>Notes</label>
          <textarea
            placeholder="e.g. YouTube creator, bought Founders Pack, follow up in October"
            value={editForm.notes}
            onChange={e => setEditForm({...editForm, notes: e.target.value})}
            style={{width:'100%',padding:'10px 12px',borderRadius:8,border:'1.5px solid #e8e8ed',fontSize:13,outline:'none',resize:'vertical',minHeight:80}}
          />
        </div>
        <div>
          <label style={{fontSize:12,fontWeight:700,color:'#555',display:'block',marginBottom:4}}>Tags (comma separated)</label>
          <input
            type="text"
            placeholder="e.g. VIP, YouTube Creator, Enterprise"
            value={editForm.tags}
            onChange={e => setEditForm({...editForm, tags: e.target.value})}
            style={{width:'100%',padding:'10px 12px',borderRadius:8,border:'1.5px solid #e8e8ed',fontSize:13,outline:'none'}}
          />
        </div>
        {editMessage && (
          <div style={{fontSize:13,fontWeight:600,color: editMessage.includes('✅') ? '#34C759' : '#DC143C'}}>
            {editMessage}
          </div>
        )}
        <div style={{display:'flex',gap:8,marginTop:4}}>
          <button
            onClick={saveCustomerNotes}
            disabled={editSaving}
            style={{flex:1,background: editSaving ? '#ccc' : '#DC143C',color:'#fff',border:'none',padding:'12px',borderRadius:10,fontSize:14,fontWeight:700,cursor: editSaving ? 'not-allowed' : 'pointer'}}>
            {editSaving ? '⏳ Saving...' : '💾 Save Notes'}
          </button>
          <button
            onClick={() => setEditingCustomer(null)}
            style={{background:'#f5f5f7',color:'#555',border:'none',padding:'12px 20px',borderRadius:10,fontSize:14,fontWeight:600,cursor:'pointer'}}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  </div>
)}
    </>
  )
}
