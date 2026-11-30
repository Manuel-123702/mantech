import { NextRequest, NextResponse } from 'next/server';
import { generateQrDataUrl } from '@/lib/qr-code';

export async function GET(req: NextRequest) {
  const url = req.nextUrl.searchParams.get('url');
  if (!url) {
    return NextResponse.json({ error: 'url required' }, { status: 400 });
  }
  const qrDataUrl = await generateQrDataUrl(url, {
    width: 300,
    color: { dark: '#1e3a5f', light: '#ffffff' },
  });
  return NextResponse.json({ qrDataUrl });
}
