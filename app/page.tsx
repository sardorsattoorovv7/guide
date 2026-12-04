'use client';
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode, type CSSProperties } from 'react';
import { MapPin, CalendarDays, Users, Search, BedDouble, BusFront, Route, Globe2, ChevronDown, ChevronUp, Menu, X, Star, Phone, Mail, MessageCircle, Check, CheckCircle2, Loader2, SlidersHorizontal, Quote, Plus, Minus, Send, Compass } from 'lucide-react';
import { languages, localeCodes, messages, reviewCount, reviewDate, tripIds, type Copy } from '../lib/content';
import { defaultCatalog, type Catalog, type Tour } from '../lib/catalog';
import { Brand } from '../components/travel/brand';
import { HeroMedia } from '../components/travel/hero-media';
import { SocialIcon } from '../components/travel/social-icon';
import { TourBooking } from '../components/travel/tour-booking';
import { formatMoney } from '../lib/pricing';
import { bookingCopy } from '../lib/booking-copy';
import { validateInquiry, validateReview, InputError, type Language } from '../lib/validation';
type Review = {
    id: string;
    name: string;
    country: string;
    trip: string;
    rating: number;
    body: string;
    language: Language;
    createdAt: number;
};
type Summary = {
    count: number;
    average: number;
    distribution: Record<string, number>;
};
type ReviewResponse = {
    reviews: Review[];
    summary: Summary;
    page: number;
    hasMore: boolean;
};
type ModalState = {
    type: 'tour';
    index: number;
} | {
    type: 'destination';
    index: number;
} | {
    type: 'review';
} | {
    type: 'privacy';
} | null;
const emptySummary: Summary = { count: 0, average: 0, distribution: {} };
function Stars({ value, size = 19, label }: {
    value: number;
    size?: number;
    label?: string;
}) {
    return <span className="stars" role="img" aria-label={label ?? `${value.toFixed(1)} / 5`} style={{ '--star-size': `${size}px` } as CSSProperties}><span className="star-track">{[1, 2, 3, 4, 5].map(n => <Star key={n} size={size} strokeWidth={1.2} fill="currentColor"/>)}</span><span className="star-fill" style={{ width: `${Math.max(0, Math.min(5, value)) / 5 * 100}%` }}><span>{[1, 2, 3, 4, 5].map(n => <Star key={n} size={size} strokeWidth={1.2} fill="currentColor"/>)}</span></span></span>;
}
function Eyebrow({ children }: {
    children: ReactNode;
}) { return <p className="eyebrow">{children}<span aria-hidden="true"/></p>; }
function ErrorText({ children }: {
    children: ReactNode;
}) { return children ? <p className="form-error" role="alert">{children}</p> : null; }
function Modal({ title, closeLabel, onClose, children, wide = false }: {
    title: string;
    closeLabel: string;
    onClose: () => void;
    children: ReactNode;
    wide?: boolean;
}) {
    const ref = useRef<HTMLDialogElement>(null);
    useEffect(() => { const node = ref.current; node?.showModal(); document.body.style.overflow = 'hidden'; return () => { node?.close(); document.body.style.overflow = ''; }; }, []);
    return <dialog ref={ref} className={`dialog ${wide ? 'dialog-wide' : ''}`} onClose={onClose} onClick={e => { if (e.target === e.currentTarget)
        onClose(); }} aria-label={title}><div className="dialog-shell"><div className="dialog-toolbar"><button className="dialog-close icon-button" onClick={onClose} aria-label={closeLabel}><X size={22}/></button></div>{children}</div></dialog>;
}
function ReviewForm({ language, onPublished, copy, tours }: {
    language: Language;
    onPublished: () => void;
    copy: Copy;
    tours: Tour[];
}) {
    const c = copy;
    const [rating, setRating] = useState(0), [hover, setHover] = useState(0), [busy, setBusy] = useState(false), [error, setError] = useState('');
    const submission = useRef({ fingerprint: '', id: '' });
    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (busy)
            return;
        const values = new FormData(event.currentTarget);
        const data = { name: values.get('name'), country: values.get('country'), trip: values.get('trip'), body: values.get('body'), consent: values.get('consent') === 'on', rating, language, website: values.get('website') };
        const fingerprint = JSON.stringify(data);
        if (submission.current.fingerprint !== fingerprint)
            submission.current = { fingerprint, id: crypto.randomUUID() };
        const payload = { ...data, id: submission.current.id };
        try {
            validateReview(payload);
        }
        catch (e) {
            setError(e instanceof InputError ? e.code : 'invalid');
            return;
        }
        setBusy(true);
        setError('');
        try {
            const response = await fetch('/api/reviews', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
            const result = await response.json() as {
                error?: string;
            };
            if (!response.ok) {
                setError(result.error ?? 'unavailable');
                return;
            }
            onPublished();
        }
        catch {
            setError('unavailable');
        }
        finally {
            setBusy(false);
        }
    }
    return <div className="review-form-body"><Eyebrow>{c.reviews.eyebrow}</Eyebrow><h2>{c.reviews.write}</h2><p className="muted">{c.reviews.description}</p><form onSubmit={submit} noValidate>
    <fieldset className="rating-picker"><legend>{c.reviews.rating} <span aria-hidden="true">*</span></legend><div onMouseLeave={() => setHover(0)}>{[1, 2, 3, 4, 5].map(n => <label key={n} onMouseEnter={() => setHover(n)}><input type="radio" name="rating" value={n} checked={rating === n} onChange={() => { setRating(n); setError(''); }} aria-label={`${n} / 5`}/><span className={(hover || rating) >= n ? 'selected' : ''}><Star size={35} fill="currentColor" strokeWidth={1.1}/></span></label>)}<span className="chosen-rating">{rating ? `${rating} / 5` : '— / 5'}</span></div></fieldset>
    <div className="form-grid"><label>{c.reviews.name} *<input name="name" autoComplete="given-name" maxLength={70} required/></label><label>{c.reviews.country} <small>({c.common.optional})</small><input name="country" autoComplete="country-name" maxLength={70}/></label></div>
    <label>{c.reviews.trip}<span className="select-wrap"><select name="trip" defaultValue="custom">{tours.map(t => <option key={t.id} value={t.id}>{t.translations[language].name}</option>)}<option value="custom">{c.common.custom}</option></select><ChevronDown size={17}/></span></label>
    <label>{c.reviews.body} *<textarea name="body" placeholder={c.reviews.placeholder} minLength={20} maxLength={1500} rows={5} required/></label>
    <label className="checkbox-label"><input type="checkbox" name="consent" required/><span>{c.reviews.consent}</span></label><div className="honeypot" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off"/></label></div>
    <ErrorText>{error ? (c.errors[error as keyof Copy['errors']] ?? c.errors.unavailable) : null}</ErrorText><button className="button button-gold full-width" type="submit" disabled={busy}>{busy ? <Loader2 className="spin" size={18}/> : <Star size={18}/>} {busy ? c.reviews.publishing : c.reviews.publish}</button>
  </form></div>;
}
function ContactForm({ language, draft, setDraft, copy, whatsapp }: {
    language: Language;
    draft: string;
    setDraft: (s: string) => void;
    copy: Copy;
    whatsapp: (text?: string) => string;
}) {
    const c = copy;
    const [busy, setBusy] = useState(false), [error, setError] = useState(''), [sent, setSent] = useState<string | null>(null);
    const submission = useRef({ fingerprint: '', id: '' });
    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (busy)
            return;
        const values = new FormData(event.currentTarget);
        const data = { name: values.get('name'), contact: values.get('contact'), arrival: values.get('arrival'), message: values.get('message'), language, website: values.get('website') };
        const fingerprint = JSON.stringify(data);
        if (submission.current.fingerprint !== fingerprint)
            submission.current = { fingerprint, id: crypto.randomUUID() };
        const payload = { ...data, id: submission.current.id };
        try {
            validateInquiry(payload);
        }
        catch (e) {
            setError(e instanceof InputError ? e.code : 'invalid');
            return;
        }
        setBusy(true);
        setError('');
        try {
            const response = await fetch('/api/inquiries', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
            const result = await response.json() as {
                error?: string;
            };
            if (!response.ok) {
                setError(result.error ?? 'unavailable');
                return;
            }
            setSent(['GoSilk Travel', `${c.contact.name}: ${data.name}`, `${c.contact.contact}: ${data.contact}`, data.arrival ? `${c.contact.arrival}: ${data.arrival}` : '', `${c.contact.message}: ${data.message}`].filter(Boolean).join('\n'));
        }
        catch {
            setError('unavailable');
        }
        finally {
            setBusy(false);
        }
    }
    if (sent)
        return <div className="contact-success" role="status"><CheckCircle2 size={42}/><h3>{c.contact.successTitle}</h3><p>{c.contact.successText}</p><a className="button button-gold full-width" href={whatsapp(sent)} target="_blank" rel="noopener noreferrer"><SocialIcon brand="whatsapp" size={19}/>{c.contact.continueWhatsapp}</a><button className="text-button light-text" onClick={() => { setSent(null); setDraft(''); submission.current = { fingerprint: '', id: '' }; }}>{c.contact.another}</button></div>;
    return <form className="contact-form" onSubmit={submit} noValidate><label>{c.contact.name} *<input id="contact-name" name="name" autoComplete="given-name" maxLength={70} required/></label><label>{c.contact.contact} *<input name="contact" autoComplete="tel" maxLength={120} placeholder="+998 … / @username" required/></label><label>{c.contact.arrival} <small>({c.common.optional})</small><input name="arrival" type="date"/></label><label>{c.contact.message} *<textarea name="message" value={draft} onChange={e => setDraft(e.target.value)} placeholder={c.contact.placeholder} rows={4} minLength={10} maxLength={2000} required/></label><div className="honeypot" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off"/></label></div><ErrorText>{error ? (c.errors[error as keyof Copy['errors']] ?? c.errors.unavailable) : null}</ErrorText><button className="button button-gold full-width" disabled={busy} type="submit">{busy ? <Loader2 size={18} className="spin"/> : <Send size={17}/>} {busy ? c.contact.sending : c.contact.submit}</button><p className="form-helper">{c.contact.helper}</p></form>;
}
export default function Home() {
    const [language, setLanguage] = useState<Language>('uz');
    const [catalog, setCatalog] = useState<Catalog>(defaultCatalog);
    const c = catalog.settings.copy[language];
    const branding = catalog.settings.branding, contact = catalog.settings.contact;
    const imagePath = (index: number) => catalog.settings.destinationImages[index];
    const whatsapp = (text = '') => `https://wa.me/${contact.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
    useEffect(() => { const controller = new AbortController(); const refresh = () => fetch('/api/catalog', { cache: 'no-store', signal: controller.signal }).then(r => { if (!r.ok) throw new Error(); return r.json(); }).then(data => setCatalog(data as Catalog)).catch(() => {}); refresh(); window.addEventListener('focus', refresh); return () => { controller.abort(); window.removeEventListener('focus', refresh); }; }, []);
    useEffect(() => { const builtin = branding.logo === '/images/gosilk-logo.svg'; document.querySelectorAll<HTMLLinkElement>('link[rel=icon],link[rel="shortcut icon"]').forEach(link => { link.href = builtin ? '/favicon.svg?v=2' : branding.logo; if (builtin) link.type = 'image/svg+xml'; else link.removeAttribute('type'); }); }, [branding.logo]);
    const [menuOpen, setMenuOpen] = useState(false), [modal, setModal] = useState<ModalState>(null), [toast, setToast] = useState('');
    const [selectedCity, setSelectedCity] = useState('all'), [selectedDuration, setSelectedDuration] = useState('all'), [travellers, setTravellers] = useState('2');
    const [filters, setFilters] = useState({ city: 'all', duration: 'all' }), [contactDraft, setContactDraft] = useState('');
    const [reviews, setReviews] = useState<Review[]>([]), [summary, setSummary] = useState<Summary>(emptySummary), [reviewsLoading, setReviewsLoading] = useState(true), [reviewsError, setReviewsError] = useState(false), [hasMore, setHasMore] = useState(false), [reviewPage, setReviewPage] = useState(1), [sort, setSort] = useState('recent'), [ratingFilter, setRatingFilter] = useState(0);
    const langRef = useRef<HTMLDetailsElement>(null), requestVersion = useRef(0);
    useEffect(() => { try {
        const saved = localStorage.getItem('gosilk-language');
        if (languages.some(l => l.code === saved))
            setLanguage(saved as Language);
    }
    catch { } }, []);
    useEffect(() => { document.documentElement.lang = language; document.title = `GoSilk Travel — ${c.hero.title.replace('\n', ' ')}`; try {
        localStorage.setItem('gosilk-language', language);
    }
    catch { } }, [language, c.hero.title]);
    useEffect(() => { if (!toast)
        return; const id = setTimeout(() => setToast(''), 6000); return () => clearTimeout(id); }, [toast]);
    useEffect(() => { if (!menuOpen)
        return; const close = (e: KeyboardEvent) => { if (e.key === 'Escape')
        setMenuOpen(false); }; document.addEventListener('keydown', close); return () => document.removeEventListener('keydown', close); }, [menuOpen]);
    useEffect(() => { const close = (e: MouseEvent) => { if (langRef.current && !langRef.current.contains(e.target as Node))
        langRef.current.open = false; }; document.addEventListener('click', close); return () => document.removeEventListener('click', close); }, []);
    const fetchReviews = useCallback(async (page = 1, append = false) => { const version = ++requestVersion.current; setReviewsLoading(true); setReviewsError(false); try {
        const response = await fetch(`/api/reviews?page=${page}&sort=${sort}&rating=${ratingFilter}`, { cache: 'no-store' });
        if (!response.ok)
            throw new Error('Unavailable');
        const data = await response.json() as ReviewResponse;
        if (version !== requestVersion.current)
            return;
        setReviews(prev => append ? [...prev, ...data.reviews.filter(r => !prev.some(p => p.id === r.id))] : data.reviews);
        setSummary(data.summary);
        setReviewPage(data.page);
        setHasMore(data.hasMore);
    }
    catch {
        if (version === requestVersion.current)
            setReviewsError(true);
    }
    finally {
        if (version === requestVersion.current)
            setReviewsLoading(false);
    } }, [sort, ratingFilter]);
    useEffect(() => { fetchReviews(); }, [fetchReviews]);
    useEffect(() => { const refresh = () => { if (document.visibilityState === 'visible')
        fetchReviews(); }; window.addEventListener('focus', refresh); const timer = setInterval(refresh, 60000); return () => { clearInterval(timer); window.removeEventListener('focus', refresh); }; }, [fetchReviews]);
    function selectLanguage(code: Language) { setLanguage(code); if (langRef.current)
        langRef.current.open = false; }
    function plan(text = '') { if (text)
        setContactDraft(prev => prev || `${text}\n${c.search.travellers}: ${travellers}`); setModal(null); setMenuOpen(false); setTimeout(() => { document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' }); document.getElementById('contact-name')?.focus({ preventScroll: true }); }, 50); }
    function searchTours(event: FormEvent) { event.preventDefault(); setFilters({ city: selectedCity, duration: selectedDuration }); document.getElementById('tours')?.scrollIntoView({ behavior: 'smooth' }); }
    function clearFilters() { setSelectedCity('all'); setSelectedDuration('all'); setFilters({ city: 'all', duration: 'all' }); }
    function published() { setModal(null); setToast(c.reviews.success); if (sort !== 'recent' || ratingFilter !== 0) {
        setSort('recent');
        setRatingFilter(0);
    }
    else
        fetchReviews(); document.getElementById('reviews')?.scrollIntoView({ behavior: 'smooth' }); }
    const visibleTours = catalog.tours.map((tour, index) => ({ tour, index })).filter(({ tour }) => (filters.city === 'all' || filters.city === tour.cityKey) && (filters.duration === 'all' || (filters.duration === 'short' ? tour.duration <= 3 : tour.duration >= 4)));
    const activeTour = modal?.type === 'tour' ? catalog.tours[modal.index] : null;
    const money = formatMoney;
    const number = (amount: number) => new Intl.NumberFormat(localeCodes[language], { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(amount);
    const nav = [['tours', c.nav.tours], ['destinations', c.nav.destinations], ['about', c.nav.about], ['reviews', c.nav.reviews], ['contact', c.nav.contact]];
    const serviceIcons = [BedDouble, BusFront, Compass, Route];
    return <><a className="skip-link" href="#main">{c.nav.tours}</a><header className="site-header"><div className="header-inner"><Brand src={branding.logo}/><nav className="desktop-nav" aria-label="GoSilk Travel">{nav.map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}</nav><div className="header-actions"><details className="language-menu" ref={langRef}><summary aria-label={c.nav.language}><Globe2 size={17}/><span>{languages.find(l => l.code === language)?.short}</span><ChevronDown size={14}/></summary><div className="language-options">{languages.map(l => <button key={l.code} lang={l.code} aria-pressed={language === l.code} onClick={() => selectLanguage(l.code)}>{l.name}{language === l.code && <Check size={15}/>}</button>)}</div></details><button className="button button-navy header-cta" onClick={() => plan()}>{c.nav.plan}</button><button className="mobile-menu-button icon-button" aria-expanded={menuOpen} aria-controls="mobile-menu" aria-label={menuOpen ? c.nav.close : c.nav.menu} onClick={() => setMenuOpen(v => !v)}>{menuOpen ? <X /> : <Menu />}</button></div></div>{menuOpen && <nav id="mobile-menu" className="mobile-nav">{nav.map(([id, label]) => <a key={id} href={`#${id}`} onClick={() => setMenuOpen(false)}>{label}</a>)}<button className="button button-navy" onClick={() => plan()}>{c.nav.plan}</button></nav>}</header>
  <main id="main"><section className="hero" id="home" aria-labelledby="hero-title">{branding.heroMode === 'video' ? <HeroMedia video={branding.heroVideo} fallback={branding.heroFallbackVideo} poster={branding.heroPoster} alt={c.hero.location}/> : <img className="hero-photo" src={branding.heroPoster} alt={c.hero.location} fetchPriority="high" decoding="async"/>}<div className="hero-shade"/><div className="hero-content"><Eyebrow>{c.hero.eyebrow}</Eyebrow><h1 id="hero-title">{c.hero.title.split('\n').map((line, i) => <span key={i}>{line}</span>)}</h1><p className="hero-description">{c.hero.description}</p><div className="hero-buttons"><a className="button button-gold" href="#tours">{c.hero.primary}</a><button className="button button-ghost" onClick={() => plan()}>{c.hero.secondary}</button></div></div><span className="hero-location"><MapPin size={16}/>{c.hero.location}</span></section>
  <div className="search-container"><form className="trip-search" onSubmit={searchTours}><label className="search-field"><MapPin className="field-icon" size={26}/><span><b>{c.search.destination}</b><span className="select-wrap"><select value={selectedCity} onChange={e => setSelectedCity(e.target.value)}><option value="all">{c.search.anywhere}</option>{catalog.tours.filter((t, i, list) => list.findIndex(x => x.cityKey === t.cityKey) === i).map(t => <option key={t.cityKey} value={t.cityKey}>{t.translations[language].city}</option>)}</select><ChevronDown size={16}/></span></span></label><label className="search-field"><CalendarDays className="field-icon" size={25}/><span><b>{c.search.duration}</b><span className="select-wrap"><select value={selectedDuration} onChange={e => setSelectedDuration(e.target.value)}><option value="all">{c.search.anyDuration}</option><option value="short">{c.search.short}</option><option value="long">{c.search.long}</option></select><ChevronDown size={16}/></span></span></label><label className="search-field"><Users className="field-icon" size={26}/><span><b>{c.search.travellers}</b><span className="select-wrap"><select value={travellers} onChange={e => setTravellers(e.target.value)}>{[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => <option key={n} value={n}>{n}</option>)}</select><ChevronDown size={16}/></span></span></label><button className="button button-navy search-button" type="submit"><Search size={19}/>{c.search.search}</button></form></div>
  <div className="trust-strip wrap">{[Compass, BusFront, Route, BedDouble].map((Icon, i) => <div key={i}><Icon size={27} strokeWidth={1.4}/><span>{c.services[i === 0 ? 2 : i === 1 ? 1 : i === 2 ? 3 : 0].title}</span></div>)}</div>
  <section className="section wrap" id="tours"><div className="section-heading"><div><Eyebrow>{c.tourSection.eyebrow}</Eyebrow><h2>{c.tourSection.title}</h2><p className="section-intro">{c.tourSection.description}</p></div><button className="text-link" onClick={clearFilters}>{c.common.all}</button></div>{(filters.city !== 'all' || filters.duration !== 'all') && <div className="active-filters"><SlidersHorizontal size={15}/>{filters.city !== 'all' && <span>{catalog.tours.find(t => t.cityKey === filters.city)?.translations[language].city}</span>}{filters.duration !== 'all' && <span>{filters.duration === 'short' ? c.search.short : c.search.long}</span>}<button onClick={clearFilters}>{c.search.reset}<X size={14}/></button></div>}
  {visibleTours.length ? <div className="tour-grid">{visibleTours.map(({ tour, index: i }) => { const t = tour.translations[language]; return <article className="tour-card" key={tour.id}><button className="tour-image-button" onClick={() => setModal({ type: 'tour', index: i })} aria-label={`${c.common.details}: ${t.name}`}><img src={tour.images[0]} alt={t.city} loading="lazy"/><span className="photo-corner"><MapPin size={13}/>{t.city}</span></button><div className="tour-card-body"><span className="card-eyebrow">{t.city}</span><h3><button onClick={() => setModal({ type: 'tour', index: i })}>{t.name}</button></h3><p>{t.summary}</p><div className="tour-card-bottom"><span><CalendarDays size={17}/>{tour.duration} {c.common.days}</span><span className="card-price money">{money(tour.priceCents)} / {catalog.settings.booking[language].baseUnit}</span></div><button className="tour-details" onClick={() => setModal({ type: 'tour', index: i })}>{c.common.details}<Plus size={17}/></button></div></article>; })}</div> : <div className="no-results"><Compass size={38}/><h3>{c.tourSection.noResults}</h3><p>{c.tourSection.noResultsText}</p><button className="button button-navy" onClick={() => plan()}>{c.nav.plan}</button></div>}<p className="price-note">{c.common.priceNote}</p></section>
  <section className="section section-destinations wrap" id="destinations"><Eyebrow>{c.destinationSection.eyebrow}</Eyebrow><h2>{c.destinationSection.title}</h2><p className="section-intro">{c.destinationSection.description}</p><div className="destination-grid">{c.destinations.slice(0, 4).map((d, i) => <button className={`destination destination-${i}`} key={i} onClick={() => setModal({ type: 'destination', index: i })}><img src={imagePath(i)} alt="" loading="lazy"/><span className="destination-shade"/><span className="destination-caption"><span className="destination-title">{d.name}</span><span>{d.description}</span></span><span className="destination-open"><Plus size={20}/></span></button>)}</div><div className="extra-destinations"><span>{c.destinationSection.more}</span>{c.destinations.slice(4).map((d, i) => <button key={i} onClick={() => setModal({ type: 'destination', index: i + 4 })}><img src={imagePath(i + 4)} alt="" loading="lazy"/><span>{d.name}</span><Plus size={16}/></button>)}</div></section>
  <section className="journey-section"><div className="wrap section"><Eyebrow>{c.journey.eyebrow}</Eyebrow><h2>{c.journey.title}</h2><p className="section-intro">{c.journey.description}</p><div className="journey-grid">{[3, 0, 1, 2].map((city, i) => <article className="journey-stop" key={i}><span className="stop-number">{String(i + 1).padStart(2, '0')}</span><img src={imagePath(city)} alt={c.destinations[city].name} loading="lazy"/><div><h3>{c.destinations[city].name}</h3><p className="stop-day"><CalendarDays size={17}/>{c.journey.days[i]}</p><p className="stop-description">{c.journey.stops[i]}</p></div></article>)}</div><div className="journey-bottom"><p>{c.journey.note}</p><button className="button button-outline" onClick={() => plan(`${c.journey.title} — 7 ${c.common.days}`)}>{c.journey.cta}</button></div></div></section>
  <section className="section wrap" id="services"><Eyebrow>{c.serviceSection.eyebrow}</Eyebrow><h2>{c.serviceSection.title}</h2><p className="section-intro">{c.serviceSection.description}</p><div className="service-grid">{c.services.map((s, i) => { const Icon = serviceIcons[i]; return <article key={i}><Icon size={37} strokeWidth={1.3}/><h3>{s.title}</h3><p>{s.text}</p></article>; })}</div></section>
  <section className="section wrap about-section" id="about"><div className="about-image"><img src={branding.aboutImage} alt={c.about.imageAlt} loading="lazy"/><span className="about-caption"><MapPin size={15}/>{c.destinations[1].name}</span></div><div className="about-copy"><Eyebrow>{c.about.eyebrow}</Eyebrow><h2>{c.about.title}</h2><p>{c.about.p1}</p><p>{c.about.p2}</p><button className="text-link" onClick={() => plan()}>{c.about.cta}</button></div></section>
  <section className="section wrap process-section"><h2>{c.process.title}</h2><div className="process-grid">{c.process.steps.map((step, i) => <article key={i}><span className="process-number">{String(i + 1).padStart(2, '0')}</span><div><h3>{step.title}</h3><p>{step.text}</p></div></article>)}</div></section>
  <section className="reviews-section" id="reviews"><div className="section wrap"><div className="section-heading"><div><Eyebrow>{c.reviews.eyebrow}</Eyebrow><h2>{c.reviews.title}</h2><p className="section-intro">{c.reviews.description}</p></div><button className="button button-navy" onClick={() => setModal({ type: 'review' })}><Star size={17}/>{c.reviews.write}</button></div><div className="reviews-layout"><aside className="rating-summary"><p className="summary-label">{c.reviews.average}</p><div className="average-number">{summary.count ? number(summary.average) : '—'}<span>/ 5</span></div><Stars value={summary.average} size={25} label={summary.count ? `${number(summary.average)} / 5` : c.reviews.emptyTitle}/><p className="review-count">{reviewCount(language, summary.count)}</p><div className="rating-distribution">{[5, 4, 3, 2, 1].map(n => <button key={n} className={ratingFilter === n ? 'active' : ''} onClick={() => setRatingFilter(prev => prev === n ? 0 : n)} aria-label={`${c.reviews.filter}: ${n} / 5`} aria-pressed={ratingFilter === n}><span>{n}<Star size={12} fill="currentColor"/></span><span className="rating-bar"><span style={{ width: `${summary.count ? (summary.distribution[n] ?? 0) / summary.count * 100 : 0}%` }}/></span><span>{summary.distribution[n] ?? 0}</span></button>)}</div><p className="summary-note">{c.reviews.summaryNote}</p></aside><div className="review-results"><div className="review-toolbar"><label className="sr-only" htmlFor="rating-filter">{c.reviews.filter}</label><span className="select-wrap"><select id="rating-filter" value={ratingFilter} onChange={e => setRatingFilter(Number(e.target.value))}><option value={0}>{c.reviews.allRatings}</option>{[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n} / 5</option>)}</select><ChevronDown size={15}/></span><label className="sr-only" htmlFor="review-sort">{c.reviews.sort}</label><span className="select-wrap"><select id="review-sort" value={sort} onChange={e => setSort(e.target.value)}><option value="recent">{c.reviews.newest}</option><option value="highest">{c.reviews.highest}</option><option value="lowest">{c.reviews.lowest}</option></select><ChevronDown size={15}/></span></div>
  {reviewsError ? <div className="review-empty" role="status"><p>{c.errors.unavailable}</p><button className="button button-outline" onClick={() => fetchReviews()}>{c.common.retry}</button></div> : reviewsLoading && !reviews.length ? <div className="review-empty" role="status"><Loader2 className="spin" size={26}/><p>{c.common.loading}</p></div> : reviews.length ? <div className="review-cards">{reviews.map(review => <article className="review-card" key={review.id}><div className="review-card-top"><Stars value={review.rating}/><Quote size={25} strokeWidth={1}/></div><p className="review-text" lang={review.language}>{review.body}</p><div className="review-author"><span className="avatar">{review.name.charAt(0).toLocaleUpperCase()}</span><span><b>{review.name}</b>{review.country && <small>{review.country}</small>}</span><time dateTime={new Date(review.createdAt).toISOString()}>{reviewDate(language, review.createdAt)}</time></div><span className="review-trip">{catalog.tours.find(t => t.id === review.trip)?.translations[language].city ?? (tripIds.includes(review.trip as typeof tripIds[number]) ? c.tours[tripIds.indexOf(review.trip as typeof tripIds[number])].city : c.common.custom)}</span></article>)}</div> : <div className="review-empty"><div className="empty-review-icon"><MessageCircle size={34} strokeWidth={1}/><Star size={16}/></div><h3>{summary.count ? c.reviews.noMatching : c.reviews.emptyTitle}</h3><p>{summary.count ? '' : c.reviews.emptyText}</p>{summary.count ? <button className="text-link" onClick={() => setRatingFilter(0)}>{c.reviews.allRatings}</button> : <button className="text-link" onClick={() => setModal({ type: 'review' })}>{c.reviews.write}</button>}</div>}{hasMore && !reviewsError && <button className="button button-outline load-more" disabled={reviewsLoading} onClick={() => fetchReviews(reviewPage + 1, true)}>{reviewsLoading ? <Loader2 size={16} className="spin"/> : null}{c.reviews.more}</button>}<p className="review-language-note">{c.reviews.original}</p></div></div></div></section>
  <section className="section wrap faq-section" id="faq"><div className="faq-heading"><Eyebrow>{c.faq.eyebrow}</Eyebrow><h2>{c.faq.title}</h2><button className="text-link" onClick={() => plan()}>{c.about.cta}</button></div><div className="faq-items">{c.faq.items.map((item, i) => <details key={i} open={i === 0 ? true : undefined}><summary>{item.q}<span className="faq-toggle"><Plus size={19} className="faq-plus"/><Minus size={19} className="faq-minus"/></span></summary><p>{item.a}</p></details>)}</div></section>
  <section className="contact-section" id="contact"><div className="wrap contact-layout"><div className="contact-copy"><Eyebrow>{c.contact.eyebrow}</Eyebrow><h2>{c.contact.title}</h2><p className="contact-description">{c.contact.description}</p><div className="contact-details"><a href={`tel:${contact.phone.replace(/[^+\d]/g, '')}`}><Phone size={22}/><span><small>{c.contact.phone}</small>{contact.phone}</span></a><a href={`mailto:${contact.email}`}><Mail size={22}/><span><small>{c.contact.email}</small>{contact.email}</span></a><div><MapPin size={23}/><span>{c.contact.address}</span></div></div><a className="button button-gold-outline" href={whatsapp()} target="_blank" rel="noopener noreferrer"><SocialIcon brand="whatsapp" size={20}/>{c.contact.whatsapp}</a></div><ContactForm language={language} draft={contactDraft} setDraft={setContactDraft} copy={c} whatsapp={whatsapp}/></div></section></main>
  <footer className="site-footer wrap"><div className="footer-main"><div><Brand compact src={branding.logo}/><p>{c.footer.text}</p></div><nav>{nav.map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}</nav><div className="footer-social"><a href={contact.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram"><SocialIcon brand="instagram" size={20} branded/></a><a href={contact.telegram} target="_blank" rel="noopener noreferrer" aria-label="Telegram"><SocialIcon brand="telegram" size={20} branded/></a><a href={whatsapp()} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><SocialIcon brand="whatsapp" size={20} branded/></a></div></div><div className="footer-bottom"><a href="/admin" className="admin-footer-link">Admin</a><span>© {new Date().getFullYear()} GoSilk Travel. {c.footer.rights}</span><button className="text-button" onClick={() => setModal({ type: 'privacy' })}>{c.footer.privacy}</button><a href="#home">{c.footer.top}<ChevronUp size={15}/></a></div></footer>
  {toast && <div className="toast" role="status"><CheckCircle2 size={20}/><span>{toast}</span><button className="icon-button" onClick={() => setToast('')} aria-label={c.common.close}><X size={16}/></button></div>}
  {modal && <Modal closeLabel={c.common.close} title={modal.type === 'review' ? c.reviews.write : modal.type === 'tour' ? activeTour?.translations[language].name ?? '' : modal.type === 'destination' ? c.destinations[modal.index].name : c.footer.privacy} onClose={() => setModal(null)} wide={modal.type === 'tour'}>{modal.type === 'review' ? <ReviewForm language={language} onPublished={published} copy={c} tours={catalog.tours}/> : modal.type === 'tour' && activeTour ? <TourBooking key={activeTour.id} tour={activeTour} language={language} copy={c} initialPeople={Number(travellers)} whatsapp={contact.whatsapp} labels={catalog.settings.booking[language]}/> : modal.type === 'destination' ? <div><img className="modal-photo" src={imagePath(modal.index)} alt={c.destinations[modal.index].name}/><div className="modal-content"><Eyebrow>{c.destinationSection.eyebrow}</Eyebrow><h2>{c.destinations[modal.index].name}</h2><p>{c.destinations[modal.index].description}</p><p>{c.journey.note}</p><button className="button button-navy full-width" onClick={() => { const index = catalog.tours.findIndex(t => t.cityKey === tripIds[modal.index]); if (index >= 0) setModal({ type: 'tour', index }); else plan(c.destinations[modal.index].name); }}>{modal.index < 3 ? c.common.details : c.nav.plan}</button></div></div> : <div className="modal-content privacy-content"><Eyebrow>GOSILK TRAVEL</Eyebrow><h2>{c.footer.privacy}</h2><p>{c.footer.privacyText}</p><a className="text-link" href={`mailto:${contact.email}`}>{contact.email}</a></div>}</Modal>}
  </>;
}
