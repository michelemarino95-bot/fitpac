import { useState, useRef, useCallback } from 'react'

// ─── CONSTANTS ───────────────────────────────────────────────────────────────
const DAYS = ['L','M','M','G','V','S','D']
const TODAY_IDX = 4
const EMOJIS = ['🏋️','🏃','🧘','🚴','🏊','📚','🎯','🌅','🥗','🧠','⚽','🎾']
const PENALTIES = [1,2,5,10,20,50]

// ─── MOCK FEED PHOTOS (placeholder gradients as data URIs) ───────────────────
const MOCK_POSTS = [
  { id:1, userId:2, userName:'Luca',   roomId:1, roomName:'Palestra Gang', roomEmoji:'🏋️',
    caption:'Giornata di spalle 💪 PR sul lento avanti!',
    photo: 'linear-gradient(135deg,#1a1a2e,#16213e,#0f3460)',
    likes:7, time:'2h fa', avatar:null, avatarColor:'#a07fff' },
  { id:2, userId:3, userName:'Sara',   roomId:1, roomName:'Palestra Gang', roomEmoji:'🏋️',
    caption:'5km in 24 minuti, nuovo record 🔥',
    photo: 'linear-gradient(135deg,#0f2027,#203a43,#2c5364)',
    likes:12, time:'4h fa', avatar:null, avatarColor:'#ff4d6d' },
  { id:3, userId:5, userName:'Marco',  roomId:2, roomName:'Run Club',      roomEmoji:'🏃',
    caption:'Alba in Sempione, meglio di così...',
    photo: 'linear-gradient(135deg,#f7971e,#e35d5b,#c0392b)',
    likes:19, time:'ieri', avatar:null, avatarColor:'#ffb400' },
  { id:4, userId:4, userName:'Giulia', roomId:1, roomName:'Palestra Gang', roomEmoji:'🏋️',
    caption:'Finalmente back squat 60kg! 🎉',
    photo: 'linear-gradient(135deg,#134e5e,#71b280)',
    likes:9, time:'ieri', avatar:null, avatarColor:'#00c8ff' },
  { id:5, userId:7, userName:'Elena',  roomId:3, roomName:'Meditazione',   roomEmoji:'🧘',
    caption:'20 minuti di meditazione al mattino. La mente è tutto.',
    photo: 'linear-gradient(135deg,#360033,#0b8793)',
    likes:5, time:'2 giorni fa', avatar:null, avatarColor:'#ff64c8' },
]

const INITIAL_ROOMS = [
  { id:1, name:'Palestra Gang', emoji:'🏋️', goal:'Palestra', freq:3, penalty:5, duration:6,
    pot:30, weeksLeft:18,
    members:[
      { id:1, name:'Michele', score:5, streak:3, penaltyPaid:5,  checkins:[true,true,false,true,true,false,false] },
      { id:2, name:'Luca',    score:2, streak:1, penaltyPaid:15, checkins:[true,false,false,true,false,false,false] },
      { id:3, name:'Sara',    score:6, streak:6, penaltyPaid:0,  checkins:[true,true,true,true,true,true,false] },
      { id:4, name:'Giulia',  score:3, streak:1, penaltyPaid:10, checkins:[true,true,false,false,true,false,false] },
    ], checkedToday:false },
  { id:2, name:'Run Club', emoji:'🏃', goal:'Corsa', freq:4, penalty:10, duration:3,
    pot:60, weeksLeft:8,
    members:[
      { id:1, name:'Michele', score:7, streak:4, penaltyPaid:10, checkins:[true,true,true,false,true,false,false] },
      { id:5, name:'Marco',   score:9, streak:8, penaltyPaid:0,  checkins:[true,true,true,true,true,false,false] },
      { id:6, name:'Chiara',  score:4, streak:2, penaltyPaid:30, checkins:[true,false,false,true,false,false,false] },
    ], checkedToday:true },
  { id:3, name:'Meditazione', emoji:'🧘', goal:'Meditazione', freq:5, penalty:2, duration:12,
    pot:8, weeksLeft:40,
    members:[
      { id:1, name:'Michele', score:12, streak:5, penaltyPaid:2, checkins:[true,true,false,true,true,false,false] },
      { id:7, name:'Elena',   score:15, streak:10,penaltyPaid:0, checkins:[true,true,true,true,true,false,false] },
    ], checkedToday:false },
]

// ─── AVATAR COLORS ───────────────────────────────────────────────────────────
const AV_PALETTE = ['#ff5c35','#a07fff','#ff4d6d','#00c8ff','#ffb400','#00ffb4','#ff64c8']
function avColor(id) { return AV_PALETTE[(id-1) % AV_PALETTE.length] }

// ─── SHARED PRIMITIVES ───────────────────────────────────────────────────────

const T = {
  // typography
  h1:  { fontFamily:'var(--fd)', fontSize:28, fontWeight:700, letterSpacing:'-.5px' },
  h2:  { fontFamily:'var(--fd)', fontSize:22, fontWeight:700 },
  h3:  { fontFamily:'var(--fd)', fontSize:17, fontWeight:700 },
  cap: { fontSize:10, letterSpacing:'2px', textTransform:'uppercase', color:'var(--mu2)' },
  sm:  { fontSize:11, color:'var(--mu2)', lineHeight:1.6 },
}

const card = (extra={}) => ({
  background:'var(--s1)', border:'1px solid var(--bd)',
  borderRadius:20, ...extra,
})

function Grain() {
  return <div style={{ position:'fixed', inset:0, pointerEvents:'none', zIndex:998, opacity:.3,
    backgroundImage:`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.75' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.07'/%3E%3C/svg%3E")` }}/>
}

function Toast({ msg, show }) {
  return <div style={{
    position:'fixed', top:16, left:'50%', zIndex:600,
    transform:`translateX(-50%) translateY(${show?0:-100}px)`,
    background:'var(--acc)', color:'#fff', padding:'11px 22px',
    borderRadius:100, fontSize:13, fontWeight:700,
    transition:'transform .4s cubic-bezier(.34,1.56,.64,1)',
    whiteSpace:'nowrap', boxShadow:'0 4px 28px rgba(255,92,53,.4)', display:'flex', gap:8, alignItems:'center',
  }}>{msg}</div>
}

function Overlay({ children, onBg }) {
  return <div onClick={e=>e.target===e.currentTarget&&onBg&&onBg()} style={{
    position:'fixed', inset:0, background:'rgba(0,0,0,.88)', zIndex:300,
    display:'flex', alignItems:'flex-end',
  }}>
    <style>{`
      @keyframes sup{from{transform:translateY(100%)}to{transform:translateY(0)}}
      @keyframes fdin{from{opacity:0}to{opacity:1}}
      @keyframes rp{0%{transform:scale(.4);opacity:1}100%{transform:scale(1.6);opacity:0}}
      @keyframes sp{to{transform:rotate(360deg)}}
      @keyframes pop{from{transform:scale(.8);opacity:0}to{transform:scale(1);opacity:1}}
      @keyframes hb{0%,100%{transform:scale(1)}50%{transform:scale(1.15)}}
    `}</style>
    {children}
  </div>
}

function Sheet({ children, style={} }) {
  return <div style={{
    width:'100%', maxWidth:430, margin:'0 auto',
    background:'var(--s1)', borderRadius:'28px 28px 0 0',
    padding:'20px 22px 44px', borderTop:'1px solid var(--bd)',
    animation:'sup .3s cubic-bezier(.34,1.56,.64,1)',
    maxHeight:'92vh', overflowY:'auto', ...style,
  }}>{children}</div>
}

function Handle() {
  return <div style={{ width:36, height:4, background:'var(--bd2)', borderRadius:4, margin:'0 auto 16px' }}/>
}

function Lbl({ children }) {
  return <p style={{ ...T.cap, marginBottom:8 }}>{children}</p>
}

function Input({ style={}, ...props }) {
  return <input style={{
    width:'100%', background:'var(--s2)', border:'1px solid var(--bd)',
    borderRadius:12, padding:'13px 14px', color:'var(--tx)',
    fontSize:14, outline:'none', marginBottom:14, transition:'border-color .2s',
    ...style,
  }} {...props}
  onFocus={e=>e.target.style.borderColor='rgba(255,92,53,.5)'}
  onBlur={e=>e.target.style.borderColor='var(--bd)'}
  />
}

function Btn({ children, variant='primary', style={}, ...props }) {
  const base = {
    width:'100%', padding:'15px', borderRadius:14, border:'none',
    fontSize:15, fontWeight:700, display:'flex', alignItems:'center',
    justifyContent:'center', gap:8, transition:'all .2s', ...style,
  }
  const variants = {
    primary:  { background:'var(--acc)', color:'#fff' },
    ghost:    { background:'transparent', color:'var(--mu2)', border:'none' },
    outline:  { background:'transparent', color:'var(--acc)', border:'1px solid rgba(255,92,53,.35)' },
    danger:   { background:'rgba(255,77,109,.15)', color:'#ff4d6d', border:'1px solid rgba(255,77,109,.3)' },
    dark:     { background:'var(--s2)', color:'var(--tx)', border:'1px solid var(--bd)' },
  }
  return <button style={{ ...base, ...variants[variant] }} {...props}>{children}</button>
}

function Spin() {
  return <span style={{ display:'inline-block', animation:'sp 1s linear infinite', fontSize:18 }}>⟳</span>
}

// ─── AVATAR ──────────────────────────────────────────────────────────────────
function Avatar({ user, size=40, style={} }) {
  const color = avColor(user?.id||1)
  if (user?.photo) {
    return <img src={user.photo} style={{ width:size, height:size, borderRadius:'50%', objectFit:'cover', flexShrink:0, ...style }} alt={user.name}/>
  }
  return (
    <div style={{
      width:size, height:size, borderRadius:'50%', flexShrink:0,
      background:`${color}22`, border:`1.5px solid ${color}55`,
      display:'flex', alignItems:'center', justifyContent:'center',
      fontWeight:700, fontSize:size*0.36, color, ...style,
    }}>
      {(user?.name||'?')[0].toUpperCase()}
    </div>
  )
}

// ─── PHOTO PICKER ────────────────────────────────────────────────────────────
function PhotoPicker({ onPhoto, label='Aggiungi foto', size=80, current=null }) {
  const ref = useRef()
  function handleFile(e) {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = ev => onPhoto(ev.target.result)
    reader.readAsDataURL(file)
  }
  return (
    <div onClick={()=>ref.current.click()} style={{
      width:size, height:size, borderRadius: size>60?'50%':16,
      background: current ? 'transparent' : 'var(--s2)',
      border: `2px dashed ${current?'transparent':'var(--bd2)'}`,
      display:'flex', alignItems:'center', justifyContent:'center',
      cursor:'pointer', overflow:'hidden', flexShrink:0,
      transition:'all .2s', position:'relative',
    }}>
      {current
        ? <img src={current} style={{ width:'100%', height:'100%', objectFit:'cover' }}/>
        : <div style={{ textAlign:'center', color:'var(--mu2)', fontSize:11 }}>
            <div style={{ fontSize:22, marginBottom:4 }}>📷</div>
            <div>{label}</div>
          </div>
      }
      {current && (
        <div style={{
          position:'absolute', inset:0, background:'rgba(0,0,0,.4)',
          display:'flex', alignItems:'center', justifyContent:'center',
          opacity:0, transition:'opacity .2s',
        }}
        onMouseEnter={e=>e.currentTarget.style.opacity=1}
        onMouseLeave={e=>e.currentTarget.style.opacity=0}
        >
          <span style={{ fontSize:20 }}>✏️</span>
        </div>
      )}
      <input ref={ref} type="file" accept="image/*" style={{ display:'none' }} onChange={handleFile}/>
    </div>
  )
}

// ─── GPS MODAL ───────────────────────────────────────────────────────────────
function GPSModal({ room, onConfirm, onCancel }) {
  const [step, setStep] = useState(0)
  const [prog, setProg] = useState(0)
  useState(()=>{
    const t=[setTimeout(()=>setStep(1),1400),setTimeout(()=>setStep(2),2500),setTimeout(()=>setStep(3),4100)]
    return()=>t.forEach(clearTimeout)
  })
  useState(()=>{
    if(step!==2)return; let p=0
    const iv=setInterval(()=>{p+=6;setProg(Math.min(p,100));if(p>=100)clearInterval(iv)},100)
    return()=>clearInterval(iv)
  })
  const labels=['Ricerca GPS…','Posizione trovata!','Verifica presenza…','✓ Sei in zona!']
  const icons=['🔍','📍','📍','✅']
  return (
    <Overlay onBg={onCancel}>
      <Sheet>
        <Handle/>
        <p style={{...T.h2,marginBottom:6}}>Check-in GPS 📍</p>
        <p style={{...T.sm,marginBottom:20}}>Verifica per <b style={{color:'var(--tx)'}}>{room.name}</b> · min. 30 min in loco.</p>
        <div style={{ width:90,height:90,margin:'0 auto 18px',position:'relative',display:'flex',alignItems:'center',justifyContent:'center' }}>
          {step===0&&[0,1,2].map(i=><div key={i} style={{ position:'absolute',inset:0,borderRadius:'50%',border:'2px solid var(--acc)',animation:`rp 1.5s ease-out ${i*.5}s infinite`}}/>)}
          <div style={{ width:32,height:32,background:'var(--acc)',borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',fontSize:16,zIndex:1 }}>{icons[step]}</div>
        </div>
        <div style={{ background:'var(--s2)',borderRadius:14,padding:'13px 15px',marginBottom:16 }}>
          {[['Luogo',step<1?'…':'Virgin Active Duomo'],['Distanza',step<1?'…':'8m'],['Stato',labels[step]]].map(([k,v])=>(
            <div key={k} style={{ display:'flex',justifyContent:'space-between',lineHeight:2,fontSize:11 }}>
              <span style={{color:'var(--mu2)'}}>{k}</span>
              <span style={{color:'var(--acc)',fontWeight:600}}>{v}</span>
            </div>
          ))}
        </div>
        {step===2&&<div style={{height:4,background:'var(--bd)',borderRadius:4,marginBottom:16,overflow:'hidden'}}><div style={{height:'100%',width:`${prog}%`,background:'var(--acc)',transition:'width .3s'}}/></div>}
        <Btn disabled={step<3} style={{opacity:step<3?.4:1,cursor:step<3?'not-allowed':'pointer',marginBottom:10}} onClick={onConfirm}>
          {step<3?<Spin/>:'✓ Registra check-in'}
        </Btn>
        <Btn variant="ghost" onClick={onCancel}>Annulla</Btn>
      </Sheet>
    </Overlay>
  )
}

// ─── POST PHOTO MODAL ────────────────────────────────────────────────────────
function PostPhotoModal({ room, user, onPost, onSkip }) {
  const [photo, setPhoto] = useState(null)
  const [caption, setCaption] = useState('')
  const [posting, setPosting] = useState(false)

  function submit() {
    if (!photo && !caption) { onSkip(); return }
    setPosting(true)
    setTimeout(() => {
      onPost({ photo, caption })
    }, 1000)
  }

  return (
    <Overlay onBg={onSkip}>
      <Sheet>
        <Handle/>
        <p style={{...T.h2,marginBottom:4}}>Condividi il momento 📸</p>
        <p style={{...T.sm,marginBottom:20}}>Check-in confermato in <b style={{color:'var(--tx)'}}>{room.emoji} {room.name}</b>. Vuoi pubblicare una foto?</p>

        {/* Photo area */}
        <div style={{ display:'flex', justifyContent:'center', marginBottom:16 }}>
          <PhotoPicker
            onPhoto={setPhoto}
            current={photo}
            label={'Scatta o carica'}
            size={240}
          />
        </div>

        {/* Caption */}
        <Lbl>Didascalia</Lbl>
        <textarea
          value={caption}
          onChange={e=>setCaption(e.target.value)}
          placeholder={`Racconta la tua sessione di ${room.goal}…`}
          rows={3}
          style={{
            width:'100%', background:'var(--s2)', border:'1px solid var(--bd)',
            borderRadius:12, padding:'12px 14px', color:'var(--tx)',
            fontSize:14, outline:'none', resize:'none', marginBottom:16,
            lineHeight:1.5, fontFamily:'var(--fh)',
          }}
          onFocus={e=>e.target.style.borderColor='rgba(255,92,53,.5)'}
          onBlur={e=>e.target.style.borderColor='var(--bd)'}
        />

        <Btn style={{marginBottom:10}} onClick={submit} disabled={posting}>
          {posting ? <Spin/> : (photo||caption) ? '📤 Pubblica nel feed' : '⏭ Salta'}
        </Btn>
        <Btn variant="ghost" onClick={onSkip}>Salta per ora</Btn>
      </Sheet>
    </Overlay>
  )
}

// ─── PAYMENT MODAL ───────────────────────────────────────────────────────────
function PaymentModal({ amount, roomName, onClose }) {
  const [stage, setStage] = useState('choose')
  const [method, setMethod] = useState(null)
  const methods = [
    {ic:'🍎',name:'Apple Pay',sub:'Face ID · istantaneo'},
    {ic:'🅿️',name:'PayPal',sub:'Saldo o carta collegata'},
    {ic:'💳',name:'Carta di credito',sub:'Visa · Mastercard · Amex'},
    {ic:'🏦',name:'Bonifico SEPA',sub:'Addebito diretto bancario'},
  ]
  function pay(m){setMethod(m);setStage('processing');setTimeout(()=>setStage('done'),2000)}
  return (
    <Overlay onBg={stage==='done'?onClose:null}>
      <Sheet>
        <Handle/>
        {stage==='choose'&&<>
          <p style={{...T.h2,marginBottom:4}}>Paga penale 💸</p>
          <p style={{...T.sm,marginBottom:12}}><b style={{color:'var(--tx)'}}>{roomName}</b> · settimana non completata.</p>
          <p style={{ fontFamily:'var(--fd)',fontSize:52,color:'#ff4d6d',textAlign:'center',margin:'12px 0 20px' }}>€{amount}</p>
          {methods.map(m=>(
            <div key={m.name} onClick={()=>pay(m)} style={{ ...card(),padding:'14px 16px',display:'flex',alignItems:'center',gap:12,cursor:'pointer',marginBottom:10,transition:'border-color .15s' }}
            onMouseEnter={e=>e.currentTarget.style.borderColor='rgba(255,92,53,.4)'}
            onMouseLeave={e=>e.currentTarget.style.borderColor='var(--bd)'}
            >
              <span style={{fontSize:24}}>{m.ic}</span>
              <div style={{flex:1}}><p style={{fontWeight:700,fontSize:14}}>{m.name}</p><p style={{fontSize:10,color:'var(--mu2)'}}>{m.sub}</p></div>
              <span style={{color:'var(--mu2)',fontSize:18}}>›</span>
            </div>
          ))}
          <p style={{...T.sm,textAlign:'center',marginTop:8}}>Pagamento sicuro · fondi al montepremi della stanza</p>
        </>}
        {stage==='processing'&&<div style={{textAlign:'center',padding:'40px 0'}}>
          <div style={{fontSize:48,marginBottom:16}}>{method?.ic}</div>
          <p style={{fontWeight:700,fontSize:16,marginBottom:8}}>Elaborazione…</p>
          <Spin/>
        </div>}
        {stage==='done'&&<div style={{textAlign:'center',padding:'32px 0'}}>
          <div style={{fontSize:52,marginBottom:12,animation:'pop .4s ease'}}>✅</div>
          <p style={{...T.h2,marginBottom:8}}>Pagamento inviato</p>
          <p style={{...T.sm,marginBottom:24}}>€{amount} aggiunti al montepremi di <b style={{color:'var(--tx)'}}>{roomName}</b></p>
          <Btn onClick={onClose}>Chiudi</Btn>
        </div>}
      </Sheet>
    </Overlay>
  )
}

// ─── CREATE ROOM ─────────────────────────────────────────────────────────────
function CreateRoomModal({ onClose, onCreate }) {
  const [step, setStep] = useState(0)
  const [form, setForm] = useState({ name:'', emoji:'🏋️', goal:'', freq:3, penalty:5, duration:6 })
  const [inviteCode] = useState(Math.random().toString(36).slice(2,8).toUpperCase())
  const [copied, setCopied] = useState(false)
  const F = (k,v) => setForm(f=>({...f,[k]:v}))

  function next() {
    if(step===0&&(!form.name||!form.goal))return
    if(step===1){onCreate(form);setStep(2);return}
    onClose()
  }
  function copy(){
    navigator.clipboard?.writeText(`https://fitpact.app/join/${inviteCode}`).catch(()=>{})
    setCopied(true); setTimeout(()=>setCopied(false),2000)
  }

  return (
    <Overlay onBg={onClose}>
      <Sheet>
        <Handle/>
        <div style={{ display:'flex', gap:6, marginBottom:18 }}>
          {[0,1,2].map(i=><div key={i} style={{ flex:1,height:3,borderRadius:3,background:i<=step?'var(--acc)':'var(--bd)',transition:'background .3s' }}/>)}
        </div>
        <p style={{...T.h2,marginBottom:4}}>{['Nuova stanza','Imposta regole','Invita amici'][step]}</p>
        <p style={{...T.sm,marginBottom:18}}>{['Dai un nome alla sfida.','Queste regole valgono per tutti.','Manda il link su WhatsApp.'][step]}</p>

        {step===0&&<>
          <Lbl>Emoji</Lbl>
          <div style={{display:'flex',gap:8,flexWrap:'wrap',marginBottom:16}}>
            {EMOJIS.map(e=><div key={e} onClick={()=>F('emoji',e)} style={{ width:42,height:42,borderRadius:12,display:'flex',alignItems:'center',justifyContent:'center',fontSize:20,cursor:'pointer',transition:'all .15s',background:form.emoji===e?'rgba(255,92,53,.15)':'var(--s2)',border:`1px solid ${form.emoji===e?'var(--acc)':'var(--bd)'}`}}>{e}</div>)}
          </div>
          <Lbl>Nome stanza</Lbl>
          <Input placeholder="es. Palestra Marzo…" value={form.name} onChange={e=>F('name',e.target.value)}/>
          <Lbl>Obiettivo</Lbl>
          <Input placeholder="es. Palestra, Corsa, Yoga…" value={form.goal} onChange={e=>F('goal',e.target.value)}/>
        </>}

        {step===1&&<>
          <Lbl>Sessioni a settimana</Lbl>
          <div style={{display:'flex',alignItems:'center',gap:12,marginBottom:16}}>
            {['-','+'].map((l,i)=><div key={l} onClick={()=>F('freq',Math.max(1,Math.min(7,form.freq+(i?1:-1))))} style={{width:38,height:38,background:'var(--s2)',border:'1px solid var(--bd)',borderRadius:10,display:'flex',alignItems:'center',justifyContent:'center',cursor:'pointer',fontSize:20,userSelect:'none'}}>{l}</div>).reduce((a,b,i)=>[...a,i===1&&<span key="v" style={{fontSize:30,fontWeight:800,width:40,textAlign:'center'}}>{form.freq}</span>,b],[]).flat()}
            <span style={{fontSize:11,color:'var(--mu2)'}}>volte/settimana</span>
          </div>
          <Lbl>Penale per settimana mancata</Lbl>
          <div style={{display:'flex',gap:8,flexWrap:'wrap',marginBottom:16}}>
            {PENALTIES.map(p=><div key={p} onClick={()=>F('penalty',p)} style={{ padding:'8px 16px',borderRadius:100,fontSize:13,fontWeight:600,cursor:'pointer',transition:'all .15s',background:form.penalty===p?'rgba(255,92,53,.15)':'var(--s2)',border:`1px solid ${form.penalty===p?'var(--acc)':'var(--bd)'}`,color:form.penalty===p?'var(--acc)':'var(--tx)'}}>€{p}</div>)}
          </div>
          <Lbl>Durata sfida</Lbl>
          <div style={{display:'flex',alignItems:'center',gap:12,marginBottom:8}}>
            {['-','+'].map((l,i)=><div key={l} onClick={()=>F('duration',Math.max(1,Math.min(24,form.duration+(i?1:-1))))} style={{width:38,height:38,background:'var(--s2)',border:'1px solid var(--bd)',borderRadius:10,display:'flex',alignItems:'center',justifyContent:'center',cursor:'pointer',fontSize:20,userSelect:'none'}}>{l}</div>).reduce((a,b,i)=>[...a,i===1&&<span key="v" style={{fontSize:30,fontWeight:800,width:40,textAlign:'center'}}>{form.duration}</span>,b],[]).flat()}
            <span style={{fontSize:11,color:'var(--mu2)'}}>mesi</span>
          </div>
        </>}

        {step===2&&<>
          <div style={{...card(),padding:16,marginBottom:16}}>
            <p style={{...T.cap,marginBottom:6}}>Link invito</p>
            <p style={{fontSize:14,fontWeight:600,wordBreak:'break-all',color:'var(--acc)'}}>https://fitpact.app/join/{inviteCode}</p>
          </div>
          <Btn style={{marginBottom:10}} onClick={copy}>{copied?'✓ Copiato!':'📋 Copia link'}</Btn>
          <Btn style={{background:'#25D366',marginBottom:10}} onClick={()=>window.open(`https://wa.me/?text=Unisciti%20a%20Fitpact!%20https://fitpact.app/join/${inviteCode}`)}>
            💬 Condividi su WhatsApp
          </Btn>
        </>}

        <Btn variant={step===2?'ghost':'primary'} style={{marginTop:step===2?4:8}} onClick={next}>
          {step===0?'Continua →':step===1?'Crea stanza →':'Fatto'}
        </Btn>
        {step<2&&<Btn variant="ghost" onClick={onClose}>Annulla</Btn>}
      </Sheet>
    </Overlay>
  )
}

// ─── REGISTER / ONBOARDING ───────────────────────────────────────────────────
function RegisterScreen({ onDone }) {
  const [step, setStep] = useState(0) // 0=welcome, 1=info, 2=photo
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [photo, setPhoto] = useState(null)
  const [loading, setLoading] = useState(false)

  function nextStep() {
    if(step===1&&(!name||!email||!password))return
    if(step===2){ finish(); return }
    setStep(s=>s+1)
  }
  function finish() {
    setLoading(true)
    setTimeout(()=>onDone({ id:1, name:name||'Michele', email, photo }), 1200)
  }

  return (
    <div style={{ maxWidth:430, margin:'0 auto', minHeight:'100vh', background:'var(--bg)', display:'flex', flexDirection:'column' }}>
      <Grain/>

      {/* Brand header */}
      <div style={{ padding:'52px 32px 0', flex:1, display:'flex', flexDirection:'column' }}>

        {step===0&&<>
          {/* Logo */}
          <div style={{ marginBottom:48 }}>
            <div style={{ display:'inline-flex', alignItems:'center', gap:10, background:'var(--s1)', border:'1px solid var(--bd)', borderRadius:16, padding:'10px 18px' }}>
              <span style={{ fontSize:24 }}>⚡</span>
              <span style={{ fontFamily:'var(--fd)', fontSize:22, fontWeight:700, letterSpacing:'-.5px' }}>Fitpact</span>
            </div>
          </div>

          <p style={{ fontFamily:'var(--fd)', fontSize:38, fontWeight:700, lineHeight:1.15, marginBottom:16, letterSpacing:'-.5px' }}>
            La sfida<br/>
            <span style={{ color:'var(--acc)' }}>che non puoi</span><br/>
            perdere.
          </p>
          <p style={{ fontSize:14, color:'var(--mu2)', lineHeight:1.7, marginBottom:48 }}>
            Crea stanze con gli amici, traccia gli allenamenti, paga penali se non ti alleni. Chi vince, prende tutto.
          </p>

          {/* Features */}
          {[['📍','Check-in GPS verificato'],['💸','Penali automatiche'],['🏆','Montepremi al vincitore'],['📸','Feed foto del gruppo']].map(([ic,t])=>(
            <div key={t} style={{ display:'flex', alignItems:'center', gap:12, marginBottom:14 }}>
              <div style={{ width:36, height:36, background:'var(--s2)', borderRadius:10, display:'flex', alignItems:'center', justifyContent:'center', fontSize:18 }}>{ic}</div>
              <span style={{ fontSize:14, fontWeight:500 }}>{t}</span>
            </div>
          ))}

          <div style={{ marginTop:'auto', paddingBottom:48 }}>
            <Btn onClick={()=>setStep(1)} style={{marginBottom:12}}>Inizia gratis →</Btn>
            <p style={{...T.sm,textAlign:'center'}}>Hai già un account? <span style={{color:'var(--acc)',cursor:'pointer'}} onClick={()=>setStep(1)}>Accedi</span></p>
          </div>
        </>}

        {step===1&&<>
          <button onClick={()=>setStep(0)} style={{ background:'none',border:'none',color:'var(--mu2)',fontSize:13,marginBottom:24,textAlign:'left',padding:0 }}>← Indietro</button>
          <p style={{...T.h1,marginBottom:4}}>Crea il tuo account</p>
          <p style={{...T.sm,marginBottom:28}}>Ci vuole un minuto.</p>

          <Lbl>Nome</Lbl>
          <Input placeholder="Il tuo nome" value={name} onChange={e=>setName(e.target.value)}/>
          <Lbl>Email</Lbl>
          <Input type="email" placeholder="nome@email.com" value={email} onChange={e=>setEmail(e.target.value)}/>
          <Lbl>Password</Lbl>
          <Input type="password" placeholder="Min. 8 caratteri" value={password} onChange={e=>setPassword(e.target.value)}/>

          <Btn onClick={nextStep} disabled={!name||!email||!password} style={{opacity:(!name||!email||!password)?.5:1,marginTop:8}}>
            Continua →
          </Btn>
          <p style={{...T.sm,textAlign:'center',marginTop:14}}>
            Continuando accetti i <span style={{color:'var(--acc)'}}>Termini di servizio</span>
          </p>
        </>}

        {step===2&&<>
          <button onClick={()=>setStep(1)} style={{ background:'none',border:'none',color:'var(--mu2)',fontSize:13,marginBottom:24,textAlign:'left',padding:0 }}>← Indietro</button>
          <p style={{...T.h1,marginBottom:4}}>Foto profilo</p>
          <p style={{...T.sm,marginBottom:32}}>Aiuta i tuoi amici a riconoscerti nelle stanze.</p>

          <div style={{ display:'flex', justifyContent:'center', marginBottom:32 }}>
            <div style={{ position:'relative' }}>
              <PhotoPicker onPhoto={setPhoto} current={photo} size={120}/>
              {photo&&<div style={{ position:'absolute',bottom:4,right:4,width:28,height:28,background:'var(--acc)',borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',fontSize:14 }}>✓</div>}
            </div>
          </div>

          <div style={{ ...card({padding:14}), display:'flex', alignItems:'center', gap:12, marginBottom:32 }}>
            <Avatar user={{ id:1, name, photo }} size={44}/>
            <div>
              <p style={{ fontWeight:700, fontSize:15 }}>{name||'Il tuo nome'}</p>
              <p style={{ fontSize:11, color:'var(--mu2)' }}>Membro Fitpact</p>
            </div>
          </div>

          <Btn onClick={nextStep} disabled={loading} style={{marginBottom:12}}>
            {loading?<Spin/>:'🚀 Entra in Fitpact'}
          </Btn>
          <Btn variant="ghost" onClick={finish}>Salta, aggiungo dopo</Btn>
        </>}
      </div>
    </div>
  )
}

// ─── POST CARD ───────────────────────────────────────────────────────────────
function PostCard({ post, onLike }) {
  const [liked, setLiked] = useState(false)
  function like(){ setLiked(l=>!l); onLike(post.id) }

  return (
    <div style={{ ...card(), marginBottom:16, overflow:'hidden' }}>
      {/* Header */}
      <div style={{ display:'flex', alignItems:'center', gap:10, padding:'12px 14px' }}>
        <div style={{ width:36, height:36, borderRadius:'50%', background:`${post.avatarColor}22`, border:`1.5px solid ${post.avatarColor}55`, display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, fontSize:14, color:post.avatarColor, flexShrink:0, overflow:'hidden' }}>
          {post.userPhoto ? <img src={post.userPhoto} style={{width:'100%',height:'100%',objectFit:'cover'}}/> : post.userName[0]}
        </div>
        <div style={{ flex:1 }}>
          <p style={{ fontWeight:700, fontSize:13 }}>{post.userName}</p>
          <p style={{ fontSize:10, color:'var(--mu2)' }}>{post.roomEmoji} {post.roomName} · {post.time}</p>
        </div>
        <div style={{ background:'rgba(0,232,155,.1)', border:'1px solid rgba(0,232,155,.25)', borderRadius:100, padding:'3px 10px', fontSize:10, color:'var(--green)', fontWeight:600 }}>✓ check-in</div>
      </div>

      {/* Photo */}
      {post.photo && (
        typeof post.photo === 'string' && post.photo.startsWith('data:')
          ? <img src={post.photo} style={{ width:'100%', aspectRatio:'4/3', objectFit:'cover', display:'block' }}/>
          : <div style={{ width:'100%', aspectRatio:'4/3', background:post.photo }}/>
      )}

      {/* Caption + likes */}
      <div style={{ padding:'12px 14px 14px' }}>
        {post.caption&&<p style={{ fontSize:13, lineHeight:1.6, marginBottom:10 }}>{post.caption}</p>}
        <div style={{ display:'flex', alignItems:'center', gap:16 }}>
          <button onClick={like} style={{ background:'none', border:'none', display:'flex', alignItems:'center', gap:6, color:liked?'var(--acc)':'var(--mu2)', fontSize:13, fontWeight:600, animation:liked?'hb .3s ease':'' }}>
            {liked?'🔥':'🤍'} {post.likes+(liked?1:0)}
          </button>
          <span style={{ fontSize:11, color:'var(--mu2)' }}>💬 Commenta</span>
        </div>
      </div>
    </div>
  )
}

// ─── PROFILE SCREEN ──────────────────────────────────────────────────────────
function ProfileScreen({ user, posts, rooms, onUpdatePhoto, onLogout }) {
  const myPosts = posts.filter(p=>p.userId===1)
  const totalScore = rooms.reduce((a,r)=>{ const m=r.members.find(x=>x.id===1); return a+(m?.score||0) },0)
  const totalStreak = Math.max(...rooms.map(r=>r.members.find(x=>x.id===1)?.streak||0))

  return (
    <div style={{ paddingBottom:20 }}>
      {/* Cover + avatar */}
      <div style={{ background:'linear-gradient(135deg,#1a0a05,#2d1008,#0d0d12)', height:140, position:'relative', marginBottom:54 }}>
        <div style={{ position:'absolute', bottom:-44, left:20, display:'flex', alignItems:'flex-end', gap:14 }}>
          <div style={{ position:'relative' }}>
            <Avatar user={user} size={88} style={{ border:'3px solid var(--bg)' }}/>
            <div onClick={()=>document.getElementById('profile-photo-input').click()} style={{ position:'absolute', bottom:2, right:2, width:26, height:26, background:'var(--acc)', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', fontSize:13, cursor:'pointer' }}>✏️</div>
            <input id="profile-photo-input" type="file" accept="image/*" style={{display:'none'}} onChange={e=>{
              const file=e.target.files[0]; if(!file)return
              const r=new FileReader(); r.onload=ev=>onUpdatePhoto(ev.target.result); r.readAsDataURL(file)
            }}/>
          </div>
        </div>
      </div>

      <div style={{ padding:'0 20px' }}>
        <p style={{...T.h2,marginBottom:2}}>{user.name}</p>
        <p style={{...T.sm,marginBottom:18}}>{user.email}</p>

        {/* Stats */}
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:10, marginBottom:20 }}>
          {[['🏆',totalScore,'Punti'],['🔥',totalStreak,'Streak'],['📸',myPosts.length,'Post']].map(([ic,n,l])=>(
            <div key={l} style={{...card({padding:'12px 10px',textAlign:'center'})}}>
              <div style={{fontSize:20,marginBottom:4}}>{ic}</div>
              <div style={{fontFamily:'var(--fd)',fontSize:22,fontWeight:700,color:'var(--acc)'}}>{n}</div>
              <div style={{...T.cap,fontSize:9}}>{l}</div>
            </div>
          ))}
        </div>

        {/* My rooms */}
        <p style={{...T.cap,marginBottom:12}}>Le tue stanze ({rooms.length})</p>
        {rooms.map(r=>{
          const m=r.members.find(x=>x.id===1)
          return <div key={r.id} style={{...card({padding:'12px 14px',marginBottom:8,display:'flex',alignItems:'center',gap:12})}}>
            <span style={{fontSize:22}}>{r.emoji}</span>
            <div style={{flex:1}}><p style={{fontWeight:700,fontSize:13}}>{r.name}</p><p style={{fontSize:10,color:'var(--mu2)'}}>{m?.score||0} punti · streak {m?.streak||0}</p></div>
            <p style={{fontFamily:'var(--fd)',fontSize:16,fontWeight:700,color:'var(--acc)'}}>€{r.pot}</p>
          </div>
        })}

        {/* My posts */}
        {myPosts.length>0&&<>
          <p style={{...T.cap,margin:'20px 0 12px'}}>I tuoi post ({myPosts.length})</p>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,marginBottom:20}}>
            {myPosts.map(p=>(
              <div key={p.id} style={{aspectRatio:1,borderRadius:14,overflow:'hidden',background:'var(--s2)'}}>
                {p.photo&&(p.photo.startsWith('data:')
                  ?<img src={p.photo} style={{width:'100%',height:'100%',objectFit:'cover'}}/>
                  :<div style={{width:'100%',height:'100%',background:p.photo,display:'flex',alignItems:'flex-end',padding:8}}>
                    <span style={{fontSize:10,color:'rgba(255,255,255,.8)',background:'rgba(0,0,0,.4)',borderRadius:6,padding:'2px 6px'}}>{p.caption?.slice(0,20)}…</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </>}

        <Btn variant="danger" onClick={onLogout} style={{marginTop:8}}>Esci dall'account</Btn>
      </div>
    </div>
  )
}

// ─── RING ────────────────────────────────────────────────────────────────────
function Ring({ done, target, size=68 }) {
  const r=size/2-6, c=2*Math.PI*r, off=c*(1-Math.min(done/target,1))
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{flexShrink:0}}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="var(--bd)" strokeWidth="4"/>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="var(--acc)" strokeWidth="4"
        strokeLinecap="round" strokeDasharray={c} strokeDashoffset={off}
        style={{transformOrigin:'center',transform:'rotate(-90deg)',transition:'stroke-dashoffset 1s ease'}}/>
      <text x={size/2} y={size/2} fill="var(--acc)" fontSize="12" fontWeight="800"
        fontFamily="var(--fh)" dominantBaseline="middle" textAnchor="middle">{done}/{target}</text>
    </svg>
  )
}

// ─── MAIN APP ────────────────────────────────────────────────────────────────
export default function App() {
  const [user, setUser]           = useState(null)
  const [rooms, setRooms]         = useState(INITIAL_ROOMS)
  const [posts, setPosts]         = useState(MOCK_POSTS)
  const [tab, setTab]             = useState('feed')     // feed|rooms|detail|profile
  const [activeRoom, setActiveRoom] = useState(0)
  const [gpsModal, setGpsModal]   = useState(false)
  const [postModal, setPostModal] = useState(null)       // room object
  const [createModal, setCreateModal] = useState(false)
  const [payModal, setPayModal]   = useState(null)
  const [ciState, setCiState]     = useState({})
  const [toast, setToast]         = useState({ on:false, msg:'' })

  function showToast(msg) { setToast({on:true,msg}); setTimeout(()=>setToast(t=>({...t,on:false})),3000) }

  // ── checkin flow ──
  function openCheckin(idx) { setActiveRoom(idx); setGpsModal(true) }

  function confirmGPS() {
    const room = rooms[activeRoom]
    setGpsModal(false)
    setCiState(s=>({...s,[room.id]:'loading'}))
    setTimeout(()=>{
      setCiState(s=>({...s,[room.id]:'done'}))
      setRooms(rs=>rs.map(r=>r.id!==room.id?r:{
        ...r, checkedToday:true,
        members:r.members.map(m=>m.id!==1?m:{
          ...m, score:m.score+1, streak:m.streak+1,
          checkins:m.checkins.map((v,i)=>i===TODAY_IDX?true:v),
        }),
      }))
      setPostModal(room)
    },1600)
  }

  function handlePost({ photo, caption }) {
    if (photo || caption) {
      const room = postModal
      const newPost = {
        id: Date.now(), userId:1, userName:user?.name||'Michele',
        roomId:room.id, roomName:room.name, roomEmoji:room.emoji,
        caption, photo, likes:0, time:'adesso',
        userPhoto: user?.photo||null,
        avatarColor: 'var(--acc)',
      }
      setPosts(p=>[newPost,...p])
      showToast('📸 Post pubblicato!')
    } else {
      showToast('✅ Check-in registrato!')
    }
    setPostModal(null)
  }

  function handleCreate(data) {
    const nr = {
      id:Date.now(), ...data, pot:0, weeksLeft:data.duration*4,
      members:[{id:1,name:user?.name||'Michele',score:0,streak:0,penaltyPaid:0,checkins:Array(7).fill(false)}],
      checkedToday:false,
    }
    setRooms(r=>[...r,nr])
    showToast(`✅ Stanza "${data.name}" creata!`)
  }

  function likePost(id) {
    setPosts(ps=>ps.map(p=>p.id===id?{...p,likes:p.likes+1}:p))
  }

  const room = rooms[activeRoom]
  const me = room?.members.find(m=>m.id===1)
  const doneW = me?.checkins.filter(Boolean).length||0
  const sorted = room?[...room.members].sort((a,b)=>b.score-a.score):[]
  const totalPot = rooms.reduce((a,r)=>a+r.pot,0)
  const pending = rooms.filter(r=>{ const m=r.members.find(x=>x.id===1); return m&&m.checkins.filter(Boolean).length<r.freq&&!r.checkedToday })

  // ── not logged in ──
  if (!user) return <RegisterScreen onDone={u=>{setUser(u);showToast(`Benvenuto su Fitpact, ${u.name}! 🎉`)}}/>

  return (
    <div style={{ maxWidth:430, margin:'0 auto', minHeight:'100vh', background:'var(--bg)', paddingBottom:90, position:'relative' }}>
      <Grain/>
      <Toast msg={toast.msg} show={toast.on}/>

      {gpsModal&&<GPSModal room={room} onConfirm={confirmGPS} onCancel={()=>setGpsModal(false)}/>}
      {postModal&&<PostPhotoModal room={postModal} user={user} onPost={handlePost} onSkip={()=>{ setPostModal(null); showToast('✅ Check-in registrato!') }}/>}
      {createModal&&<CreateRoomModal onClose={()=>setCreateModal(false)} onCreate={handleCreate}/>}
      {payModal&&<PaymentModal amount={payModal.amount} roomName={payModal.roomName} onClose={()=>setPayModal(null)}/>}

      {/* ── HEADER ── */}
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'20px 20px 0' }}>
        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
          <span style={{ fontSize:20 }}>⚡</span>
          <span style={{ fontFamily:'var(--fd)', fontSize:22, fontWeight:700, letterSpacing:'-.5px' }}>Fitpact</span>
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
          {pending.length>0&&<div style={{ background:'rgba(255,77,109,.15)', border:'1px solid rgba(255,77,109,.3)', borderRadius:100, padding:'4px 10px', fontSize:11, color:'#ff4d6d', fontWeight:700 }}>⚠️ {pending.length} penale</div>}
          <div onClick={()=>setTab('profile')} style={{ cursor:'pointer' }}>
            <Avatar user={user} size={36}/>
          </div>
        </div>
      </div>

      {/* ══ FEED ══ */}
      {tab==='feed'&&<>
        <p style={{...T.cap,padding:'20px 20px 12px'}}>Feed · {posts.length} post</p>
        <div style={{padding:'0 20px'}}>
          {posts.map(p=><PostCard key={p.id} post={p} onLike={likePost}/>)}
        </div>
      </>}

      {/* ══ ROOMS ══ */}
      {tab==='rooms'&&<>
        {pending.length>0&&(
          <div style={{ margin:'16px 20px 0', background:'rgba(255,77,109,.07)', border:'1px solid rgba(255,77,109,.25)', borderRadius:16, padding:'14px 16px' }}>
            <p style={{ fontSize:12, color:'#ff8090', fontWeight:600, marginBottom:10 }}>⚠️ Penali in scadenza domenica</p>
            {pending.map(r=>(
              <div key={r.id} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:6 }}>
                <span style={{fontSize:12}}>{r.emoji} {r.name}</span>
                <button onClick={()=>setPayModal({amount:r.penalty,roomName:r.name})} style={{ background:'#ff4d6d', color:'#fff', border:'none', borderRadius:100, padding:'4px 12px', fontSize:11, fontWeight:700 }}>Paga €{r.penalty}</button>
              </div>
            ))}
          </div>
        )}

        <p style={{...T.cap,padding:'20px 20px 10px'}}>Le tue stanze ({rooms.length})</p>
        <div style={{ display:'flex', gap:12, padding:'0 20px', overflowX:'auto', paddingBottom:4 }}>
          {rooms.map((r,i)=>{
            const myM=r.members.find(m=>m.id===1)
            return <div key={r.id} onClick={()=>{setActiveRoom(i);setTab('detail')}} style={{ flexShrink:0, width:220, ...card(), padding:16, cursor:'pointer', transition:'all .2s', border:`1px solid ${r.checkedToday?'rgba(255,92,53,.35)':'var(--bd)'}`, background:r.checkedToday?'rgba(255,92,53,.04)':'var(--s1)', position:'relative', overflow:'hidden' }}>
              <div style={{ position:'absolute', top:-30, right:-30, width:80, height:80, background:'radial-gradient(circle,rgba(255,92,53,.08),transparent 70%)', borderRadius:'50%', pointerEvents:'none' }}/>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:10 }}>
                <span style={{fontSize:28}}>{r.emoji}</span>
                <span style={{ fontSize:9, letterSpacing:1, textTransform:'uppercase', padding:'3px 8px', borderRadius:100, background:r.checkedToday?'rgba(0,232,155,.12)':'rgba(255,77,109,.1)', color:r.checkedToday?'var(--green)':'#ff4d6d' }}>
                  {r.checkedToday?'✓ fatto':'da fare'}
                </span>
              </div>
              <p style={{fontSize:16,fontWeight:700,marginBottom:2}}>{r.name}</p>
              <p style={{fontSize:10,color:'var(--mu2)',marginBottom:12}}>{r.members.length} membri · €{r.penalty}/sett.</p>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:8}}>
                {[['€'+r.pot,'Pot'],[(myM?.score||0)+'','Punti'],[r.weeksLeft+'','Sett.']].map(([n,l])=>(
                  <div key={l} style={{background:'var(--s2)',borderRadius:10,padding:7,textAlign:'center'}}>
                    <div style={{fontSize:15,fontWeight:800,color:'var(--acc)'}}>{n}</div>
                    <div style={{fontSize:8,color:'var(--mu2)',textTransform:'uppercase',letterSpacing:1}}>{l}</div>
                  </div>
                ))}
              </div>
            </div>
          })}
          <div onClick={()=>setCreateModal(true)} style={{ flexShrink:0, width:110, minHeight:160, background:'transparent', border:'1.5px dashed var(--bd2)', borderRadius:20, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:6, cursor:'pointer', color:'var(--mu2)', fontSize:11 }}>
            <span style={{fontSize:26}}>＋</span><span>Nuova</span>
          </div>
        </div>

        {/* Quick checkin */}
        <p style={{...T.cap,padding:'20px 20px 10px'}}>Check-in rapido</p>
        <div style={{padding:'0 20px'}}>
          {rooms.filter(r=>!r.checkedToday).length===0
            ?<div style={{textAlign:'center',padding:'20px 0',color:'var(--mu2)',fontSize:13}}>🎉 Tutti i check-in completati oggi!</div>
            :rooms.map((r,i)=>{
              if(r.checkedToday)return null
              const st=ciState[r.id]||'idle'
              return <div key={r.id} style={{...card({padding:'13px 15px',marginBottom:10,display:'flex',alignItems:'center',gap:12})}}>
                <span style={{fontSize:22}}>{r.emoji}</span>
                <div style={{flex:1}}>
                  <p style={{fontWeight:700,fontSize:14}}>{r.name}</p>
                  <p style={{fontSize:10,color:'var(--mu2)'}}>{r.freq}×/sett · €{r.penalty} penale</p>
                </div>
                <button onClick={()=>openCheckin(i)} disabled={st!=='idle'} style={{ padding:'8px 14px', borderRadius:100, border:'none', fontWeight:700, fontSize:12, fontFamily:'var(--fh)', whiteSpace:'nowrap', background:st==='done'?'transparent':st==='loading'?'var(--s2)':'var(--acc)', color:st==='done'?'var(--acc)':st==='loading'?'var(--tx)':'#fff', borderWidth:1, borderStyle:'solid', borderColor:st==='done'?'rgba(255,92,53,.3)':st==='loading'?'var(--bd)':'transparent', cursor:st!=='idle'?'not-allowed':'pointer' }}>
                  {st==='loading'?<Spin/>:st==='done'?'✓ fatto':'📍 Entra'}
                </button>
              </div>
            })
          }
        </div>
      </>}

      {/* ══ DETAIL ══ */}
      {tab==='detail'&&room&&<>
        <div style={{ display:'flex', alignItems:'center', gap:12, padding:'16px 20px 0' }}>
          <button onClick={()=>setTab('rooms')} style={{ background:'var(--s2)', border:'1px solid var(--bd)', borderRadius:10, padding:'6px 12px', color:'var(--tx)', fontSize:13 }}>←</button>
          <p style={{fontFamily:'var(--fd)',fontWeight:700,fontSize:18}}>{room.emoji} {room.name}</p>
        </div>
        <div style={{ display:'flex', gap:8, padding:'12px 20px 0', overflowX:'auto' }}>
          {rooms.map((r,i)=>(
            <div key={r.id} onClick={()=>setActiveRoom(i)} style={{ flexShrink:0, padding:'7px 14px', borderRadius:100, fontSize:12, fontWeight:600, border:`1px solid ${i===activeRoom?'rgba(255,92,53,.4)':'var(--bd)'}`, background:i===activeRoom?'rgba(255,92,53,.1)':'var(--s1)', color:i===activeRoom?'var(--acc)':'var(--tx)', cursor:'pointer', whiteSpace:'nowrap' }}>{r.emoji} {r.name}</div>
          ))}
        </div>
        <div style={{padding:'14px 20px 0'}}>
          {/* header */}
          <div style={{...card({padding:20,marginBottom:14,position:'relative',overflow:'hidden'})}}>
            <div style={{position:'absolute',bottom:-40,right:-40,width:120,height:120,background:'radial-gradient(circle,rgba(255,92,53,.07),transparent 70%)',borderRadius:'50%',pointerEvents:'none'}}/>
            <div style={{display:'flex',alignItems:'center',gap:12,marginBottom:16}}>
              <span style={{fontSize:34}}>{room.emoji}</span>
              <div><p style={{fontFamily:'var(--fd)',fontSize:22,fontWeight:700}}>{room.name}</p><p style={{fontSize:11,color:'var(--mu2)',marginTop:2}}>{room.members.length} membri · {room.freq}×/sett · €{room.penalty} penale · {room.duration} mesi</p></div>
            </div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:8}}>
              {[['€'+room.pot,'Montepremi'],[(me?.score||0)+'','Tuoi punti'],[room.weeksLeft+'','Settimane']].map(([n,l])=>(
                <div key={l} style={{background:'var(--s2)',borderRadius:12,padding:10,textAlign:'center'}}>
                  <div style={{fontFamily:'var(--fd)',fontSize:18,fontWeight:700,color:'var(--acc)'}}>{n}</div>
                  <div style={{fontSize:9,color:'var(--mu2)',textTransform:'uppercase',letterSpacing:1,marginTop:1}}>{l}</div>
                </div>
              ))}
            </div>
          </div>

          {/* week */}
          <p style={{...T.cap,marginBottom:10}}>Questa settimana</p>
          <div style={{display:'grid',gridTemplateColumns:'repeat(7,1fr)',gap:5,marginBottom:14}}>
            {DAYS.map((d,i)=>{
              const done=me?.checkins[i]; const past=i<TODAY_IDX; const today=i===TODAY_IDX
              return <div key={i} style={{ aspectRatio:1, borderRadius:10, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:3, border:`1px solid ${today?'var(--acc)':done?'rgba(255,92,53,.3)':past?'rgba(255,77,109,.2)':'var(--bd)'}`, background:done?'rgba(255,92,53,.07)':past?'rgba(255,77,109,.05)':'var(--s1)', boxShadow:today?'0 0 8px rgba(255,92,53,.25)':'none' }}>
                <span style={{fontSize:13}}>{done?'✓':past?'✗':today?'→':'·'}</span>
                <span style={{fontSize:8,color:'var(--mu2)',letterSpacing:.5}}>{d}</span>
              </div>
            })}
          </div>

          {/* progress */}
          <div style={{...card({padding:'14px 16px',display:'flex',alignItems:'center',gap:14,marginBottom:14})}}>
            <Ring done={doneW} target={room.freq}/>
            <div>
              <p style={{fontSize:15,fontWeight:700,marginBottom:3}}>{doneW>=room.freq?'Obiettivo raggiunto 🎉':`Mancano ${room.freq-doneW} sessioni`}</p>
              <p style={{fontSize:11,color:'var(--mu2)',lineHeight:1.5}}>{doneW>=room.freq?'Nessuna penale questa settimana!':`Raggiungi ${room.freq}× entro domenica o €${room.penalty} addebitati.`}</p>
            </div>
          </div>

          {/* checkin btn */}
          {(()=>{ const st=ciState[room.id]||'idle'; const done=st==='done'||room.checkedToday; return (
            <button onClick={()=>openCheckin(activeRoom)} disabled={done||st==='loading'} style={{ width:'100%', padding:15, borderRadius:14, border:'none', fontWeight:700, fontSize:15, display:'flex', alignItems:'center', justifyContent:'center', gap:8, marginBottom:20, cursor:(done||st==='loading')?'not-allowed':'pointer', background:done?'transparent':st==='loading'?'var(--s2)':'var(--acc)', color:done?'var(--acc)':st==='loading'?'var(--tx)':'#fff', border:done?'1px solid rgba(255,92,53,.3)':st==='loading'?'1px solid var(--bd)':'none' }}>
              {done?'✓ Check-in effettuato oggi':st==='loading'?<><Spin/> Registrazione…</>:'📍 Fai check-in + foto'}
            </button>
          )})()}

          {/* leaderboard */}
          <p style={{...T.cap,marginBottom:10}}>Classifica</p>
          {sorted.map((m,idx)=>(
            <div key={m.id} style={{ display:'flex', alignItems:'center', gap:10, padding:'12px 14px', ...card({marginBottom:7}), border:`1px solid ${idx===0?'rgba(255,92,53,.3)':m.id===1?'rgba(61,140,255,.3)':'var(--bd)'}`, background:idx===0?'rgba(255,92,53,.03)':m.id===1?'rgba(61,140,255,.03)':'var(--s1)' }}>
              <span style={{fontSize:14,width:22,textAlign:'center'}}>{idx===0?'🥇':idx===1?'🥈':idx===2?'🥉':idx+1}</span>
              <div style={{ width:34, height:34, borderRadius:'50%', background:`${avColor(m.id)}22`, color:avColor(m.id), display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, fontSize:12, flexShrink:0 }}>{m.name[0]}</div>
              <div style={{flex:1}}>
                <p style={{fontSize:13,fontWeight:700,marginBottom:1}}>{m.name}{m.id===1?' (tu)':''}</p>
                <p style={{fontSize:9,color:'var(--mu2)',letterSpacing:.5}}>🔥 {m.streak} streak</p>
              </div>
              <div style={{textAlign:'right'}}>
                <p style={{fontFamily:'var(--fd)',fontSize:18,fontWeight:700,color:'var(--acc)'}}>{m.score}pt</p>
                {m.penaltyPaid>0&&<p style={{fontSize:10,color:'#ff4d6d'}}>-€{m.penaltyPaid}</p>}
              </div>
            </div>
          ))}

          {/* room feed */}
          {posts.filter(p=>p.roomId===room.id).length>0&&<>
            <p style={{...T.cap,margin:'20px 0 12px'}}>Post della stanza</p>
            {posts.filter(p=>p.roomId===room.id).map(p=><PostCard key={p.id} post={p} onLike={likePost}/>)}
          </>}
        </div>
      </>}

      {/* ══ PROFILE ══ */}
      {tab==='profile'&&(
        <ProfileScreen
          user={user}
          posts={posts}
          rooms={rooms}
          onUpdatePhoto={photo=>{ setUser(u=>({...u,photo})); showToast('📸 Foto profilo aggiornata!') }}
          onLogout={()=>setUser(null)}
        />
      )}

      {/* ── BOTTOM NAV ── */}
      <div style={{ position:'fixed', bottom:0, left:'50%', transform:'translateX(-50%)', width:'100%', maxWidth:430, background:'rgba(6,6,8,.96)', backdropFilter:'blur(20px)', borderTop:'1px solid var(--bd)', padding:'10px 20px 28px', display:'flex', justifyContent:'space-around', zIndex:50 }}>
        {[{id:'feed',ic:'📸',lb:'Feed'},{id:'rooms',ic:'⚡',lb:'Stanze'},{id:'detail',ic:'📊',lb:'Dettaglio'},{id:'profile',ic:'👤',lb:'Profilo'}].map(n=>(
          <div key={n.id} onClick={()=>{ if(n.id==='detail'&&!room)return; setTab(n.id) }} style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:3, cursor:'pointer', padding:'6px 12px', borderRadius:12, background:tab===n.id?'rgba(255,92,53,.1)':'transparent' }}>
            <span style={{fontSize:19}}>{n.ic}</span>
            <span style={{fontSize:9,letterSpacing:1,textTransform:'uppercase',color:tab===n.id?'var(--acc)':'var(--mu2)'}}>{n.lb}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
