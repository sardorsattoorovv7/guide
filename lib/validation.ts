export const LANGUAGES = ["uz", "en", "ru", "fr", "it", "es"] as const;
export type Language = typeof LANGUAGES[number];
export const TRIPS = ["samarkand", "bukhara", "khiva", "custom"] as const;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export class InputError extends Error {
    code: string;
    constructor(code: string) { super(code); this.code = code; }
}
function clean(value: unknown, min: number, max: number, code: string) {
    if (typeof value !== "string")
        throw new InputError(code);
    const result = value.normalize("NFC").trim().replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
    if ([...result].length < min || [...result].length > max)
        throw new InputError(code);
    return result;
}
function common(payload: Record<string, unknown>) {
    if (!UUID.test(String(payload.id)))
        throw new InputError("invalid");
    if (!LANGUAGES.includes(payload.language as Language))
        throw new InputError("invalid");
    if (payload.website)
        throw new InputError("invalid");
    return { id: String(payload.id), language: payload.language as Language };
}
export function validateReview(value: unknown) {
    if (!value || typeof value !== "object" || Array.isArray(value))
        throw new InputError("invalid");
    const payload = value as Record<string, unknown>;
    const shared = common(payload);
    if (!Number.isInteger(payload.rating) || Number(payload.rating) < 1 || Number(payload.rating) > 5)
        throw new InputError("rating");
    if (!TRIPS.includes(payload.trip as typeof TRIPS[number]) && !/^tour-[a-f0-9-]{36}$/.test(String(payload.trip)))
        throw new InputError("invalid");
    if (payload.consent !== true)
        throw new InputError("consent");
    return {
        ...shared,
        name: clean(payload.name, 2, 70, "name"),
        country: clean(payload.country ?? "", 0, 70, "invalid"),
        trip: String(payload.trip),
        rating: Number(payload.rating),
        body: clean(payload.body, 20, 1500, "body"),
    };
}
export function validateInquiry(value: unknown) {
    if (!value || typeof value !== "object" || Array.isArray(value))
        throw new InputError("invalid");
    const payload = value as Record<string, unknown>;
    const shared = common(payload);
    const arrival = clean(payload.arrival ?? "", 0, 10, "invalid");
    if (arrival && (!/^\d{4}-\d{2}-\d{2}$/.test(arrival) || !Number.isFinite(Date.parse(arrival)) || new Date(arrival).toISOString().slice(0, 10) !== arrival))
        throw new InputError("invalid");
    return {
        ...shared,
        name: clean(payload.name, 2, 70, "name"),
        contact: clean(payload.contact, 5, 120, "contact"),
        arrival,
        message: clean(payload.message, 10, 2000, "message"),
    };
}
