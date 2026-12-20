import { lazy, Suspense, useEffect, useId, useRef, useState, type ChangeEvent, type CSSProperties, type FormEvent } from 'react'
import { Link, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowDown, ArrowLeft, ArrowRight, Check, ChevronDown, Copy, ExternalLink, Gift, Heart, Link2, LoaderCircle, Menu, Music2, Pause, Play, QrCode, Sparkles, Upload, Volume2, WandSparkles, X } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { defaultWish, demoWish, templates } from './templates'
import { featuredOccasions, getOccasion, occasions } from './occasions'
import type { Wish } from './types'

const FireworksCanvas = lazy(() => import('./FireworksCanvas'))
const storageKey = 'midnight-wishes'
const firebaseEnabled = [
  import.meta.env.VITE_FIREBASE_API_KEY,
  import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  import.meta.env.VITE_FIREBASE_PROJECT_ID,
  import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  import.meta.env.VITE_FIREBASE_APP_ID,
].every(Boolean)
const fallbackWish: Wish = { ...defaultWish, createdAt: Date.now() }

function localWishes(): Record<string, Wish> {
  try { return JSON.parse(localStorage.getItem(storageKey) || '{}') as Record<string, Wish> } catch { return {} }
}

function GeminiMark() {
  const gradientId = useId()
  return <span className="brand-mark gemini-mark" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none">
    <defs><linearGradient id={gradientId} x1="4" y1="27" x2="28" y2="4" gradientUnits="userSpaceOnUse"><stop stopColor="#66D6FF" /><stop offset=".52" stopColor="#A98BFF" /><stop offset="1" stopColor="#FFD788" /></linearGradient></defs>
    <path d="M16 2.5c1.7 7.3 2.7 8.3 10 10-7.3 1.7-8.3 2.7-10 10-1.7-7.3-2.7-8.3-10-10 7.3-1.7 8.3-2.7 10-10Z" fill={`url(#${gradientId})`} />
    <path d="M25 21c.65 2.85 1.15 3.35 4 4-2.85.65-3.35 1.15-4 4-.65-2.85-1.15-3.35-4-4 2.85-.65 3.35-1.15 4-4Z" fill={`url(#${gradientId})`} />
  </svg></span>
}

function getWishUrl(wishId: string) {
  const baseUrl = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`
  return new URL(`${baseUrl}wish/${wishId}`, window.location.origin).toString()
}

const soundtracks: Record<string, { notes: number[]; wave: OscillatorType; interval: number; volume: number }> = {
  chimes: { notes: [392, 494, 587, 494, 440, 523, 659, 523], wave: 'sine', interval: 850, volume: 0.035 },
  piano: { notes: [262, 330, 392, 523, 392, 330, 294, 440], wave: 'triangle', interval: 680, volume: 0.045 },
  starlight: { notes: [330, 392, 494, 587, 494, 392, 349, 440], wave: 'sine', interval: 1100, volume: 0.025 },
}

function useSoundtrack(enabled: boolean, track: string) {
  const context = useRef<AudioContext | null>(null)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => {
    if (!enabled) {
      window.clearInterval(timer.current)
      void context.current?.suspend()
      return
    }
    const AudioContextConstructor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioContextConstructor) return
    const audio = context.current ?? new AudioContextConstructor()
    context.current = audio
    void audio.resume()
    const soundtrack = soundtracks[track] || soundtracks.chimes
    let note = 0
    const playNote = () => {
      if (audio.state !== 'running') return
      const oscillator = audio.createOscillator()
      const gain = audio.createGain()
      oscillator.type = soundtrack.wave
      oscillator.frequency.value = soundtrack.notes[note % soundtrack.notes.length]
      gain.gain.setValueAtTime(0.0001, audio.currentTime)
      gain.gain.exponentialRampToValueAtTime(soundtrack.volume, audio.currentTime + 0.06)
      gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + soundtrack.interval / 1000 * 0.85)
      oscillator.connect(gain).connect(audio.destination)
      oscillator.start()
      oscillator.stop(audio.currentTime + soundtrack.interval / 1000)
      note += 1
    }
    playNote()
    timer.current = window.setInterval(playNote, soundtrack.interval)
    return () => window.clearInterval(timer.current)
  }, [enabled, track])
}

function playFireworkSound() {
  const AudioContextConstructor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioContextConstructor) return
  const audio = new AudioContextConstructor()
  const oscillator = audio.createOscillator()
  const gain = audio.createGain()
  oscillator.type = 'sine'
  oscillator.frequency.setValueAtTime(520, audio.currentTime)
  oscillator.frequency.exponentialRampToValueAtTime(95, audio.currentTime + 0.48)
  gain.gain.setValueAtTime(0.0001, audio.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.12, audio.currentTime + 0.025)
  gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.52)
  oscillator.connect(gain).connect(audio.destination)
  oscillator.start()
  oscillator.stop(audio.currentTime + 0.55)
  window.setTimeout(() => { void audio.close() }, 1000)
}

function Header() {
  const [menuOpen, setMenuOpen] = useState(false)
  return <header className="topbar">
    <Link className="brand" to="/" aria-label="Midnight Wishes home"><GeminiMark /><span>midnight<span className="brand-light"> wishes</span></span></Link>
    <button className="mobile-menu" aria-label="Toggle navigation" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={20} /> : <Menu size={20} />}</button>
    <nav className={menuOpen ? 'nav-links nav-open' : 'nav-links'} onClick={() => setMenuOpen(false)}>
      <a href="#occasions">Occasions</a><a href="#templates">Designs</a><InstallAppControl /><Link className="nav-cta" to="/create">Make a wish <ArrowRight size={15} /></Link>
    </nav>
  </header>
}

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

function InstallAppControl() {
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null)
  const [showHelp, setShowHelp] = useState(false)
  const [installed, setInstalled] = useState(() => window.matchMedia('(display-mode: standalone)').matches)
  const isAppleMobile = /iPhone|iPad|iPod/i.test(navigator.userAgent)

  useEffect(() => {
    const handleInstallPrompt = (event: Event) => {
      event.preventDefault()
      setInstallPrompt(event as InstallPromptEvent)
    }
    const handleInstalled = () => {
      setInstalled(true)
      setInstallPrompt(null)
      setShowHelp(false)
    }
    window.addEventListener('beforeinstallprompt', handleInstallPrompt)
    window.addEventListener('appinstalled', handleInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', handleInstallPrompt)
      window.removeEventListener('appinstalled', handleInstalled)
    }
  }, [])

  const install = async () => {
    if (!installPrompt) {
      setShowHelp(true)
      return
    }
    await installPrompt.prompt()
    const choice = await installPrompt.userChoice
    setInstallPrompt(null)
    if (choice.outcome === 'accepted') setInstalled(true)
  }

  if (installed) return <span className="installed-label"><Check size={14} /> Installed</span>

  return <>
    <button className="install-app-button" type="button" onClick={() => void install()}><DownloadIcon /> Install app</button>
    {showHelp && <div className="install-help-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setShowHelp(false) }}>
      <section className="install-help" role="dialog" aria-modal="true" aria-labelledby="install-title">
        <button className="install-help-close" type="button" aria-label="Close install instructions" onClick={() => setShowHelp(false)}><X size={18} /></button>
        <span className="install-help-icon"><Gift size={21} /></span>
        <p className="eyebrow">Take the wishes with you</p>
        <h2 id="install-title">Add to your home screen</h2>
        {isAppleMobile
          ? <p>In Safari, tap <b>Share</b> and choose <b>Add to Home Screen</b>.</p>
          : <p>Open your browser menu <b>⋮</b> and choose <b>Install app</b> or <b>Add to Home screen</b>.</p>}
        <button className="gold-button" type="button" onClick={() => setShowHelp(false)}>Got it <Check size={15} /></button>
      </section>
    </div>}
  </>
}

function DownloadIcon() {
  return <svg aria-hidden="true" viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M8 2v8m0 0 3-3m-3 3L5 7M3 11v2h10v-2" /></svg>
}

function Starfield({ fireworks = false }: { fireworks?: boolean }) {
  const reduceMotion = useReducedMotion()
  return <div className={`starfield${reduceMotion ? ' reduced-motion' : ''}`} aria-hidden="true">
    {fireworks && <Suspense fallback={null}><FireworksCanvas reducedMotion={Boolean(reduceMotion)} /></Suspense>}
    {Array.from({ length: 28 }, (_, index) => <i key={index} style={{ left: `${(index * 37 + 4) % 95}%`, top: `${(index * 47 + 7) % 93}%`, opacity: .16 + index % 5 * .11, animationDelay: `${index % 4}s` }} />)}
    <span className="firework firework-one" /><span className="firework firework-two" /><span className="firework firework-three" />
  </div>
}

function WishCard({ wish, opened = true, onOpen, compact = false }: { wish: Wish; opened?: boolean; onOpen?: () => void; compact?: boolean }) {
  const template = templates.find(item => item.id === wish.template) || templates[0]
  const occasion = getOccasion(wish.occasion)
  const background = wish.backgroundImage
    ? `linear-gradient(180deg,rgba(8,8,7,.35),rgba(8,8,7,.68)),url("${wish.backgroundImage}") center/cover`
    : wish.backgroundColor || template.background
  return <motion.div className={`wish-card${compact ? ' wish-card-compact' : ''}`} style={{ '--card-bg': background, '--card-accent': template.accent, '--text-color': wish.textColor || template.color, '--wish-font': wish.font || 'Cormorant Garamond' } as CSSProperties} initial={compact ? false : { rotateY: -10, y: 18 }} animate={{ rotateY: 0, y: 0 }} transition={{ duration: 0.8, ease: 'easeOut' }}>
    <div className="card-glow" />
    <div className="card-corner corner-tl">✧</div><div className="card-corner corner-tr">✧</div><div className="card-corner corner-bl">✧</div><div className="card-corner corner-br">✧</div>
    {wish.photo && <img className="wish-photo" src={wish.photo} alt="Personal photo" />}
    {!opened ? <div className="card-sealed">
      <div className="envelope-icon"><Gift size={38} strokeWidth={1.2} /></div><p className="eyebrow">A little {occasion.name.toLowerCase()} surprise</p>
      <h2>There’s a little<br />love for you.</h2>
      <button className="gold-button" onClick={onOpen}>Open your surprise <Sparkles size={16} /></button>
    </div> : <div className={`card-content animate-${wish.animation || 'float'}`}>
      <span className="card-year">✦ &nbsp; {occasion.marker} &nbsp; ✦</span>
      <p className="card-eyebrow">{wish.heading || occasion.heading}</p>
      <h2 className={`card-title text-${wish.textSize || 'large'}`}>{wish.receiver ? `Dear ${wish.receiver},` : 'Dear friend,'}<br /><span>{occasion.greeting}</span></h2>
      <p className="card-description">{wish.description || occasion.description}</p>
      <div className="card-divider"><span>✦</span></div>
      <p className="card-message">{wish.message}</p>
      <p className="card-signoff">With love, <span>{wish.sender || 'Someone special'}</span></p>
      <span className="card-sparkle">✺</span>
    </div>}
  </motion.div>
}

function Home() {
  const navigate = useNavigate()
  return <main>
    <section className="hero">
      <Starfield fireworks />
      <div className="hero-copy">
        <motion.div className="hero-kicker" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}><span /> A little magic for your favourite people</motion.div>
        <motion.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .1, duration: .8 }}>Make their special day<br /><span>feel unforgettable.</span></motion.h1>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: .3 }}>Birthday, anniversary, festival, or just because.<br className="desktop-break" /> Turn the things you feel into a moment they’ll keep.</motion.p>
        <motion.div className="hero-actions" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: .45 }}>
          <button className="gold-button hero-button" onClick={() => navigate('/create')}>Create your wish <ArrowRight size={17} /></button>
          <a className="quiet-link" href="#templates">Explore templates <ArrowDown size={15} /></a>
        </motion.div>
        <div className="hero-note"><span className="avatar-stack"><b>A</b><b>J</b><b>✦</b></span><span>Made with love, shared in seconds</span></div>
      </div>
      <div className="hero-art">
        <div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="orbit orbit-three" />
        <motion.div className="hero-card-wrap" animate={{ y: [0, -10, 0], rotate: [1, -1, 1] }} transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}>
          <WishCard wish={{ ...fallbackWish, occasion: 'birthday', sender: 'A best friend', receiver: 'You', heading: 'To my favourite person', message: 'May all the good things find you this year. Let’s make more memories worth keeping.', description: 'Our next chapter starts here.' }} compact />
        </motion.div>
        <span className="float-star float-star-a">✦</span><span className="float-star float-star-b">✧</span><span className="float-star float-star-c">✹</span>
      </div>
      <div className="scroll-cue"><span /> SCROLL TO DISCOVER</div>
    </section>
    <section id="occasions" className="occasions-section section-wrap">
      <div className="section-heading"><div><p className="eyebrow">Every reason to celebrate</p><h2>There’s a wish for <em>that.</em></h2></div><Link to="/create" className="text-link">Browse all occasions <ArrowRight size={15} /></Link></div>
      <div className="occasion-gallery">{featuredOccasions.map(id => {
        const occasion = getOccasion(id)
        return <button className="occasion-card" key={occasion.id} onClick={() => navigate(`/create?occasion=${occasion.id}`)}>
          <span className="occasion-icon" aria-hidden="true">{occasion.icon}</span>
          <span className="occasion-name">{occasion.name}</span>
          <ArrowRight size={14} className="occasion-arrow" />
        </button>
      })}</div>
      <p className="occasion-note">Birthdays, weddings, big milestones, festivals, and all the little moments in between.</p>
    </section>
    <section id="templates" className="templates-section section-wrap">
      <div className="section-heading"><div><p className="eyebrow">A wish, your way</p><h2>Made for <em>your people.</em></h2></div><Link to="/create" className="text-link">See all designs <ArrowRight size={15} /></Link></div>
      <div className="template-gallery">{templates.slice(0, 5).map((template, index) => <button className="template-tile" key={template.id} onClick={() => navigate(`/create?template=${template.id}`)}>
        <span className="tile-art" style={{ '--tile-bg': template.background, '--tile-color': template.color, '--tile-accent': template.accent } as CSSProperties}><span className="tile-orb" /><span className="tile-symbol">{template.preview}</span><span className="tile-year">YOUR MOMENT</span><span className="tile-happy">Made for you</span><span className="tile-stars">✦　✧　✦</span></span>
        <span className="tile-label"><span>{template.name}</span><span className="tile-arrow"><ArrowRight size={14} /></span></span>
        {index === 0 && <span className="tile-tag">MOST LOVED</span>}
      </button>)}</div>
      <div className="template-more"><span>10 carefully crafted designs</span><span className="tiny-dots">✦ · ✦</span><span>One unforgettable moment</span></div>
    </section>
    <section id="how-it-works" className="how-section">
      <div className="section-wrap"><div className="center-heading"><p className="eyebrow">Simple as a little wish</p><h2>Three steps. <em>All heart.</em></h2><p>No design skills, no awkward group texts. Just a thoughtful little surprise.</p></div>
        <div className="steps-grid">{[
          { n: '01', icon: <WandSparkles />, title: 'Make it yours', body: 'Choose a design, add their name, and write the words you mean.' },
          { n: '02', icon: <QrCode />, title: 'Get your link', body: 'We turn your message into a little digital gift, ready to share.' },
          { n: '03', icon: <Heart />, title: 'Make their day', body: 'Send it to your best friend, your brother, or your whole family.' },
        ].map(step => <div className="step-card" key={step.n}><span className="step-number">{step.n}</span><span className="step-icon">{step.icon}</span><h3>{step.title}</h3><p>{step.body}</p></div>)}</div>
      </div>
    </section>
    <section className="closing-cta"><Starfield /><div><p className="eyebrow">Every occasion deserves a little love</p><h2>Say it in a way<br /><em>they’ll remember.</em></h2><button className="gold-button" onClick={() => navigate('/create')}>Make them a wish <ArrowRight size={17} /></button></div><span className="closing-spark">✧</span></section>
    <Footer />
  </main>
}

function Footer() {
  return <footer className="footer"><Link className="brand" to="/"><GeminiMark /><span>midnight<span className="brand-light"> wishes</span></span></Link><span>Made for the people who make life brighter. <span className="footer-heart">♥</span></span><a href="https://wa.me/?text=Make%20someone%20a%20little%20wish" target="_blank" rel="noreferrer">Share the good feeling <ExternalLink size={13} /></a></footer>
}

function WishPreview({ wish, opened = true }: { wish: Wish; opened?: boolean }) {
  return <div className="preview-sticky"><div className="preview-head"><div><p className="eyebrow">A little preview</p><span>Just as they’ll see it</span></div><span className="live-badge"><i /> LIVE</span></div><WishCard wish={wish} opened={opened} compact /><p className="preview-foot"><Sparkles size={13} /> A keepsake, not just another text</p></div>
}

function Editor() {
  const navigate = useNavigate()
  const [search] = useState(() => new URLSearchParams(window.location.search))
  const [wish, setWish] = useState<Wish>(() => {
    const occasion = getOccasion(search.get('occasion') || 'new-year')
    return { ...fallbackWish, ...defaultWish, occasion: occasion.id, heading: occasion.heading, description: occasion.description, message: occasion.message, template: search.get('template') || 'royal' }
  })
  const [photo, setPhoto] = useState<string>()
  const [selectedFile, setSelectedFile] = useState<File>()
  const [selectedBackgroundFile, setSelectedBackgroundFile] = useState<File>()
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [shareUrl, setShareUrl] = useState('')
  const [qrOpen, setQrOpen] = useState(false)
  const [editId, setEditId] = useState(search.get('edit') || '')
  const [expiry, setExpiry] = useState('never')
  const [copied, setCopied] = useState(false)
  const [step, setStep] = useState(1)
  const fileRef = useRef<HTMLInputElement>(null)
  const backgroundFileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!editId || !firebaseEnabled) return
    void import('./firebase').then(async ({ db }) => {
      if (!db) return
      const { doc, getDoc } = await import('firebase/firestore')
      const snapshot = await getDoc(doc(db, 'wishes', editId))
      if (snapshot.exists()) {
        const loadedWish = { ...fallbackWish, ...snapshot.data() as Wish }
        setWish(loadedWish)
        if (loadedWish.expiresAt) {
          setExpiry((loadedWish.expiresAt - Date.now()) / (24 * 60 * 60 * 1000) > 15 ? '30' : '7')
        }
      }
    }).catch(() => setError('Couldn’t load that wish. Check your connection and try again.'))
  }, [editId])

  const update = (key: keyof Wish, value: string | boolean) => setWish(previous => ({ ...previous, [key]: value }))
  const changeOccasion = (id: string) => {
    const occasion = getOccasion(id)
    setWish(previous => ({
      ...previous,
      occasion: occasion.id,
      heading: occasion.heading,
      description: occasion.description,
      message: occasion.message,
    }))
    setError('')
  }
  const handlePhoto = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { setError('Choose a JPG, PNG, or WebP image.'); return }
    if (file.size > 2 * 1024 * 1024) { setError('Your photo needs to be smaller than 2 MB.'); return }
    setError('')
    setSelectedFile(file)
    const reader = new FileReader()
    reader.onload = () => setPhoto(String(reader.result))
    reader.readAsDataURL(file)
  }
  const handleBackground = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { setError('Choose a JPG, PNG, or WebP background image.'); return }
    if (file.size > 2 * 1024 * 1024) { setError('Your background image needs to be smaller than 2 MB.'); return }
    setError('')
    setSelectedBackgroundFile(file)
    const reader = new FileReader()
    reader.onload = () => update('backgroundImage', String(reader.result))
    reader.readAsDataURL(file)
  }
  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    if (!wish.sender.trim() || !wish.receiver.trim()) { setError('Add both names first, so your wish knows who it’s from and for.'); return }
    if (wish.message.trim().length < 12) { setError('Add a little more to your message (at least 12 characters).'); return }
    setSaving(true)
    try {
      const wishId = editId || crypto.randomUUID().replaceAll('-', '')
      let photoUrl = photo || wish.photo
      let backgroundImage = wish.backgroundImage
      let ownerUid = wish.ownerUid
      let firebase: typeof import('./firebase') | undefined
      if (firebaseEnabled) {
        firebase = await import('./firebase')
        const user = await firebase.ensureAnonymousUser()
        ownerUid = user?.uid
        if (selectedFile && firebase.storage && ownerUid) {
          const { getDownloadURL, ref, uploadBytes } = await import('firebase/storage')
          const imageRef = ref(firebase.storage, `wish-photos/${ownerUid}/${wishId}/${selectedFile.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`)
          await uploadBytes(imageRef, selectedFile, { contentType: selectedFile.type })
          photoUrl = await getDownloadURL(imageRef)
        }
        if (selectedBackgroundFile && firebase.storage && ownerUid) {
          const { getDownloadURL, ref, uploadBytes } = await import('firebase/storage')
          const imageRef = ref(firebase.storage, `wish-backgrounds/${ownerUid}/${wishId}/${selectedBackgroundFile.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`)
          await uploadBytes(imageRef, selectedBackgroundFile, { contentType: selectedBackgroundFile.type })
          backgroundImage = await getDownloadURL(imageRef)
        }
      } else if (photo) photoUrl = photo
      const expiresAt = expiry === 'never' ? undefined : Date.now() + Number(expiry) * 24 * 60 * 60 * 1000
      const payload: Wish = {
        id: wishId,
        sender: wish.sender,
        receiver: wish.receiver,
        heading: wish.heading,
        description: wish.description,
        message: wish.message,
        occasion: getOccasion(wish.occasion).id,
        template: wish.template,
        textColor: wish.textColor,
        ...(wish.backgroundColor ? { backgroundColor: wish.backgroundColor } : {}),
        ...(backgroundImage ? { backgroundImage } : {}),
        font: wish.font,
        textSize: wish.textSize,
        animation: wish.animation,
        music: wish.music,
        musicTrack: wish.musicTrack || 'chimes',
        soundEffects: Boolean(wish.soundEffects),
        ...(photoUrl ? { photo: photoUrl } : {}),
        ...(ownerUid ? { ownerUid } : {}),
        createdAt: wish.createdAt || Date.now(),
        ...(expiresAt ? { expiresAt } : {}),
      }
      if (firebase?.db) {
        const { doc, setDoc, updateDoc } = await import('firebase/firestore')
        if (editId) await updateDoc(doc(firebase.db, 'wishes', editId), payload)
        else await setDoc(doc(firebase.db, 'wishes', wishId), { ...payload, id: wishId })
        const docs = localWishes()
        docs[wishId] = payload
        localStorage.setItem(storageKey, JSON.stringify(docs))
        setShareUrl(getWishUrl(wishId))
        setEditId(wishId)
      } else {
        const docs = localWishes()
        docs[wishId] = payload
        localStorage.setItem(storageKey, JSON.stringify(docs))
        setShareUrl(getWishUrl(wishId))
        setEditId(wishId)
      }
      setStep(3)
    } catch (reason) {
      setError(reason instanceof Error ? `Couldn’t save your wish: ${reason.message}` : 'Couldn’t save your wish. Please try again.')
    } finally { setSaving(false) }
  }
  const copyLink = async () => {
    try { await navigator.clipboard.writeText(shareUrl); setCopied(true); window.setTimeout(() => setCopied(false), 1800) }
    catch { setError('Clipboard access is unavailable. You can select and copy the link above.') }
  }
  return <main className="editor-page section-wrap">
    <div className="editor-top"><button className="back-link" onClick={() => navigate('/')}><ArrowLeft size={16} /> Back home</button><span className="editor-label"><Sparkles size={14} /> YOUR LITTLE CREATION</span><span /></div>
    <div className="editor-intro"><p className="eyebrow">A personal wish for your person</p><h1>Make it <em>mean something.</em></h1><p>For your best friend, your brother, or anyone who makes your year better.</p></div>
    <div className="editor-layout">
      <form className="editor-form" onSubmit={handleSubmit}>
        <div className="progress-line"><span className={step >= 1 ? 'progress-active' : ''} /><span className={step >= 2 ? 'progress-active' : ''} /><span className={step >= 3 ? 'progress-active' : ''} /></div>
        {step < 3 ? <AnimatePresence mode="wait"><motion.div key={step} initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -14 }} transition={{ duration: .2 }}>
          {step === 1 ? <>
            <div className="form-section-title"><span>01</span><div><h2>The people</h2><p>Start with who this little wish is for.</p></div></div>
            <label className="field"><span>What are you celebrating?</span><span className="select-wrap"><select value={getOccasion(wish.occasion).id} onChange={event => changeOccasion(event.target.value)}>{occasions.map(occasion => <option key={occasion.id} value={occasion.id}>{occasion.icon} {occasion.name}</option>)}</select><ChevronDown size={15} /></span></label>
            <div className="field-grid"><label className="field"><span>Your name <i>FROM</i></span><input value={wish.sender} onChange={event => update('sender', event.target.value)} placeholder="e.g. Your name" maxLength={50} required /></label><label className="field"><span>Their name <i>TO</i></span><input value={wish.receiver} onChange={event => update('receiver', event.target.value)} placeholder="e.g. Your best friend" maxLength={50} required /></label></div>
            <label className="field"><span>Your little headline</span><input value={wish.heading} onChange={event => update('heading', event.target.value)} placeholder="A headline just for them" maxLength={55} /></label>
            <label className="field"><span>The note they’ll remember</span><textarea rows={4} value={wish.message} onChange={event => update('message', event.target.value)} placeholder="Say what you really mean..." maxLength={360} required /><small>{wish.message.length}/360 characters</small></label>
            <label className="field"><span>A little extra (optional)</span><input value={wish.description} onChange={event => update('description', event.target.value)} placeholder="A short line to set the mood" maxLength={80} /></label>
            <button type="button" className="outline-button demo-button" onClick={() => { setWish({ ...fallbackWish, ...demoWish }); setStep(2) }}>Preview a friend’s wish <ArrowRight size={15} /></button>
          </> : <>
            <div className="form-section-title"><span>02</span><div><h2>Set the scene</h2><p>Pick their look and add your personal touch.</p></div></div>
            <div className="template-picks">{templates.map(template => <button type="button" key={template.id} className={`template-pick${wish.template === template.id ? ' template-pick-active' : ''}`} onClick={() => { update('template', template.id); update('textColor', template.color); update('backgroundColor', ''); update('backgroundImage', ''); setSelectedBackgroundFile(undefined) }} aria-label={`Choose ${template.name}`}><span style={{ background: template.background, color: template.color }}>{template.preview}</span><small>{template.name}</small>{wish.template === template.id && <i><Check size={10} /></i>}</button>)}</div>
            <div className="field-grid"><label className="field"><span>Type style</span><span className="select-wrap"><select value={wish.font} onChange={event => update('font', event.target.value)}><option value="Cormorant Garamond">Elegant serif</option><option value="DM Sans">Modern sans</option><option value="Playfair Display">Classic display</option><option value="Georgia">Warm & familiar</option></select><ChevronDown size={15} /></span></label><label className="field"><span>Heading size</span><span className="select-wrap"><select value={wish.textSize} onChange={event => update('textSize', event.target.value)}><option value="small">Small</option><option value="medium">Medium</option><option value="large">Large</option></select><ChevronDown size={15} /></span></label></div>
            <label className="field color-field"><span>Wish text color</span><input aria-label="Wish text color" type="color" value={wish.textColor} onChange={event => update('textColor', event.target.value)} /></label>
            <label className="field color-field"><span>Background color</span><input aria-label="Background color" type="color" value={wish.backgroundColor || '#17120c'} onChange={event => { update('backgroundColor', event.target.value); update('backgroundImage', ''); setSelectedBackgroundFile(undefined) }} /></label>
            <div className="field"><span className="field-label">Background image <i>OPTIONAL</i></span><div className="background-image-box">
              <input ref={backgroundFileRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={handleBackground} hidden />
              <button type="button" className="outline-button" onClick={() => backgroundFileRef.current?.click()}><Upload size={14} /> {wish.backgroundImage ? 'Change background image' : 'Upload background image'}</button>
              {wish.backgroundImage && <><span className="background-image-status">Custom background active</span><button type="button" className="text-link" onClick={() => { update('backgroundImage', ''); setSelectedBackgroundFile(undefined) }}>Use template background</button></>}
              <small>JPG, PNG or WebP · up to 2 MB</small>
            </div></div>
            <label className="field"><span>Animation feel</span><span className="select-wrap"><select value={wish.animation} onChange={event => update('animation', event.target.value)}><option value="float">Soft floating glow</option><option value="pulse">Gentle shimmer</option><option value="still">Quiet & still</option></select><ChevronDown size={15} /></span></label>
            <div className="field"><span className="field-label">Your photo <i>OPTIONAL</i></span><button type="button" className="upload-box" onClick={() => fileRef.current?.click()}><input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={handlePhoto} hidden />{photo ? <><img src={photo} alt="Uploaded preview" /><span>Photo added · click to change</span></> : <><Upload size={19} /><span><b>Choose a photo</b> or drop one here</span><small>JPG, PNG or WebP · up to 2 MB</small></>}</button></div>
            <label className="field"><span>Keep this wish around</span><span className="select-wrap"><select value={expiry} onChange={event => setExpiry(event.target.value)}><option value="never">Never expires</option><option value="7">Expire after 7 days</option><option value="30">Expire after 30 days</option></select><ChevronDown size={15} /></span></label>
            <label className="field"><span>Soundtrack style</span><span className="select-wrap"><select value={wish.musicTrack || 'chimes'} onChange={event => update('musicTrack', event.target.value)}><option value="chimes">Gentle golden chimes</option><option value="piano">Warm piano notes</option><option value="starlight">Soft starlight tones</option></select><ChevronDown size={15} /></span></label>
            <button type="button" className={`music-toggle${wish.music ? ' music-on' : ''}`} onClick={() => update('music', !wish.music)}><span className="music-icon"><Music2 size={17} /></span><span><b>Add a little soundtrack</b><small>Recipient chooses when to play it</small></span><span className="toggle-switch"><i /></span></button>
            <button type="button" className={`music-toggle sound-toggle${wish.soundEffects ? ' music-on' : ''}`} onClick={() => update('soundEffects', !wish.soundEffects)}><span className="music-icon"><Sparkles size={16} /></span><span><b>Add a firework sound effect</b><small>One soft pop when they open the wish</small></span><span className="toggle-switch"><i /></span></button>
          </>}
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="form-actions">{step === 2 && <button className="outline-button" type="button" onClick={() => setStep(1)}><ArrowLeft size={15} /> Back</button>}{step === 1 ? <button className="gold-button form-next" type="button" onClick={() => { if (!wish.sender.trim() || !wish.receiver.trim()) { setError('Add both names first, so your wish knows who it’s from and for.'); return } if (wish.message.trim().length < 12) { setError('Add a little more to your message (at least 12 characters).'); return } setError(''); setStep(2) }}>Choose a design <ArrowRight size={16} /></button> : <button className="gold-button form-next" type="submit" disabled={saving}>{saving ? <><LoaderCircle className="spin" size={16} /> Saving your wish...</> : <><Link2 size={16} /> Generate wish link</>}</button>}</div>
        </motion.div></AnimatePresence> : <motion.div className="share-panel" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <span className="success-icon"><Check size={22} /></span><p className="eyebrow">Your wish is ready</p><h2>A little love,<br /><em>ready to send.</em></h2><p className="share-description">{firebaseEnabled ? 'Your wish is saved and ready to be opened anywhere.' : 'Your wish is saved on this device. Add Firebase to make links available to everyone.'}</p>
          <div className="share-url"><Link2 size={15} /><input value={shareUrl} readOnly aria-label="Shareable wish link" /><button type="button" onClick={copyLink} aria-label="Copy wish link">{copied ? <Check size={16} /> : <Copy size={16} />}</button></div>
          <a className="gold-button whatsapp-button" href={`https://wa.me/?text=${encodeURIComponent(`A little ${getOccasion(wish.occasion).name} surprise for you ✨ ${shareUrl}`)}`} target="_blank" rel="noreferrer"><Heart size={16} /> Send with WhatsApp <ArrowRight size={16} /></a>
          <button type="button" className="qr-button" onClick={() => setQrOpen(!qrOpen)}><QrCode size={16} /> {qrOpen ? 'Hide QR code' : 'Show QR code'}</button>
          {qrOpen && <div className="qr-box"><QRCodeSVG value={shareUrl} size={148} bgColor="transparent" fgColor="#f4d28a" includeMargin /><small>Scan to open your wish</small></div>}
          {editId && firebaseEnabled && <button type="button" className="text-link edit-wish" onClick={() => { setStep(2); setShareUrl('') }}>Edit your wish</button>}
          <button type="button" className="text-link edit-wish" onClick={() => { setStep(1); setShareUrl(''); setEditId(''); }}>Make another wish</button>
          {!firebaseEnabled && <p className="local-note">Demo mode · wishes stay in this browser</p>}
        </motion.div>}
      </form>
      <aside className="preview-column"><WishPreview wish={{ ...wish, photo: photo || wish.photo }} /></aside>
    </div>
    <Footer />
  </main>
}

function RecipientPage() {
  const { id = '' } = useParams()
  const storedWish = localWishes()[id] || null
  const [wish, setWish] = useState<Wish | null>(id === 'demo' ? { ...fallbackWish, ...demoWish } : storedWish)
  const [loading, setLoading] = useState(id !== 'demo' && !storedWish && firebaseEnabled)
  const [opened, setOpened] = useState(false)
  const [musicOn, setMusicOn] = useState(false)
  const [failure, setFailure] = useState('')
  const navigate = useNavigate()
  const occasion = getOccasion(wish?.occasion)
  useSoundtrack(musicOn && Boolean(wish?.music) && opened, wish?.musicTrack || 'chimes')
  useEffect(() => {
    if (!wish?.expiresAt) return
    const timer = window.setTimeout(() => {
      if (wish.expiresAt && wish.expiresAt < Date.now()) {
        setWish(null)
        setFailure('This little wish has reached the end of its journey.')
      }
    }, 0)
    return () => window.clearTimeout(timer)
  }, [wish])
  useEffect(() => {
    if (id === 'demo' || wish || !firebaseEnabled || failure) return
    let active = true
    void import('./firebase').then(async ({ db }) => {
      if (!db) return null
      const { doc, getDoc } = await import('firebase/firestore')
      return getDoc(doc(db, 'wishes', id))
    }).then(snapshot => {
      if (!snapshot) return
      if (!active) return
      if (snapshot.exists()) {
        const data = snapshot.data() as Wish
        if (data.expiresAt && data.expiresAt < Date.now()) setFailure('This little wish has reached the end of its journey.')
        else setWish(data)
      } else setFailure('We couldn’t find this wish. It may have been removed or the link may be incorrect.')
    }).catch(() => { if (active) setFailure('We couldn’t load this wish. Please check your connection and try again.') }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [failure, id, wish])
  if (loading) return <main className="recipient-page"><div className="loader-wrap"><span className="loader-spark">✧</span><p>Finding your little surprise...</p></div></main>
  if (!wish) return <main className="recipient-page"><div className="not-found"><span className="eyebrow">A little detour</span><h1>{failure || 'This wish isn’t here.'}</h1><button className="gold-button" onClick={() => navigate('/')}>Back to midnight wishes <ArrowRight size={15} /></button></div></main>
  return <main className="recipient-page"><Starfield fireworks /><div className="recipient-top"><Link to="/" className="brand"><GeminiMark /><span>midnight<span className="brand-light"> wishes</span></span></Link><span>MADE JUST FOR YOU</span></div>
    <div className="recipient-center"><AnimatePresence mode="wait">{!opened ? <motion.div key="sealed" className="recipient-intro" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: .96 }}><p className="eyebrow">Someone’s thinking of you</p><h1>A little love<br /><em>just for you.</em></h1><p>{wish.sender} made you a special {occasion.name.toLowerCase()} wish.</p><WishCard wish={wish} opened={false} onOpen={() => { if (wish.soundEffects) playFireworkSound(); setOpened(true) }} /></motion.div> : <motion.div key="opened" className="recipient-reveal" initial={{ opacity: 0, scale: .94, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: .6 }}><div className="confetti-burst" aria-hidden="true">{Array.from({ length: 22 }, (_, i) => <i key={i} style={{ left: `${(i * 17 + 2) % 96}%`, top: `${(i * 23 + 4) % 92}%`, transform: `rotate(${i * 28}deg)`, animationDelay: `${i * .055}s` }} />)}</div><p className="eyebrow">{occasion.name} wishes, made personal</p><WishCard wish={wish} /><p className="recipient-thanks">A little love from <span>{wish.sender}</span>. <span className="footer-heart">♥</span></p></motion.div>}</AnimatePresence>
    </div>
    <div className="recipient-bottom">{opened && wish.music && <button className="music-player" onClick={() => setMusicOn(!musicOn)}>{musicOn ? <Pause size={15} /> : <Play size={15} />}{musicOn ? 'Pause the soundtrack' : 'Play the soundtrack'} <Volume2 size={14} /></button>}<span>Made with love for the ones who matter.</span><Link to="/create">Make a wish for someone <ArrowRight size={14} /></Link></div>
  </main>
}

function NotFound() {
  return <main className="not-found-page"><p className="eyebrow">404 · LOST IN THE STARS</p><h1>This page wandered<br /><em>off to celebrate.</em></h1><Link className="gold-button" to="/">Take me home <ArrowRight size={15} /></Link></main>
}

export default function App() {
  return <Routes><Route path="/" element={<><Header /><Home /></>} /><Route path="/create" element={<><Header /><Editor /></>} /><Route path="/wish/:id" element={<RecipientPage />} /><Route path="*" element={<NotFound />} /></Routes>
}
