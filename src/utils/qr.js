/**
 * Real QR Code generator powered by `qrcode` for sharing the public PlantCare app URL.
 */

import QRCode from 'qrcode';

export const LIVE_PUBLIC_URL = 'https://varti-a1acc.web.app/';
export const GITHUB_PAGES_URL =
  'https://pavanchakravarti23.github.io/PLANTCARE-SMART-PLANT-CARE-MANAGEMENT-SYSTEM/';

export function getActiveShareUrl() {
  if (typeof window !== 'undefined' && window.location) {
    const { protocol, hostname, origin, pathname } = window.location;
    if (protocol === 'https:' && hostname && !hostname.includes('localhost')) {
      return `${origin}${pathname}`.replace(/#.*$/, '');
    }
  }
  return LIVE_PUBLIC_URL;
}

export async function generateQrDataUrl(url, width = 280) {
  const target = String(url || '').trim() || LIVE_PUBLIC_URL;
  return QRCode.toDataURL(target, {
    width,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#244C3A',
      light: '#FFFFFF'
    }
  });
}
