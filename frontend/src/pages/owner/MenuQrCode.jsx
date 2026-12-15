import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import toast from 'react-hot-toast';
import { Copy, Download, X } from 'lucide-react';

// ponytail: uses the address the owner opened the dashboard on; open it via the LAN/public URL, not localhost
const MenuQrCode = ({ hotel, onClose }) => {
  const url = `${window.location.origin}/menu/${hotel.slug}`;
  const [dataUrl, setDataUrl] = useState('');

  useEffect(() => {
    QRCode.toDataURL(url, { width: 512, margin: 2 }).then(setDataUrl);
  }, [url]);

  const copyLink = () =>
    navigator.clipboard
      .writeText(url)
      .then(() => toast.success('Link copied'))
      .catch(() => toast.error('Could not copy, select the link and copy it manually'));

  const isLocal = ['localhost', '127.0.0.1'].includes(window.location.hostname);

  return (
    <div className="mt-4 flex flex-col items-center gap-3 rounded-xl border border-neutral-200 p-4">
      {dataUrl && <img src={dataUrl} alt={`QR code for ${hotel.name} menu`} className="h-48 w-48" />}
      <p className="break-all text-center font-mono text-xs text-neutral-500">{url}</p>
      {isLocal && (
        <p className="text-center text-xs text-orange-600">
          This QR points to localhost and won't open on phones. Open the dashboard using your network or public address first.
        </p>
      )}
      <div className="flex flex-wrap justify-center gap-2">
        <button onClick={copyLink} className="btn-ghost">
          <Copy size={16} /> Copy link
        </button>
        <a href={dataUrl} download={`${hotel.slug}-menu-qr.png`} className="btn-primary">
          <Download size={16} /> Download
        </a>
        <button onClick={onClose} className="btn-ghost">
          <X size={16} /> Close
        </button>
      </div>
    </div>
  );
};

export default MenuQrCode;
