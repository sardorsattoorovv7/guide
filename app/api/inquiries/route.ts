import { database, failure, json, readJson, session } from "../../../lib/api";
import { readCatalog } from "../../../lib/catalog-server";
import { calculateQuote, type QuoteSelection } from "../../../lib/pricing";
import { InputError } from "../../../lib/validation";
import { validateInquiry } from "../../../lib/validation";
export const dynamic = "force-dynamic";
export async function POST(request: Request) {
    try {
        const raw = await readJson(request) as Record<string, unknown>;
        const input = validateInquiry(raw);
        let quote: unknown = null;
        if (raw.booking) {
            const booking = raw.booking as QuoteSelection & { tourId: string };
            const catalog = await readCatalog();
            const tour = catalog.tours.find(t => t.id === booking.tourId);
            if (!tour) throw new InputError("invalid");
            quote = { tourId: tour.id, tourName: tour.translations[input.language].name, selection: booking, ...calculateQuote(tour, booking) };
        }
        const db = database();
        const visitor = await session(request);
        const existing = await db.prepare("SELECT session_hash FROM inquiries WHERE id = ?").bind(input.id).first<{
            session_hash: string;
        }>();
        if (existing)
            return existing.session_hash === visitor.hash ? json({ ok: true }, 200, visitor.cookie) : json({ error: "invalid" }, 409);
        const recent = await db.prepare("SELECT COUNT(*) AS count FROM inquiries WHERE session_hash = ? AND created_at > ?").bind(visitor.hash, Date.now() - 3600000).first<{
            count: number;
        }>();
        if ((recent?.count ?? 0) >= 5)
            return json({ error: "rate" }, 429, visitor.cookie);
        await db.prepare("INSERT INTO inquiries (id, name, contact, arrival, message, language, created_at, session_hash, quote) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)").bind(input.id, input.name, input.contact, input.arrival, input.message, input.language, Date.now(), visitor.hash, quote ? JSON.stringify(quote) : null).run();
        return json({ ok: true, quote }, 201, visitor.cookie);
    }
    catch (error) {
        return failure(error);
    }
}
