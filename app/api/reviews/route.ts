import { database, failure, json, readJson, session } from "../../../lib/api";
import { readCatalog } from "../../../lib/catalog-server";
import { validateReview } from "../../../lib/validation";
export const dynamic = "force-dynamic";
const publicColumns = "id, name, country, trip, rating, body, language, created_at AS createdAt";
export async function GET(request: Request) {
    try {
        const db = database();
        const params = new URL(request.url).searchParams;
        const page = Math.min(1000, Math.max(1, Math.trunc(Number(params.get("page")) || 1)));
        const requestedRating = Number(params.get("rating"));
        const rating = Number.isInteger(requestedRating) && requestedRating >= 1 && requestedRating <= 5 ? requestedRating : 0;
        const sort = params.get("sort");
        const order = sort === "highest" ? "rating DESC, created_at DESC, id DESC" : sort === "lowest" ? "rating ASC, created_at DESC, id DESC" : "created_at DESC, id DESC";
        const where = rating ? "WHERE deleted_at IS NULL AND rating = ?" : "WHERE deleted_at IS NULL";
        const args = rating ? [rating] : [];
        const [rows, aggregate, distribution, filtered] = await db.batch([
            db.prepare(`SELECT ${publicColumns} FROM reviews ${where} ORDER BY ${order} LIMIT 6 OFFSET ?`).bind(...args, (page - 1) * 6),
            db.prepare("SELECT COUNT(*) AS count, COALESCE(AVG(rating), 0) AS average FROM reviews WHERE deleted_at IS NULL"),
            db.prepare("SELECT rating, COUNT(*) AS count FROM reviews WHERE deleted_at IS NULL GROUP BY rating"),
            db.prepare(`SELECT COUNT(*) AS count FROM reviews ${where}`).bind(...args),
        ]);
        const summary = aggregate.results[0] as {
            count: number;
            average: number;
        };
        const buckets = distribution.results as {
            rating: number;
            count: number;
        }[];
        const filteredRows = filtered.results as {
            count: number;
        }[];
        return json({ reviews: rows.results, summary: { ...summary, distribution: Object.fromEntries(buckets.map(row => [row.rating, row.count])) }, page, hasMore: page * 6 < Number(filteredRows[0]?.count ?? 0) });
    }
    catch (error) {
        return failure(error);
    }
}
export async function POST(request: Request) {
    try {
        const input = validateReview(await readJson(request));
        if (input.trip.startsWith("tour-") && !(await readCatalog()).tours.some(t => t.id === input.trip)) return json({ error: "invalid" }, 400);
        const db = database();
        const visitor = await session(request);
        const existing = await db.prepare(`SELECT ${publicColumns}, session_hash FROM reviews WHERE id = ?`).bind(input.id).first();
        if (existing) {
            if (existing.session_hash !== visitor.hash)
                return json({ error: "invalid" }, 409);
            const { session_hash: _, ...review } = existing;
            return json({ review }, 200, visitor.cookie);
        }
        const recent = await db.prepare("SELECT COUNT(*) AS count FROM reviews WHERE session_hash = ? AND created_at > ?").bind(visitor.hash, Date.now() - 86400000).first<{
            count: number;
        }>();
        if ((recent?.count ?? 0) >= 3)
            return json({ error: "rate" }, 429, visitor.cookie);
        const createdAt = Date.now();
        await db.prepare("INSERT INTO reviews (id, name, country, trip, rating, body, language, created_at, session_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)").bind(input.id, input.name, input.country, input.trip, input.rating, input.body, input.language, createdAt, visitor.hash).run();
        return json({ review: { ...input, createdAt } }, 201, visitor.cookie);
    }
    catch (error) {
        return failure(error);
    }
}
