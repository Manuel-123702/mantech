'use client';

import { useState } from 'react';
import Image from 'next/image';
import { QrCode, X, Download, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface OpportunityQrModalProps {
  opportunitySlug: string;
  opportunityTitle: string;
  basePath?: 'internships' | 'jobs';
  externalUrl?: string | null;
  className?: string;
}

export function OpportunityQrModal({
  opportunitySlug,
  opportunityTitle,
  basePath = 'internships',
  externalUrl,
  className,
}: OpportunityQrModalProps) {
  const [open, setOpen] = useState(false);
  const [qrData, setQrData] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleOpen() {
    setOpen(true);
    if (qrData) return;
    setLoading(true);
    try {
      const url = `${window.location.origin}/${basePath}/${opportunitySlug}`;
      const res = await fetch(`/api/qr?url=${encodeURIComponent(url)}`);
      const data = await res.json();
      setQrData(data.qrDataUrl);
    } catch {
      setQrData(null);
    } finally {
      setLoading(false);
    }
  }

  function downloadQr() {
    if (!qrData) return;
    const link = document.createElement('a');
    link.href = qrData;
    link.download = `${opportunityTitle.replace(/\s+/g, '-').slice(0, 40)}-qr.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <>
      <Button
        type="button"
        onClick={handleOpen}
        variant="outline"
        size="sm"
        className={
          className ||
          'inline-flex items-center gap-1.5 border-slate-600 bg-slate-800/80 text-slate-100 hover:bg-slate-700 hover:text-white rounded-xl text-xs font-semibold'
        }
      >
        <QrCode className="h-3.5 w-3.5" />
        Share QR
      </Button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <div
            className="relative w-full max-w-sm rounded-3xl border border-slate-700/80 bg-slate-900 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="text-center mb-4">
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-2xl bg-slate-800 border border-slate-700 mb-3">
                <QrCode className="h-5 w-5 text-blue-400" />
              </div>
              <h3 className="text-base font-bold text-white leading-snug break-words px-2">
                {opportunityTitle}
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Scan to open this opportunity — ideal for flyers, campus notice boards, and WhatsApp sharing.
              </p>
            </div>

            <div className="flex justify-center mb-5">
              {loading ? (
                <div className="w-44 h-44 rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center">
                  <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : qrData ? (
                <div className="p-4 rounded-2xl bg-white shadow-lg">
                  <Image
                    src={qrData}
                    alt="Opportunity QR"
                    width={180}
                    height={180}
                    className="rounded-xl"
                    unoptimized
                  />
                </div>
              ) : (
                <div className="w-44 h-44 rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-500 text-xs">
                  Failed to load QR
                </div>
              )}
            </div>

            <div className="grid gap-2">
              {qrData && (
                <Button
                  onClick={downloadQr}
                  className="w-full bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold"
                >
                  <Download className="h-3.5 w-3.5 mr-1.5" />
                  Download QR Code
                </Button>
              )}
              {externalUrl && (
                <a
                  href={externalUrl.startsWith('http') ? externalUrl : `https://${externalUrl}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button className="w-full bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold">
                    <ExternalLink className="h-3.5 w-3.5 mr-1.5" />
                    Apply on Company Site
                  </Button>
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
