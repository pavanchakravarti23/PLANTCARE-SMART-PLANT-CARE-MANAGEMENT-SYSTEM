/**
 * Public Share Link & Scannable QR Code Modal.
 */

import { escapeHtml } from '../utils/helpers.js';
import { generateQrDataUrl, getActiveShareUrl } from '../utils/qr.js';
import { iconSpan, openModal, showToast } from '../utils/ui.js';

export async function openShareQrModal(initialUrl = null) {
  const defaultUrl = initialUrl || getActiveShareUrl();
  let initialQr = '';
  try {
    initialQr = await generateQrDataUrl(defaultUrl, 280);
  } catch {
    initialQr = '';
  }

  openModal(
    'Share Live App & QR Code',
    `
      <div style="display:flex; flex-direction:column; gap:14px; align-items:center; text-align:center;">
        <p class="muted-text" style="margin:0; font-size:0.86rem;">
          Scan this QR code with any mobile camera or copy the live URL to open PlantCare directly.
        </p>

        <div style="padding:14px; background:#FFFFFF; border:1px solid var(--border); border-radius:var(--radius-md); box-shadow:var(--shadow-xs);">
          <img
            id="share-qr-img"
            src="${escapeHtml(initialQr)}"
            alt="PlantCare QR Code"
            style="width:220px; height:220px; display:block;"
          />
        </div>

        <div class="form-group full-width" style="width:100%; text-align:left;">
          <label class="form-label" for="share-qr-url">Public App URL</label>
          <div style="display:flex; gap:8px;">
            <input class="form-control" id="share-qr-url" type="url" value="${escapeHtml(defaultUrl)}" />
            <button class="btn btn-secondary btn-sm" type="button" id="share-copy-btn">
              ${iconSpan('copy')} Copy Link
            </button>
          </div>
        </div>

        <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap;">
          <button class="btn btn-primary btn-sm" type="button" id="share-download-qr">
            ${iconSpan('download')} Download QR PNG
          </button>
          ${
            typeof navigator !== 'undefined' && typeof navigator.share === 'function'
              ? `<button class="btn btn-secondary btn-sm" type="button" id="share-native-btn">
                  ${iconSpan('share-2')} Share App
                </button>`
              : ''
          }
        </div>
      </div>
    `,
    (bodyEl) => {
      const urlInput = bodyEl.querySelector('#share-qr-url');
      const qrImg = bodyEl.querySelector('#share-qr-img');
      let currentDataUrl = initialQr;

      urlInput?.addEventListener('input', async () => {
        const nextUrl = urlInput.value.trim();
        if (!nextUrl) return;
        try {
          currentDataUrl = await generateQrDataUrl(nextUrl, 280);
          if (qrImg) qrImg.src = currentDataUrl;
        } catch {
          // ignore transient invalid URL while typing
        }
      });

      bodyEl.querySelector('#share-copy-btn')?.addEventListener('click', async () => {
        const target = urlInput?.value.trim() || defaultUrl;
        try {
          await navigator.clipboard.writeText(target);
          showToast('Public app link copied to clipboard!', 'success');
        } catch {
          showToast(target, 'info');
        }
      });

      bodyEl.querySelector('#share-download-qr')?.addEventListener('click', () => {
        if (!currentDataUrl) return;
        const link = document.createElement('a');
        link.href = currentDataUrl;
        link.download = 'plantcare-qr-code.png';
        document.body.appendChild(link);
        link.click();
        link.remove();
        showToast('Downloaded plantcare-qr-code.png', 'success');
      });

      bodyEl.querySelector('#share-native-btn')?.addEventListener('click', async () => {
        const target = urlInput?.value.trim() || defaultUrl;
        try {
          await navigator.share({
            title: 'PlantCare — Grow Better, Care Smarter',
            text: 'Real-Time Plant, Plot & Community Agri-Care Platform',
            url: target
          });
        } catch {
          // user cancelled native share
        }
      });
    }
  );
}
