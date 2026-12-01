import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

const RequestSchema = z.object({
  texts: z.array(z.string().min(1).max(2000)).min(1).max(80),
  target: z.enum(['fr', 'en']).default('fr'),
});

// Bounded server-side translation cache (persists across warm invocations)
const MAX_CACHE_ENTRIES = 6000;
const serverCache = new Map<string, string>();

const DELIMITER = '\n---MTSEP---\n';
const DELIMITER_SPLIT_RE = /\r?\n?\s*---MTSEP---\s*\r?\n?/;
const MAX_CHUNK_CHARS = 1100;

function cacheSet(key: string, value: string) {
  if (serverCache.size >= MAX_CACHE_ENTRIES) {
    // Evict oldest 10%
    const toDelete = Math.floor(MAX_CACHE_ENTRIES * 0.1);
    let deleted = 0;
    for (const k of serverCache.keys()) {
      serverCache.delete(k);
      deleted++;
      if (deleted >= toDelete) break;
    }
  }
  serverCache.set(key, value);
}

async function fetchGoogleTranslate(query: string, target: 'fr' | 'en'): Promise<string | null> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${target}&dt=t&q=${encodeURIComponent(query)}`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0',
      },
      cache: 'no-store',
    });
    clearTimeout(timeout);

    if (!res.ok) return null;
    const data = (await res.json()) as unknown;
    if (!Array.isArray(data) || !Array.isArray(data[0])) return null;

    const translated = (data[0] as unknown[])
      .map((seg) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
      .join('');

    return translated || null;
  } catch {
    return null;
  }
}

async function translateBatch(items: string[], target: 'fr' | 'en'): Promise<Record<string, string>> {
  const result: Record<string, string> = {};
  if (items.length === 0) return result;

  // Group into URL-safe chunks under MAX_CHUNK_CHARS
  const chunks: string[][] = [];
  let current: string[] = [];
  let currentLen = 0;

  for (const item of items) {
    const encodedLen = encodeURIComponent(item).length;
    if (current.length > 0 && currentLen + encodedLen + 40 > MAX_CHUNK_CHARS) {
      chunks.push(current);
      current = [item];
      currentLen = encodedLen;
    } else {
      current.push(item);
      currentLen += encodedLen + 20;
    }
  }
  if (current.length > 0) chunks.push(current);

  await Promise.all(
    chunks.map(async (chunk) => {
      if (chunk.length === 1) {
        const single = await fetchGoogleTranslate(chunk[0], target);
        if (single) {
          result[chunk[0]] = single.trim();
        }
        return;
      }

      const joined = chunk.join(DELIMITER);
      const translatedBlock = await fetchGoogleTranslate(joined, target);

      if (translatedBlock) {
        const parts = translatedBlock.split(DELIMITER_SPLIT_RE);
        if (parts.length === chunk.length) {
          for (let i = 0; i < chunk.length; i++) {
            const clean = parts[i].trim();
            if (clean) result[chunk[i]] = clean;
          }
          return;
        }
      }

      // Safe fallback if a delimiter was altered: translate individually in small slices
      for (let i = 0; i < chunk.length; i += 4) {
        const slice = chunk.slice(i, i + 4);
        await Promise.all(
          slice.map(async (text) => {
            const single = await fetchGoogleTranslate(text, target);
            if (single) result[text] = single.trim();
          })
        );
      }
    })
  );

  return result;
}

export async function POST(req: NextRequest) {
  try {
    const json = await req.json();
    const parsed = RequestSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid translation request.' }, { status: 400 });
    }

    const { target } = parsed.data;
    const uniqueTexts = Array.from(new Set(parsed.data.texts.map((t) => t.trim()).filter(Boolean)));

    const translations: Record<string, string> = {};
    const missing: string[] = [];

    for (const text of uniqueTexts) {
      const cacheKey = `${target}::${text}`;
      const cached = serverCache.get(cacheKey);
      if (cached) {
        translations[text] = cached;
      } else {
        missing.push(text);
      }
    }

    if (missing.length > 0) {
      const fresh = await translateBatch(missing, target);
      for (const [src, dst] of Object.entries(fresh)) {
        if (dst) {
          translations[src] = dst;
          cacheSet(`${target}::${src}`, dst);
        }
      }
    }

    return NextResponse.json({ translations, target });
  } catch (err) {
    console.error('[api/translate] error:', err);
    return NextResponse.json({ translations: {} }, { status: 200 });
  }
}
