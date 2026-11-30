'use client';

import { useState } from 'react';
import Image from 'next/image';
import { QrCode, Download, X, Share2, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

interface PassportQrModalProps {
  qrDataUrl: string;
  candidateName: string;
  passportId: string;
}

export function PassportQrModal({ qrDataUrl, candidateName, passportId }: PassportQrModalProps) {
  const [open, setOpen] = useState(false);

  function downloadQr() {
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `${candidateName.replace(/\s+/g, '-')}-passport-qr.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <>
      <Button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/40 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold px-3.5 py-2 shadow-md transition-all"
      >
        <QrCode className="h-3.5 w-3.5" />
        Passport QR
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
              className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="text-center mb-5">
              <div className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-indigo-950/80 border border-indigo-500/30 mb-3">
                <QrCode className="h-5 w-5 text-indigo-400" />
              </div>
              <h3 className="text-lg font-bold text-white">Candidate Passport QR</h3>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Print this QR on your paper CV or show it at walk-in interviews — employers scan it to view your live MANTECH profile.
              </p>
            </div>

            <div className="flex justify-center mb-5">
              <div className="p-4 rounded-2xl bg-white shadow-xl ring-4 ring-indigo-500/20">
                <Image
                  src={qrDataUrl}
                  alt="Passport QR Code"
                  width={180}
                  height={180}
                  className="rounded-xl"
                  unoptimized
                />
              </div>
            </div>

            <div className="rounded-xl border border-indigo-500/20 bg-indigo-950/30 p-3 mb-4 text-xs text-indigo-200 text-center leading-relaxed flex items-start gap-2">
              <ShieldCheck className="h-4 w-4 text-indigo-400 shrink-0 mt-0.5" />
              <span>
                Links directly to your live verified profile, readiness score, and view-only CV.
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Button
                onClick={downloadQr}
                className="bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold"
              >
                <Download className="h-3.5 w-3.5 mr-1.5" />
                Download QR
              </Button>
              <Button
                onClick={() => {
                  const url = `${window.location.origin}/intern-passports/${passportId}`;
                  if (navigator.share) {
                    navigator.share({ title: `${candidateName} – Candidate Passport`, url }).catch(() => {});
                  } else {
                    navigator.clipboard.writeText(url).then(() => toast.success('Passport link copied!')).catch(() => {});
                  }
                }}
                variant="outline"
                className="border-slate-600 bg-slate-800 text-white hover:bg-slate-700 hover:text-white rounded-xl text-xs font-bold"
              >
                <Share2 className="h-3.5 w-3.5 mr-1.5" />
                Share Link
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
