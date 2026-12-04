import { cityImages, messages, tourDays, tourPrices, tripIds, type Copy } from './content';
import { bookingCopy, type BookingCopy } from './booking-copy';
import { InputError, LANGUAGES, type Language } from './validation';
export type TourText = { name: string; city: string; summary: string; body: string; itinerary: string[]; included: string[] };
export type Extras = { transport: boolean; tickets: boolean; meals: boolean; transportRates: [number, number, number]; ticketCents: number; mealCents: number };
export type Tour = { id: string; slug: string; status: 'published' | 'draft' | 'archived'; duration: number; priceCents: number; cityKey: string; images: string[]; translations: Record<Language, TourText>; extras: Extras; updatedAt: number };
export type SiteSettings = { booking: Record<Language, BookingCopy>; copy: Record<Language, Copy>; branding: { heroRevision: number; heroMode: 'video' | 'image'; logo: string; heroVideo: string; heroFallbackVideo: string; heroPoster: string; aboutImage: string }; destinationImages: string[]; contact: { phone: string; email: string; whatsapp: string; instagram: string; telegram: string } };
export type Catalog = { tours: Tour[]; settings: SiteSettings };
export const defaultSettings: SiteSettings = { booking: bookingCopy, copy: messages, branding: { heroRevision: 4, heroMode: 'image', logo: '/images/gosilk-logo.svg', heroVideo: 'https://www.youtube.com/watch?v=lmHJSkP0dTI&start=60&end=115', heroFallbackVideo: '', heroPoster: '/images/original-0.jpg', aboutImage: '/images/original-1.jpg' }, destinationImages: [...cityImages], contact: { phone: '+998 95 777 52 77', email: 'gosilktravel@gmail.com', whatsapp: '998957775277', instagram: 'https://www.instagram.com/gosilk.travel/', telegram: 'https://t.me/gosilktravel' } };
const included: Record<Language, string> = { uz: 'Dastur bo‘yicha sayrlar va safarni tashkil qilish', en: 'The listed visits and help arranging your trip', ru: 'Прогулки по программе и организация поездки', fr: 'Les visites du programme et l’organisation du voyage', it: 'Le visite in programma e l’organizzazione del viaggio', es: 'Las visitas del programa y la organización del viaje' };
export const defaultTours: Tour[] = tripIds.map((id, i) => ({ id, slug: id, status: 'published', duration: tourDays[i], priceCents: tourPrices[i] * 100, cityKey: id, images: [cityImages[i]], translations: Object.fromEntries(LANGUAGES.map(lang => { const t = messages[lang].tours[i]; return [lang, { name: t.name, city: t.city, summary: t.description, body: t.description, itinerary: [...t.itinerary], included: [included[lang]] }]; })) as Record<Language, TourText>, extras: { transport: true, tickets: true, meals: true, transportRates: [5000, 8000, 12000], ticketCents: 3000, mealCents: 1000 }, updatedAt: 0 }));
export const defaultCatalog: Catalog = { tours: defaultTours, settings: defaultSettings };
export function text(value: unknown, min = 0, max = 5000): string {
  if (typeof value !== 'string') throw new InputError('invalid');
  const s = value.normalize('NFC').trim().replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  if (s.length < min || s.length > max) throw new InputError('invalid');
  return s;
}
export function assetUrl(value: unknown, allowEmpty = false): string {
  const s = text(value, allowEmpty ? 0 : 1, 2048);
  if (!s && allowEmpty) return '';
  if (/^\/(?:images|media)\/[a-zA-Z0-9/._%-]+$/.test(s) && !s.includes('..')) return s;
  try { const u = new URL(s); if (u.protocol === 'https:' && !u.username && !u.password) return s; } catch { /* invalid */ }
  throw new InputError('invalid');
}
export function whole(value: unknown, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < min || value > max) throw new InputError('invalid');
  return value;
}
function record(value: unknown): Record<string, unknown> { if (!value || typeof value !== 'object' || Array.isArray(value)) throw new InputError('invalid'); return value as Record<string, unknown>; }
function lines(value: unknown, min = 0, max = 60): string[] { if (!Array.isArray(value) || value.length < min || value.length > max) throw new InputError('invalid'); return value.map(v => text(v, 1, 3000)); }
export function validateTour(value: unknown): Tour {
  const t = record(value), e = record(t.extras), translations = record(t.translations);
  const id = text(t.id, 1, 80), slug = text(t.slug, 1, 80), published = t.status === 'published';
  if (!/^[a-z0-9][a-z0-9-]*$/.test(id) || !/^[a-z0-9][a-z0-9-]*$/.test(slug) || !['published', 'draft', 'archived'].includes(String(t.status))) throw new InputError('invalid');
  if (![e.transport, e.tickets, e.meals].every(v => typeof v === 'boolean') || !Array.isArray(e.transportRates) || e.transportRates.length !== 3) throw new InputError('invalid');
  if (!Array.isArray(t.images) || t.images.length < (published ? 1 : 0) || t.images.length > 12) throw new InputError('invalid');
  const localized = Object.fromEntries(LANGUAGES.map(lang => { const l = record(translations[lang]); return [lang, { name: text(l.name, published ? 2 : 0, 160), city: text(l.city, published ? 2 : 0, 100), summary: text(l.summary, published ? 10 : 0, 600), body: text(l.body, published ? 10 : 0, 20000), itinerary: lines(l.itinerary, published ? 1 : 0), included: lines(l.included, 0, 30) }]; })) as Record<Language, TourText>;
  return { id, slug, status: t.status as Tour['status'], duration: whole(t.duration, 1, 90), priceCents: whole(t.priceCents, 0, 100000000), cityKey: text(t.cityKey, 1, 80), images: t.images.map(v => assetUrl(v)), translations: localized, extras: { transport: e.transport as boolean, tickets: e.tickets as boolean, meals: e.meals as boolean, transportRates: e.transportRates.map(v => whole(v, 0, 10000000)) as [number, number, number], ticketCents: whole(e.ticketCents, 0, 10000000), mealCents: whole(e.mealCents, 0, 10000000) }, updatedAt: Date.now() };
}
function validateCopy(value: unknown, template: unknown): unknown {
  if (typeof template === 'string') return text(value, 0, 6000);
  if (Array.isArray(template)) { if (!Array.isArray(value) || value.length !== template.length) throw new InputError('invalid'); return template.map((v, i) => validateCopy(value[i], v)); }
  const v = record(value); return Object.fromEntries(Object.entries(template as object).map(([k, child]) => [k, validateCopy(v[k], child)]));
}
export function validateSettings(value: unknown): SiteSettings {
  const s = record(value), b = record(s.branding), c = record(s.contact);
  if (!Array.isArray(s.destinationImages) || s.destinationImages.length !== 6) throw new InputError('invalid');
  const email = text(c.email, 5, 150), phone = text(c.phone, 5, 40), whatsapp = text(c.whatsapp, 7, 18);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^\+?[\d\s()-]+$/.test(phone) || !/^\d+$/.test(whatsapp)) throw new InputError('invalid');
  if (b.heroMode !== undefined && !['video', 'image'].includes(String(b.heroMode))) throw new InputError('invalid');
  return { booking: validateCopy(s.booking, bookingCopy) as Record<Language, BookingCopy>, copy: validateCopy(s.copy, messages) as Record<Language, Copy>, branding: { heroRevision: 4, heroMode: (b.heroMode ?? 'image') as SiteSettings['branding']['heroMode'], logo: assetUrl(b.logo), heroVideo: assetUrl(b.heroVideo, true), heroFallbackVideo: assetUrl(b.heroFallbackVideo, true), heroPoster: assetUrl(b.heroPoster), aboutImage: assetUrl(b.aboutImage) }, destinationImages: s.destinationImages.map(v => assetUrl(v)), contact: { phone, email, whatsapp, instagram: assetUrl(c.instagram), telegram: assetUrl(c.telegram) } };
}
