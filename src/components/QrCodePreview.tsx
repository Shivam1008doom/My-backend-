interface QrCodePreviewProps {
  qrCodeDataUrl: string | null;
  qrLabel: string;
  size?: number;
}

export function QrCodePreview({ qrCodeDataUrl, qrLabel, size = 200 }: QrCodePreviewProps) {
  return (
    <div className="flex flex-col items-center gap-3">
      <div
        className="rounded-xl bg-white p-3.5 shadow-[0_0_28px_rgba(168,85,247,0.22)] border border-purple-300/30 flex items-center justify-center"
        style={{ width: size + 28, height: size + 28 }}
      >
        {qrCodeDataUrl ? (
          <img
            src={qrCodeDataUrl}
            alt={qrLabel || 'Merchant Payment QR Code'}
            referrerPolicy="no-referrer"
            className="w-full h-full object-contain rounded-lg"
          />
        ) : (
          <svg
            viewBox="0 0 200 200"
            width={size}
            height={size}
            role="img"
            aria-label="Default Merchant UPI QR Code"
            className="text-neutral-950"
          >
            <rect width="200" height="200" fill="#ffffff" />
            <rect x="12" y="12" width="52" height="52" rx="4" fill="currentColor" />
            <rect x="20" y="20" width="36" height="36" rx="2" fill="#ffffff" />
            <rect x="28" y="28" width="20" height="20" rx="1" fill="currentColor" />
            <rect x="136" y="12" width="52" height="52" rx="4" fill="currentColor" />
            <rect x="144" y="20" width="36" height="36" rx="2" fill="#ffffff" />
            <rect x="152" y="28" width="20" height="20" rx="1" fill="currentColor" />
            <rect x="12" y="136" width="52" height="52" rx="4" fill="currentColor" />
            <rect x="20" y="144" width="36" height="36" rx="2" fill="#ffffff" />
            <rect x="28" y="152" width="20" height="20" rx="1" fill="currentColor" />
            <g fill="currentColor">
              <rect x="76" y="14" width="8" height="8" />
              <rect x="92" y="14" width="8" height="8" />
              <rect x="108" y="14" width="16" height="8" />
              <rect x="76" y="28" width="16" height="8" />
              <rect x="100" y="28" width="8" height="8" />
              <rect x="116" y="28" width="8" height="8" />
              <rect x="76" y="44" width="8" height="16" />
              <rect x="92" y="44" width="16" height="8" />
              <rect x="116" y="44" width="8" height="16" />
              <rect x="14" y="76" width="16" height="8" />
              <rect x="38" y="76" width="16" height="8" />
              <rect x="62" y="76" width="14" height="8" />
              <rect x="14" y="92" width="8" height="16" />
              <rect x="30" y="92" width="16" height="8" />
              <rect x="54" y="92" width="16" height="8" />
              <rect x="14" y="116" width="24" height="8" />
              <rect x="46" y="116" width="16" height="8" />
              <rect x="82" y="82" width="36" height="36" rx="6" fill="#6b21a8" />
              <path d="M92 92 L100 109 L108 92" stroke="#ffffff" strokeWidth="3.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              <rect x="136" y="76" width="16" height="8" />
              <rect x="160" y="76" width="24" height="8" />
              <rect x="136" y="92" width="8" height="24" />
              <rect x="152" y="92" width="16" height="8" />
              <rect x="176" y="92" width="8" height="16" />
              <rect x="152" y="108" width="24" height="8" />
              <rect x="76" y="136" width="16" height="8" />
              <rect x="100" y="136" width="24" height="8" />
              <rect x="136" y="136" width="16" height="16" />
              <rect x="160" y="136" width="24" height="8" />
              <rect x="76" y="152" width="8" height="20" />
              <rect x="92" y="152" width="16" height="8" />
              <rect x="116" y="152" width="8" height="24" />
              <rect x="160" y="152" width="16" height="16" />
              <rect x="180" y="152" width="8" height="24" />
              <rect x="92" y="168" width="16" height="16" />
              <rect x="136" y="168" width="16" height="16" />
              <rect x="160" y="176" width="16" height="8" />
            </g>
          </svg>
        )}
      </div>
      <p className="text-xs font-medium text-purple-200/80 tracking-wide">{qrLabel || 'Vespera Vault Merchant UPI'}</p>
    </div>
  );
}
