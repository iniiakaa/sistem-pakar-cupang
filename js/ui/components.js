window.SPC = window.SPC || {};
(function (S) {
  'use strict';

  const ICONS = {
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41"/>',
    moon: '<path d="M20.4 14.5A8.5 8.5 0 0 1 9.5 3.6a8.5 8.5 0 1 0 10.9 10.9Z"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    alert: '<path d="M12 9v4m0 4h.01M10.3 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.7 3.86a2 2 0 0 0-3.4 0Z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4m0-4h.01"/>',
    shield: '<path d="M12 3 4 6v6c0 5 3.4 8.5 8 9 4.6-.5 8-4 8-9V6l-8-3Z"/><path d="M12 8v4m0 4h.01"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.4 2.4 4.6-5.2"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.6 2.6 0 0 1 5 1c0 1.8-2.5 2-2.5 3.5m0 3h.01"/>',
    print: '<path d="M6 9V4h12v5"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="6" rx="1"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    download: '<path d="M12 3v12m0 0-4-4m4 4 4-4"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
    save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z"/><path d="M17 21v-8H7v8M7 3v5h8"/>',
    compare: '<path d="M16 3h5v5M21 3l-7 7M8 21H3v-5M3 21l7-7"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2m-9 0 1 14h8l1-14"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    back: '<path d="m15 18-6-6 6-6"/>',
    forward: '<path d="m9 18 6-6-6-6"/>'
  };

  function esc(s) {
    return String(s ?? '').replace(/[&<>'"]/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
    }[c]));
  }

  function icon(name, cls) {
    const path = ICONS[name] || '';
    const extra = cls ? ' ' + cls : '';
    return `<svg class="icon${extra}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
  }

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function toast(message, type) {
    const region = document.getElementById('toast-region');
    if (!region) return;
    const el = document.createElement('div');
    el.className = 'toast' + (type ? ' ' + type : '');
    el.textContent = message;
    region.appendChild(el);
    setTimeout(() => {
      if (prefersReducedMotion()) {
        el.remove();
        return;
      }
      el.classList.add('is-leaving');
      setTimeout(() => el.remove(), 140);
    }, 3400);
  }

  function statusBadge(status) {
    const map = {
      disetujui: ['teal', 'Disetujui'],
      perlu_validasi: ['gold', 'Perlu validasi'],
      draft: ['neutral', 'Draft'],
      nonaktif: ['neutral', 'Nonaktif'],
      prototipe: ['gold', 'Mode Prototipe'],
      ketat: ['teal', 'Mode Ketat']
    };
    const item = map[status] || ['neutral', status];
    return `<span class="tag ${item[0]}">${esc(item[1])}</span>`;
  }

  function modal(html, onClose) {
    const dialog = document.getElementById('app-modal');
    const body = document.getElementById('app-modal-body');
    if (!dialog || !body) return;
    dialog.classList.remove('is-closing');
    body.innerHTML = html;
    if (!dialog.open) dialog.showModal();
    const handler = e => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeModal(onClose);
      }
    };
    dialog.addEventListener('keydown', handler, { once: true });
  }

  function closeModal(onClose) {
    const dialog = document.getElementById('app-modal');
    if (!dialog || !dialog.open) return;
    if (prefersReducedMotion()) {
      dialog.close();
      if (onClose) onClose();
      return;
    }
    dialog.classList.add('is-closing');
    setTimeout(() => {
      dialog.classList.remove('is-closing');
      if (dialog.open) dialog.close();
      if (onClose) onClose();
    }, 135);
  }

  function download(name, text, type) {
    const blob = new Blob([text], { type: type || 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 500);
    a.remove();
  }

  function copyText(text) {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text)
        .then(() => toast('Ringkasan disalin.'))
        .catch(() => fallbackCopy(text));
    } else {
      fallbackCopy(text);
    }
  }

  function fallbackCopy(text) {
    const x = document.createElement('textarea');
    x.value = text;
    document.body.appendChild(x);
    x.select();
    document.execCommand('copy');
    x.remove();
    toast('Ringkasan disalin.');
  }

  function applyTheme(theme) {
    const mode = theme === 'dark' ? 'dark' : 'light';
    const root = document.documentElement;
    root.classList.toggle('dark', mode === 'dark');
    root.classList.toggle('light', mode === 'light');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', mode === 'dark' ? '#0e0e0e' : '#f4f4f4');
    const btn = document.getElementById('theme-toggle');
    if (btn) {
      btn.innerHTML = icon(mode === 'dark' ? 'sun' : 'moon');
      btn.setAttribute('aria-label', mode === 'dark' ? 'Beralih ke mode terang' : 'Beralih ke mode gelap');
      btn.setAttribute('aria-pressed', mode === 'dark' ? 'true' : 'false');
    }
  }

  function toggleTheme() {
    const settings = S.store.getSettings();
    const next = settings.theme === 'dark' ? 'light' : 'dark';
    settings.theme = next;
    S.store.saveSettings(settings);
    applyTheme(next);
  }

  function enhanceDetails(container) {
    if (!container || prefersReducedMotion()) return;
    container.querySelectorAll('details.cause-item, details.accordion').forEach(details => {
      if (details.dataset.enhanced) return;
      details.dataset.enhanced = '1';
      const summary = details.querySelector('summary');
      const content = details.querySelector('.details-content, .accordion-body');
      if (!summary || !content || !content.animate) return;
      let anim = null;
      summary.addEventListener('click', e => {
        e.preventDefault();
        if (anim) anim.cancel();
        if (details.open) {
          const startHeight = content.offsetHeight;
          anim = content.animate(
            [{ height: startHeight + 'px', opacity: 1 }, { height: '0px', opacity: 0 }],
            { duration: 150, easing: 'cubic-bezier(0.4, 0, 1, 1)' }
          );
          anim.onfinish = () => {
            details.open = false;
            content.style.height = '';
            anim = null;
          };
        } else {
          details.open = true;
          const endHeight = content.offsetHeight;
          anim = content.animate(
            [{ height: '0px', opacity: 0 }, { height: endHeight + 'px', opacity: 1 }],
            { duration: 210, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
          );
          anim.onfinish = () => {
            content.style.height = '';
            anim = null;
          };
        }
      });
    });
  }

  S.ui = {
    esc,
    icon,
    toast,
    statusBadge,
    modal,
    closeModal,
    download,
    copyText,
    applyTheme,
    toggleTheme,
    enhanceDetails,
    prefersReducedMotion
  };
})(window.SPC);
