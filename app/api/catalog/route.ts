import { failure, json } from '../../../lib/api';
import { readCatalog } from '../../../lib/catalog-server';
export const dynamic = 'force-dynamic';
export async function GET() { try { return json(await readCatalog()); } catch (e) { return failure(e); } }
