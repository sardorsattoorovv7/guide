import { env } from "cloudflare:workers";
import { InputError } from "./validation";
export function database() {
    if (!env.DB)
        throw new Error("Database binding unavailable");
    return env.DB;
}
export async function readJson(request: Request, maxBytes = 12000) {
    const origin = request.headers.get("origin");
    if (origin && new URL(origin).host !== new URL(request.url).host)
        throw new InputError("origin");
    if (!request.headers.get("content-type")?.startsWith("application/json"))
        throw new InputError("invalid");
    const text = await request.text();
    if (new TextEncoder().encode(text).byteLength > maxBytes)
        throw new InputError("invalid");
    try {
        return JSON.parse(text) as unknown;
    }
    catch {
        throw new InputError("invalid");
    }
}
export async function session(request: Request) {
    const existing = request.headers.get("cookie")?.match(/(?:^|;\s*)gosilk_visitor=([a-f0-9-]{36})(?:;|$)/i)?.[1];
    const id = existing ?? crypto.randomUUID();
    const source = request.headers.get("cf-connecting-ip") ?? id;
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`gosilk-review-v1:${source}`));
    const hash = [...new Uint8Array(digest)].map(value => value.toString(16).padStart(2, "0")).join("");
    return { hash, cookie: `gosilk_visitor=${id}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${new URL(request.url).protocol === "https:" ? "; Secure" : ""}` };
}
export function json(data: unknown, status = 200, cookie?: string) {
    const headers = new Headers({ "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
    if (cookie)
        headers.set("Set-Cookie", cookie);
    return Response.json(data, { status, headers });
}
export function failure(error: unknown) {
    if (error instanceof InputError)
        return json({ error: error.code }, error.code === "origin" ? 403 : 400);
    console.error("GoSilk API unavailable", error instanceof Error ? error.message : "Unknown error");
    return json({ error: "unavailable" }, 503);
}
