'use strict';

/* ==========================================================================
   1. UTILITAIRES
   ========================================================================== */

const escapeHTML = (str) => {
    if (!str) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
};

// Une icône de config.js est soit du SVG inline, soit le chemin d'une image
const renderIcon = (icon) => {
    if (!icon) return '';
    return /\.(svg|png|jpe?g)$/i.test(icon)
        ? `<img src="${icon}" alt="icon" class="project-icon-img" style="width: 100%; height: 100%; object-fit: contain;">`
        : icon;
};

// Titre → slug d'URL (accents, apostrophes et ponctuation retirés)
const slugifyDoc = (title) => (title || '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[’‘'`()]/g, '')
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

// Texte multi-paragraphes de config.js (séparés par une ligne vide) → <p>
const toParagraphs = (txt) => (txt || '')
    .split(/\n\s*\n/)
    .filter(Boolean)
    .map(t => `<p>${escapeHTML(t.trim())}</p>`)
    .join('');

const copyText = (text) => {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    // Repli pour les navigateurs sans API presse-papiers
    return new Promise((resolve, reject) => {
        const ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        ok ? resolve() : reject(new Error('copie impossible'));
    });
};

/**
 * Date de dernière modification d'un document, au format fr-FR.
 * Les dates sont calculées par le workflow de déploiement (git log) et
 * livrées dans doc-dates.js : les demander à l'API GitHub coûtait une
 * requête par document, au-delà du quota anonyme de 60 par heure.
 */
function docDate(repoPath) {
    const raw = (window.DOC_DATES || {})[repoPath];
    if (!raw) return '';
    const d = new Date(raw);
    return isNaN(d.getTime()) ? '' : d.toLocaleDateString('fr-FR');
}

// Les PDF sont servis depuis le dépôt GitHub
const docUrl = (folder, file) =>
    `https://raw.githubusercontent.com/${config.profile.githubUser}/${config.profile.githubRepo}/main/Documents/${encodeURIComponent(folder)}/${encodeURIComponent(file)}`;

// Lien de partage d'un document : ouvre le site sur ce PDF (?proc= / ?proj=)
const docShareUrl = (param, title) => `${window.location.origin}/?${param}=${slugifyDoc(title)}`;

const SVG_ATTRS = 'xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"';
const ICONS = {
    read:     `<svg ${SVG_ATTRS} width="14" height="14" stroke-width="2.2"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>`,
    share:    `<svg ${SVG_ATTRS} width="14" height="14" stroke-width="2.2"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>`,
    info:     `<svg ${SVG_ATTRS} width="15" height="15" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`,
    link:     `<svg ${SVG_ATTRS} width="15" height="15" stroke-width="2.2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`,
    linkedin: '<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3zM10 9h3.8v1.7h.05c.53-.95 1.83-1.95 3.76-1.95C21.4 8.75 22 11.1 22 14.2V21h-4v-6c0-1.5-.03-3.4-2.1-3.4-2.1 0-2.42 1.6-2.42 3.3V21h-4z"/></svg>',
    mail:     `<svg ${SVG_ATTRS} width="15" height="15" stroke-width="2.2"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 7l10 6 10-6"/></svg>`,
    external: `<svg ${SVG_ATTRS} width="15" height="15" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>`,
    download: `<svg ${SVG_ATTRS} width="15" height="15" stroke-width="2"><path d="M12 3v12M7 10l5 5 5-5M4 21h16"/></svg>`,
    chevron:  '<svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none"><polyline points="6 9 12 15 18 9"></polyline></svg>',
    check:    `<svg ${SVG_ATTRS} width="18" height="18" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>`,
    github:   '<svg viewBox="0 0 24 24" width="26" height="26" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"></path></svg>',
    globe:    '<svg viewBox="0 0 24 24" width="26" height="26" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
    file:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="48" height="48"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>'
};

/**
 * Affiche un toast discret.
 * @param {string} message
 * @param {'success'|'info'|'error'} [type='success']
 */
function showToast(message, type = 'success', duration = 3000) {
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        document.body.appendChild(container);
    }
    const icons = {
        success: ICONS.check,
        info:  `<svg ${SVG_ATTRS} width="18" height="18" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`,
        error: `<svg ${SVG_ATTRS} width="18" height="18" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`
    };
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `<span class="toast-icon">${icons[type] || icons.info}</span><span class="toast-msg"></span>`;
    toast.querySelector('.toast-msg').textContent = message;
    container.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add('visible'));
    setTimeout(() => {
        toast.classList.remove('visible');
        toast.classList.add('leaving');
        setTimeout(() => toast.remove(), 300);
    }, duration);
}

/* ==========================================================================
   2. URL AU CHARGEMENT
   ========================================================================== */

// Un rechargement doit repartir de l'accroche. Deux choses l'en empêchent :
// la restauration automatique du navigateur, qui vise une position calculée
// avant que le JS n'injecte le contenu, et l'ancre que le menu laisse dans
// l'URL. Une ancre partagée est honorée une fois, puis retirée de l'URL pour
// que le rechargement suivant reparte du haut lui aussi.
(function () {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

    const cleanHash = () => history.replaceState({}, '', window.location.pathname + window.location.search);

    window.addEventListener('load', () => {
        const hash = window.location.hash;
        let target = null;
        if (hash && hash.length > 1) {
            try { target = document.querySelector(hash); } catch (e) { target = null; }
        }
        if (!target) { window.scrollTo(0, 0); if (hash) cleanHash(); return; }
        // 'instant' : au chargement on se place, on n'anime pas (html a scroll-behavior: smooth)
        target.scrollIntoView({ block: 'start', behavior: 'instant' });
        cleanHash();
    });

    // Le menu interne navigue par ancre : on nettoie l'URL une fois le saut fait.
    document.addEventListener('click', (e) => {
        const link = e.target.closest('a[href^="#"]');
        if (link && link.getAttribute('href').length > 1) setTimeout(cleanHash, 800);
    });
})();

// Anciens liens de partage /procedures/<slug> et /projet-technova/<slug> :
// si la page est servie sous ces chemins, on les ramène à ?proc= / ?proj=.
(function () {
    const segments = window.location.pathname.split('/').filter(Boolean);
    if (segments[0] === 'procedures' && segments[1]) {
        history.replaceState({}, '', '/?proc=' + encodeURIComponent(segments[1]));
    } else if (segments[0] === 'projet-technova' && segments[1]) {
        history.replaceState({}, '', '/?proj=' + encodeURIComponent(segments[1]));
    }
})();

/* ==========================================================================
   3. MODALES
   ========================================================================== */

function openModal(modal) {
    if (!modal) return;
    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
}

function closeModal(modal) {
    if (!modal) return;
    modal.style.display = 'none';
    document.body.style.overflow = '';
}

// Modale simple : un déclencheur (facultatif), un bouton ×, clic sur le fond
function wireModal(modalId, closeBtnId, triggerId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    document.getElementById(triggerId)?.addEventListener('click', (e) => {
        e.preventDefault();
        openModal(modal);
    });
    document.getElementById(closeBtnId)?.addEventListener('click', () => closeModal(modal));
    modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(modal); });
}

// Fiche « Plus d'infos » d'un document
function openProjectModal(item, dateStr) {
    const modal = document.getElementById('project-modal');
    if (!modal) return;
    document.getElementById('modal-project-title').innerText = item.title;
    const dateHtml = dateStr ? `<div class="modal-date-display" style="margin-bottom:10px; font-size:0.8rem; opacity:0.7;">📅 Ajouté le : ${dateStr}</div>` : '';
    document.getElementById('modal-project-desc').innerHTML = dateHtml + escapeHTML(item.longDescription || '');
    document.getElementById('modal-project-tags').innerHTML =
        (item.tags || []).map(t => `<span class="project-tag">${escapeHTML(t)}</span>`).join('') || 'Aucun tag';
    openModal(modal);
}

/**
 * Popup de bibliothèque (projets TechNova, procédures) : la grille et ses
 * contrôles vivent dedans, la page n'affiche qu'un point d'entrée.
 * Renvoie { open, close } ou null si la popup est absente.
 */
function wireDocsPopup(modalId, closeBtnId) {
    const modal = document.getElementById(modalId);
    if (!modal) return null;
    let lastTrigger = null;

    const open = (trigger) => {
        lastTrigger = trigger instanceof HTMLElement ? trigger : null;
        modal.classList.add('open');
        modal.setAttribute('aria-hidden', 'false');
        document.body.classList.add('pdf-modal-open');
        // Les cartes n'ont jamais croisé le viewport tant que la popup était
        // masquée : on lève l'animation d'apparition à la main.
        modal.querySelectorAll('.project-card').forEach(c => c.classList.add('card-revealed'));
        document.getElementById(closeBtnId)?.focus();
    };

    const close = () => {
        modal.classList.remove('open');
        modal.setAttribute('aria-hidden', 'true');
        // On ne rend le défilement que si aucune autre popup n'est ouverte
        if (!document.querySelector('.pdf-modal.open')) document.body.classList.remove('pdf-modal-open');
        lastTrigger?.focus();
    };

    document.getElementById(closeBtnId)?.addEventListener('click', close);
    modal.querySelector('.pdf-modal-overlay')?.addEventListener('click', close);
    document.addEventListener('keydown', (e) => {
        // Échap ferme d'abord le lecteur PDF s'il est ouvert par-dessus
        if (e.key === 'Escape' && modal.classList.contains('open')
            && !document.getElementById('pdf-modal')?.classList.contains('open')) close();
    });

    return { open, close };
}

/* ==========================================================================
   4. LECTEUR PDF PLEIN ÉCRAN (pdf.js)
   ========================================================================== */

// Crée la modale une seule fois et la réutilise
function ensurePDFModal() {
    let modal = document.getElementById('pdf-modal');
    if (modal) return modal;

    modal = document.createElement('div');
    modal.id = 'pdf-modal';
    modal.className = 'pdf-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-hidden', 'true');
    modal.innerHTML = `
        <div class="pdf-modal-overlay"></div>
        <div class="pdf-modal-content" role="document">
            <div class="pdf-modal-header">
                <h3 class="pdf-modal-title">Document</h3>
                <div class="pdf-modal-actions">
                    <a class="pdf-modal-btn" id="pdf-modal-open" target="_blank" rel="noopener" title="Ouvrir dans un nouvel onglet">
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                        <span>Nouvel onglet</span>
                    </a>
                    <button type="button" class="pdf-modal-btn" id="pdf-modal-share" title="Copier le lien de partage">
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
                        <span>Partager</span>
                    </button>
                    <a class="pdf-modal-btn" id="pdf-modal-download" download title="Télécharger le PDF">
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                        <span>Télécharger</span>
                    </a>
                    <button class="pdf-modal-close" id="pdf-modal-close" title="Fermer (Échap)" aria-label="Fermer">
                        <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                    </button>
                </div>
            </div>
            <div class="pdf-modal-body">
                <div class="pdf-modal-loader">Chargement du document...</div>
                <div class="pdf-modal-pages" aria-label="Pages du document"></div>
            </div>
        </div>
    `;
    document.body.appendChild(modal);

    modal.querySelector('.pdf-modal-overlay').addEventListener('click', closePDFModal);
    modal.querySelector('#pdf-modal-close').addEventListener('click', closePDFModal);
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.classList.contains('open')) closePDFModal();
    });

    const shareBtn = modal.querySelector('#pdf-modal-share');
    shareBtn.addEventListener('click', () => {
        const url = shareBtn.dataset.url;
        copyText(url).then(() => {
            const original = shareBtn.innerHTML;
            shareBtn.innerHTML = `${ICONS.check}<span>Copié !</span>`;
            shareBtn.classList.add('copied');
            showToast('Lien copié dans le presse-papier');
            setTimeout(() => { shareBtn.innerHTML = original; shareBtn.classList.remove('copied'); }, 2000);
        }).catch(() => showToast('Copie impossible', 'error'));
    });

    return modal;
}

/**
 * Ouvre un PDF dans la modale.
 * @param {string} url
 * @param {string} title
 * @param {string} [shareUrl] lien de partage ; sans lui, le bouton Partager est masqué
 */
function openPDFModal(url, title, shareUrl) {
    const modal = ensurePDFModal();
    const pagesEl = modal.querySelector('.pdf-modal-pages');
    const body = modal.querySelector('.pdf-modal-body');
    const loader = modal.querySelector('.pdf-modal-loader');
    const shareBtn = modal.querySelector('#pdf-modal-share');

    modal.querySelector('.pdf-modal-title').textContent = title || 'Document';
    modal.querySelector('#pdf-modal-open').href = url;
    modal.querySelector('#pdf-modal-download').href = url;
    shareBtn.hidden = !shareUrl;
    shareBtn.dataset.url = shareUrl || '';

    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('pdf-modal-open');

    // Jeton : une ouverture plus récente (ou la fermeture) annule le rendu en cours
    const token = (modal._token = (modal._token || 0) + 1);
    pagesEl.innerHTML = '';
    loader.style.display = 'block';
    loader.innerHTML = 'Chargement du document...';

    const fail = () => {
        if (token !== modal._token) return;
        loader.style.display = 'block';
        loader.innerHTML = "⚠️ Impossible d'afficher le document ici : utilisez <strong>« Nouvel onglet »</strong> ci-dessus.";
    };
    if (typeof pdfjsLib === 'undefined') { fail(); return; }

    // Chaque page est dessinée à la taille de la fenêtre. Une page seule
    // (attestation, souvent en paysage) tient entière à l'écran ; un document
    // de plusieurs pages remplit la largeur et défile.
    pdfjsLib.getDocument({ url }).promise.then(async (pdf) => {
        if (token !== modal._token) return;
        const pad = window.innerWidth < 640 ? 12 : 28;
        const availW = body.clientWidth - pad * 2;
        const availH = body.clientHeight - pad * 2;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        pagesEl.style.padding = pad + 'px';

        for (let n = 1; n <= pdf.numPages; n++) {
            const page = await pdf.getPage(n);
            if (token !== modal._token) return;
            const base = page.getViewport({ scale: 1 });
            let scale = pdf.numPages === 1
                ? Math.min(availW / base.width, availH / base.height)
                : Math.min(availW, 1000) / base.width;
            scale = Math.max(0.2, Math.min(scale, 3));

            const viewport = page.getViewport({ scale: scale * dpr });
            const canvas = document.createElement('canvas');
            canvas.className = 'pdf-modal-page';
            canvas.width = Math.floor(viewport.width);
            canvas.height = Math.floor(viewport.height);
            canvas.style.width = Math.floor(base.width * scale) + 'px';
            canvas.style.height = Math.floor(base.height * scale) + 'px';
            canvas.setAttribute('aria-label', `Page ${n} sur ${pdf.numPages}`);
            pagesEl.appendChild(canvas);
            await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
            if (n === 1 && token === modal._token) loader.style.display = 'none';
        }
    }).catch(fail);
}

function closePDFModal() {
    const modal = document.getElementById('pdf-modal');
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('pdf-modal-open');
    // Annule le rendu en cours et libère les pages dessinées
    modal._token = (modal._token || 0) + 1;
    modal.querySelector('.pdf-modal-pages').innerHTML = '';
}

/* ==========================================================================
   5. CARTES DOCUMENT (projets TechNova & procédures)
   Aperçu A4 à gauche, barre d'actions Lire / Partager / Infos à droite.
   ========================================================================== */

function closeAllDocShare() {
    document.querySelectorAll('.doc-share.open').forEach(wrap => {
        wrap.classList.remove('open');
        wrap.closest('.doc-card')?.classList.remove('share-open');
        wrap.querySelector('.doc-share-btn')?.setAttribute('aria-expanded', 'false');
    });
}
document.addEventListener('click', closeAllDocShare);

/**
 * Crée une carte document.
 * @param {{title:string, longDescription?:string, tags?:string[]}} item entrée de config.js
 * @param {{pdfUrl:string, shareUrl:string, iconHTML:string, date:string}} opts
 */
function createDocCard(item, opts) {
    const tags = item.tags || [];
    const safeTitle = escapeHTML(item.title);
    const desc = item.longDescription || '';
    const tagsHTML = tags.length
        ? `<div class="tags-container">${tags.slice(0, 3).map(t => `<span class="project-tag">${escapeHTML(t)}</span>`).join('')}${tags.length > 3 ? `<span class="project-tag" style="opacity: 0.7; font-weight: 700;">+${tags.length - 3}</span>` : ''}</div>`
        : '';

    const card = document.createElement('div');
    card.className = 'project-card doc-card';
    card.dataset.search = [item.title, desc, ...tags].join(' ').toLowerCase();
    card.dataset.tags = JSON.stringify(tags);
    card.innerHTML = `
        <div class="card-thumb" data-pdf-url="${opts.pdfUrl}" role="button" tabindex="0" aria-label="Lire le PDF : ${safeTitle}">
            <span class="doc-thumb-fallback" aria-hidden="true">${opts.iconHTML || ''}</span>
            <span class="doc-thumb-pages" hidden></span>
        </div>
        <div class="doc-card-body">
            <div class="doc-card-top meta">
                <h4>${safeTitle}</h4>
            </div>
            ${desc ? `<p class="doc-card-desc">${escapeHTML(desc)}</p>` : ''}
            ${tagsHTML}
            <div class="doc-card-actions">
                <button class="doc-btn doc-btn-main doc-read-btn" type="button">
                    ${ICONS.read}<span class="doc-btn-label">Lire</span>
                </button>
                <div class="doc-share">
                    <button class="doc-btn doc-share-btn" type="button" aria-haspopup="true" aria-expanded="false">
                        ${ICONS.share}<span class="doc-btn-label">Partager</span>
                    </button>
                    <div class="doc-share-menu" role="menu">
                        <button class="doc-share-item" type="button" role="menuitem" data-share="copy">${ICONS.link}Copier le lien</button>
                        <button class="doc-share-item" type="button" role="menuitem" data-share="linkedin">${ICONS.linkedin}Partager sur LinkedIn</button>
                        <button class="doc-share-item" type="button" role="menuitem" data-share="mail">${ICONS.mail}Envoyer par mail</button>
                        <div class="doc-share-sep"></div>
                        <p class="doc-share-hint">Lien direct vers le document.</p>
                    </div>
                </div>
                <button class="doc-btn doc-btn-icon doc-info-btn" type="button" title="Plus d'infos" aria-label="Plus d'infos">
                    ${ICONS.info}
                </button>
            </div>
        </div>
    `;

    // --- Lire ---
    const open = () => openPDFModal(opts.pdfUrl, item.title, opts.shareUrl);
    const thumb = card.querySelector('.card-thumb');
    thumb.addEventListener('click', open);
    thumb.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
    });
    card.querySelector('.doc-card-top h4').addEventListener('click', open);
    card.querySelector('.doc-read-btn').addEventListener('click', (e) => { e.stopPropagation(); open(); });
    if (window.observePdfThumb) window.observePdfThumb(thumb);

    // --- Infos ---
    card.querySelector('.doc-info-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        openProjectModal(item, opts.date);
    });

    // --- Partager ---
    const wrap = card.querySelector('.doc-share');
    const shareBtn = wrap.querySelector('.doc-share-btn');
    shareBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        // Au doigt, on préfère la feuille de partage du système quand elle existe
        if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
            navigator.share({ title: item.title, url: opts.shareUrl }).catch(() => {});
            return;
        }
        const willOpen = !wrap.classList.contains('open');
        closeAllDocShare();
        wrap.classList.toggle('open', willOpen);
        card.classList.toggle('share-open', willOpen);
        shareBtn.setAttribute('aria-expanded', String(willOpen));
    });

    wrap.querySelectorAll('.doc-share-item').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            switch (btn.dataset.share) {
                case 'copy':
                    copyText(opts.shareUrl)
                        .then(() => showToast('Lien copié dans le presse-papier'))
                        .catch(() => showToast('Copie impossible', 'error'));
                    break;
                case 'linkedin':
                    window.open('https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(opts.shareUrl), '_blank', 'noopener');
                    break;
                case 'mail':
                    window.location.href = 'mailto:?subject=' + encodeURIComponent(item.title)
                        + '&body=' + encodeURIComponent(item.title + '\n' + opts.shareUrl);
                    break;
            }
            closeAllDocShare();
        });
    });

    return card;
}

/**
 * Remplit une bibliothèque de documents : barre recherche + filtre par tag,
 * puis une carte par entrée de config.js.
 * @param {HTMLElement} grid
 * @param {object[]} items      config.projects ou config.procedures
 * @param {{folder:string, param:string, allLabel:string, placeholder:string,
 *          emptyText:string, defaultIcon?:string}} opts
 */
function renderDocLibrary(grid, items, opts) {
    const allTags = [...new Set(items.flatMap(it => it.tags || []))];

    // --- Contrôles ---
    const controls = document.createElement('div');
    controls.className = 'project-controls';
    controls.innerHTML = `
        <input type="text" class="project-search-input" placeholder="${escapeHTML(opts.placeholder)}">
        <div class="filter-dropdown-wrapper">
            <button type="button" class="filter-toggle-btn">Filtrer ${ICONS.chevron}</button>
            <div class="filter-dropdown-menu">
                <div class="filter-option active" data-tag="all">${escapeHTML(opts.allLabel)}</div>
                ${allTags.map(t => `<div class="filter-option" data-tag="${escapeHTML(t)}">${escapeHTML(t)}</div>`).join('')}
            </div>
        </div>`;
    const searchInput = controls.querySelector('input');
    const filterWrapper = controls.querySelector('.filter-dropdown-wrapper');
    const filterBtn = controls.querySelector('.filter-toggle-btn');
    const filterMenu = controls.querySelector('.filter-dropdown-menu');

    const noResult = document.createElement('div');
    noResult.className = 'no-result-msg';
    noResult.style.display = 'none';
    noResult.innerHTML = `<p>${escapeHTML(opts.emptyText)}</p>`;

    grid.before(controls);
    grid.after(noResult);

    let search = '';
    let tag = 'all';
    const applyFilters = () => {
        let visible = 0;
        grid.querySelectorAll('.project-card').forEach(card => {
            const ok = (!search || card.dataset.search.includes(search))
                && (tag === 'all' || JSON.parse(card.dataset.tags).includes(tag));
            card.style.display = ok ? '' : 'none';
            if (ok) visible++;
        });
        noResult.style.display = visible ? 'none' : 'block';
    };

    const closeMenu = () => { filterMenu.classList.remove('show'); filterBtn.classList.remove('active'); };

    searchInput.addEventListener('input', () => {
        search = searchInput.value.toLowerCase().trim();
        applyFilters();
    });
    filterBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        filterMenu.classList.toggle('show');
        filterBtn.classList.toggle('active');
    });
    filterMenu.addEventListener('click', (e) => {
        const option = e.target.closest('.filter-option');
        if (!option) return;
        tag = option.dataset.tag;
        filterMenu.querySelectorAll('.filter-option').forEach(el => el.classList.toggle('active', el === option));
        filterBtn.innerHTML = `${tag === 'all' ? 'Filtrer' : escapeHTML(tag)} ${ICONS.chevron}`;
        closeMenu();
        applyFilters();
    });
    document.addEventListener('click', (e) => { if (!filterWrapper.contains(e.target)) closeMenu(); });

    // --- Cartes ---
    items.forEach(item => {
        grid.appendChild(createDocCard(item, {
            pdfUrl: docUrl(opts.folder, item.path),
            shareUrl: docShareUrl(opts.param, item.title),
            iconHTML: item.icon ? renderIcon(item.icon) : (opts.defaultIcon || ''),
            date: docDate(`Documents/${opts.folder}/${item.path}`)
        }));
    });
}

// Ajoute le nombre d'éléments à côté du titre d'une section
function addCountBadge(sectionId, count) {
    const title = document.querySelector(`#${sectionId} h3`);
    if (!title) return;
    const badge = document.createElement('span');
    badge.className = 'section-count-badge';
    badge.textContent = count;
    title.appendChild(badge);
}

/* ==========================================================================
   6. SECTIONS DE LA PAGE
   ========================================================================== */

function renderHero() {
    const p = config.profile;
    const avatar = document.getElementById('hero-avatar');
    if (avatar) avatar.src = p.avatar;
    document.getElementById('hero-name').innerText = p.name;
    if (p.statusBadge) {
        document.getElementById('hero-status-text').innerText = p.statusBadge;
        document.getElementById('hero-status').hidden = false;
    }
    document.getElementById('profile-bio').innerText = p.bio;
    document.getElementById('footer-copy').innerHTML = `&copy; ${new Date().getFullYear()} ${escapeHTML(p.name)}.`;
    if (config.social.github) document.getElementById('link-github').href = config.social.github;
    if (config.social.linkedin) document.getElementById('link-linkedin').href = config.social.linkedin;

    // Machine à écrire
    const textEl = document.getElementById('typewriter-area');
    const txt = p.typewriterText;
    if (textEl && txt) {
        let i = 0;
        const type = () => { if (i < txt.length) { textEl.textContent += txt.charAt(i++); setTimeout(type, 50); } };
        setTimeout(type, 500);
    }
}

function renderNavigation() {
    const navList = document.getElementById('nav-list');
    const header = document.querySelector('.app-header');
    (config.navigation || []).forEach(item => {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.innerText = item.title;
        a.href = item.link;
        a.addEventListener('click', () => header?.classList.remove('menu-open'));
        li.appendChild(a);
        navList.appendChild(li);
    });
}

// Popup Contact : adresse, bouton Copier, et rappel dans le pied de page
function setupContact() {
    const email = config.profile.email || '';
    const emailText = document.getElementById('email-text');
    const copyBtn = document.getElementById('copy-email-btn');
    emailText.innerText = email;

    const footerEmail = document.getElementById('footer-email');
    if (email) {
        footerEmail.href = 'mailto:' + email;
        footerEmail.innerText = email;
        footerEmail.hidden = false;
        document.getElementById('footer-email-sep').hidden = false;
    }

    const resetCopyBtn = () => {
        copyBtn.innerText = 'Copier'; copyBtn.style.backgroundColor = ''; copyBtn.style.borderColor = '';
    };
    document.getElementById('email-trigger').addEventListener('click', resetCopyBtn);

    if (!email) return;
    copyBtn.addEventListener('click', () => {
        copyText(email).then(() => {
            copyBtn.innerText = 'Copié ! ✅'; copyBtn.style.backgroundColor = '#10b981'; copyBtn.style.borderColor = '#10b981';
            showToast('Adresse e-mail copiée !');
            setTimeout(resetCopyBtn, 2000);
        }).catch(() => {
            // Copie refusée : on sélectionne l'adresse pour un Ctrl+C manuel
            const range = document.createRange(); range.selectNodeContents(emailText);
            const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(range);
        });
    });
}

// Les boutons « Me contacter » des sections réutilisent la popup du hero
const openContact = () => document.getElementById('email-trigger')?.click();

// Mon profil : texte à gauche, faits à droite
function renderProfile() {
    const el = document.getElementById('profil-content');
    const p = config.profileSection;
    if (!el || !p) return;

    // Formation et alternance viennent des sections existantes : une seule
    // source de vérité, elles suivent toute mise à jour du parcours.
    const formation = (config.formations || [])[0];
    const alternance = (config.experiences || []).find(e => /alternance/i.test(e.role || ''));

    // Le logo (repris des photos de la timeline) est passé en variable CSS :
    // il devient une tuile de tête alignée sur toute la hauteur du bloc.
    const facts = [];
    if (formation) facts.push({ label: 'Formation', value: escapeHTML(formation.role), logo: formation.photo });
    if (alternance) facts.push({ label: 'Alternance', value: escapeHTML(alternance.company), logo: alternance.photo });
    if (p.location) facts.push({ label: 'Localisation', value: escapeHTML(p.location) });
    if (p.availability) {
        facts.push({ label: 'Disponibilité', value: `<span class="profil-dispo"><span class="profil-pulse"></span>${escapeHTML(p.availability)}</span>` });
    }

    el.innerHTML = `
        <div class="profil-text">
            ${p.heading ? `<h4>${escapeHTML(p.heading)}</h4>` : ''}
            ${toParagraphs(p.text)}
        </div>
        <div class="profil-facts">
            <dl>
                ${facts.map(f => `
                    <div class="profil-fact${f.logo ? ' has-logo' : ''}"${f.logo ? ` style="--profil-logo:url('assets/${encodeURI(f.logo)}')"` : ''}>
                        <dt>${escapeHTML(f.label)}</dt>
                        <dd>${f.value}</dd>
                    </div>`).join('')}
            </dl>
            <div class="profil-actions">
                <button type="button" class="profil-btn profil-btn-main" id="profil-contact">
                    <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 7l10 6 10-6"/></svg>
                    Me contacter
                </button>
                ${config.social.linkedin ? `
                    <a class="profil-btn profil-btn-linkedin" href="${escapeHTML(config.social.linkedin)}" target="_blank" rel="noopener noreferrer">
                        <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z"/></svg>
                        LinkedIn
                    </a>` : ''}
                ${p.cvUrl ? `
                    <a class="profil-btn" href="${escapeHTML(p.cvUrl)}" download>${ICONS.download} Mon CV</a>` : `
                    <span class="profil-btn is-disabled" aria-disabled="true" title="Le CV sera ajouté prochainement">${ICONS.download} CV bientôt disponible</span>`}
            </div>
        </div>
    `;
    el.querySelector('#profil-contact').addEventListener('click', openContact);
}

// Projet professionnel : bandeau dédié, masqué si config.careerProject.heading est vide
function renderCareerProject() {
    const section = document.getElementById('projet-pro');
    const cp = config.careerProject;
    if (!section || !cp || !cp.heading) return;
    document.getElementById('projet-pro-content').innerHTML = `
        <div class="projet-banner">
            <div class="projet-main">
                ${cp.kicker ? `<div class="projet-kicker">${escapeHTML(cp.kicker)}</div>` : ''}
                <h4>${escapeHTML(cp.heading)}</h4>
                ${toParagraphs(cp.text)}
                <div class="projet-actions">
                    <button type="button" class="projet-btn projet-btn-main" id="projet-contact">Me contacter</button>
                    <a class="projet-btn" href="#parcours">Voir mon parcours</a>
                </div>
            </div>
            ${(cp.facts || []).length ? `<dl class="projet-facts">${cp.facts.map(f => `
                <div><dt>${escapeHTML(f.label)}</dt><dd>${escapeHTML(f.value)}</dd></div>`).join('')}
            </dl>` : ''}
        </div>`;
    section.querySelector('#projet-contact').addEventListener('click', openContact);
    section.hidden = false;
}

// Bouton « Voir la suite » sous une liste plus longue que sa limite
function createToggleBtn(container, limit, txtMore) {
    const div = document.createElement('div'); div.className = 'load-more-container';
    const btn = document.createElement('button'); btn.className = 'load-more-btn'; btn.innerHTML = `<span>↓</span> ${txtMore}`;
    let expanded = false;
    btn.addEventListener('click', () => {
        expanded = !expanded;
        Array.from(container.children).forEach((child, i) => {
            if (i < limit) return;
            if (expanded) { child.classList.remove('hidden-item'); child.style.opacity = 0; setTimeout(() => child.style.opacity = 1, 50); }
            else { child.classList.add('hidden-item'); child.style.opacity = 0; }
        });
        btn.innerHTML = expanded ? '<span>↑</span> Masquer' : `<span>↓</span> ${txtMore}`;
    });
    div.appendChild(btn);
    container.after(div);
}

// Parcours et formations : une carte par entrée, la plus récente marquée « En cours »
const TIMELINE_LIMIT = 5;
function renderTimeline(listEl, data) {
    if (!listEl || !data) return;
    listEl.classList.add('timeline-enhanced');

    // Sans photo : pastille aux initiales, couleur déterministe selon le nom
    const badgeColors = [['#6366f1', '#a855f7'], ['#06b6d4', '#3b82f6'], ['#10b981', '#14b8a6'], ['#f59e0b', '#ef4444'], ['#ec4899', '#8b5cf6']];
    const initialsBadge = (name) => {
        const words = name.replace(/[^A-Za-zÀ-ÿ\s]/g, ' ').trim().split(/\s+/).filter(w => w.length > 2);
        const initials = words.length > 1 ? words[0][0] + words[1][0] : (words[0] || name).substring(0, 2);
        let hash = 0;
        for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) | 0;
        const [c1, c2] = badgeColors[Math.abs(hash) % badgeColors.length];
        return `<div class="tl-badge" style="background: linear-gradient(135deg, ${c1}, ${c2});" aria-hidden="true"><span>${escapeHTML(initials.toUpperCase())}</span></div>`;
    };
    const chip = (cls, icon, text) => `<span class="tl-chip ${cls}"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${icon}</svg>${escapeHTML(text)}</span>`;

    data.forEach((exp, index) => {
        const isCurrent = index === 0;
        const company = exp.company || '';
        const missions = (exp.longDescription || '').split('\n').map(l => l.trim()).filter(Boolean);

        const li = document.createElement('li');
        li.className = 'timeline-item tl-item' + (isCurrent ? ' tl-item-current' : '');
        if (index >= TIMELINE_LIMIT) li.classList.add('hidden-item');
        li.innerHTML = `
            <span class="tl-dot${isCurrent ? ' tl-dot-current' : ''}"></span>
            <div class="tl-header">
                ${exp.photo
                    ? `<img class="tl-photo" src="assets/${encodeURI(exp.photo)}" alt="${escapeHTML(company)}">`
                    : initialsBadge(company)}
                <div class="tl-header-text">
                    <div class="tl-top-row">
                        <span class="tl-company">${escapeHTML(company)}</span>
                        ${isCurrent ? '<span class="tl-current-badge"><span class="tl-pulse-dot"></span>En cours</span>' : ''}
                    </div>
                    <h4 class="tl-role">${escapeHTML(exp.role)}</h4>
                    <div class="tl-meta">
                        ${exp.duration ? '' : chip('tl-date-chip', '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>', exp.date)}
                        ${exp.duration ? chip('tl-duration-chip', '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>', exp.duration) : ''}
                        ${exp.location ? chip('tl-location-chip', '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>', exp.location) : ''}
                    </div>
                </div>
            </div>
            <ul class="timeline-missions tl-missions">${missions.map(m => `
                <li><span class="tl-check"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg></span><span>${escapeHTML(m)}</span></li>`).join('')}
            </ul>
        `;
        li.querySelector('.tl-photo')?.addEventListener('error', function () { this.remove(); });
        listEl.appendChild(li);
    });
    if (data.length > TIMELINE_LIMIT) createToggleBtn(listEl, TIMELINE_LIMIT, 'Voir la suite');
}

// Compétences : un bloc par domaine. Couleur surchargeable via competences[].accent
const COMP_ACCENTS = ['#6366f1', '#0ea5e9', '#ef4444', '#8b5cf6', '#10b981'];
function renderCompetences() {
    const list = document.getElementById('comp-list');
    if (!list || !(config.competences || []).length) return;
    list.innerHTML = config.competences.map((comp, i) => {
        const n = comp.details.length;
        return `
        <article class="comp-panel" style="--comp-accent:${comp.accent || COMP_ACCENTS[i % COMP_ACCENTS.length]}">
            <div class="comp-panel-head">
                <span class="comp-panel-icon">${renderIcon(comp.icon)}</span>
                <h4>${escapeHTML(comp.name)}</h4>
                <span class="comp-panel-count">${n} item${n > 1 ? 's' : ''}</span>
            </div>
            <ul class="comp-panel-list">
                ${comp.details.map(d => `<li>${escapeHTML(d)}</li>`).join('')}
            </ul>
        </article>`;
    }).join('');
}

// Certifications : Root-Me en vedette, attestations en rangées
function renderCertifications() {
    const certList = document.getElementById('cert-list');
    if (!certList || !config.certifications) return;

    // Plateformes d'entraînement mises en vedette (stats synchronisées par
    // rootme.yml et htb.yml). HTB reste en vedette même sans stats : la carte
    // pointe alors simplement vers le profil public.
    const isRootme = c => c.issuer === 'root-me.org' && c.rootmeStats;
    const isHtb = c => c.issuer === 'hackthebox.com';
    const isFeatured = c => isRootme(c) || isHtb(c);
    const featured = config.certifications.filter(isFeatured);
    const others = config.certifications.filter(c => !isFeatured(c));

    const linkBtn = (cert, label) => cert.url
        ? `<a class="cert-btn-ghost" href="${escapeHTML(cert.url)}" target="_blank" rel="noopener noreferrer">${ICONS.external} ${escapeHTML(label)}</a>`
        : '';
    const fmtDate = d => d
        ? new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })
        : '';
    const fmtNum = n => Number(n || 0).toLocaleString('fr-FR');

    const heroHTML = (cert, rankLabel, nums, themes, maj) => {
        const maxCount = themes.reduce((m, t) => Math.max(m, t.count), 1);
        return `
            <div class="cert-hero-top">
                <span class="cert-hero-logo">${renderIcon(cert.icon)}</span>
                <div class="cert-hero-id">
                    <h4>${escapeHTML(cert.name)}</h4>
                    <span>${escapeHTML(cert.issuer)}${rankLabel ? ` · rang « ${escapeHTML(rankLabel)} »` : ''}</span>
                </div>
                ${linkBtn(cert, 'Profil public')}
            </div>
            ${nums.length ? `<div class="cert-nums">${nums.map(([v, l]) => `
                <div class="cert-num"><b>${escapeHTML(String(v))}</b><span>${escapeHTML(l)}</span></div>`).join('')}</div>` : ''}
            ${themes.length ? `<div class="cert-themes">${themes.map(t => `
                <div class="cert-theme">
                    <span class="cert-theme-name">${escapeHTML(t.name)}</span>
                    <span class="cert-bar"><i style="width:${Math.round(t.count / maxCount * 100)}%"></i></span>
                    <b>${t.count}</b>
                </div>`).join('')}</div>` : ''}
            ${maj ? `<p class="cert-upd"><span class="cert-upd-dot"></span>Synchronisé chaque jour · dernière mise à jour le ${maj}</p>` : ''}
        `;
    };

    featured.forEach(cert => {
        const hero = document.createElement('article');
        hero.className = 'cert-hero';

        if (isRootme(cert)) {
            // ── Root-Me : statistiques mises à jour par rootme.yml ──
            const s = cert.rootmeStats;
            const rank = (s.top_percent !== null && s.top_percent !== undefined)
                ? `Top ${s.top_percent}%`
                : `#${fmtNum(s.position)}`;
            hero.innerHTML = heroHTML(cert, s.rang, [
                [s.total, 'Challenges résolus'],
                [s.score, 'Points'],
                [rank, 'Classement mondial'],
            ], s.themes || [], fmtDate(s.updated_at));
            // Objectif de classement : barre = part du chemin parcouru (objectif / position)
            const goal = cert.rootmeGoal;
            if (goal && s.position) {
                const reached = s.position <= goal;
                const pct = reached ? 100 : Math.round(goal / s.position * 100);
                const goalEl = document.createElement('div');
                goalEl.className = 'cert-goal';
                goalEl.innerHTML = `
                    <div class="cert-goal-head">
                        <span>Objectif : <b>top ${fmtNum(goal)}</b> mondial</span>
                        <span>${reached ? 'Atteint' : `encore ${fmtNum(s.position - goal)} places`}</span>
                    </div>
                    <span class="cert-bar"><i style="width:${pct}%"></i></span>`;
                hero.querySelector('.cert-nums').after(goalEl);
            }
        } else {
            // ── Hack The Box : statistiques mises à jour par htb.yml ──
            const s = cert.htbStats;
            hero.classList.add('cert-hero-htb');
            hero.innerHTML = s
                ? heroHTML(cert, s.level_title || s.rank, [
                    // Niveau du système d'XP ; repli sur les points si l'API XP n'a pas répondu
                    s.level ? [s.level, 'Niveau'] : [fmtNum(s.points), 'Points'],
                    [s.user_owns + s.system_owns, 'Flags machines'],
                    [s.ranking ? `#${fmtNum(s.ranking)}` : `${s.streak || 0} sem.`, s.ranking ? 'Classement mondial' : 'Série hebdo'],
                ], [], fmtDate(s.updated_at))
                : heroHTML(cert, '', [], [], '')
                    + `<p class="cert-upd">Machines et challenges en cours : progression détaillée sur le profil public.</p>`;
            // Progression vers le niveau suivant, même présentation que l'objectif Root-Me
            if (s && s.level) {
                const need = s.level_xp + s.level_xp_left;
                const pct = need ? Math.round(s.level_xp / need * 100) : 0;
                const lvl = document.createElement('div');
                lvl.className = 'cert-goal';
                lvl.innerHTML = `
                    <div class="cert-goal-head">
                        <span>Vers le <b>niveau ${s.level + 1}</b> : ${fmtNum(s.level_xp)} / ${fmtNum(need)} XP</span>
                        <span>encore ${fmtNum(s.level_xp_left)} XP</span>
                    </div>
                    <span class="cert-bar"><i style="width:${pct}%"></i></span>`;
                hero.querySelector('.cert-nums').after(lvl);
            }
        }
        certList.appendChild(hero);
    });

    // ── Rangées : aperçu de l'attestation à gauche, identité à droite ──
    if (!others.length) return;
    const rows = document.createElement('div');
    rows.className = 'cert-rows';
    others.forEach(cert => {
        const pdfUrl = cert.pdf ? docUrl('Certifs', cert.pdf) : null;
        const row = document.createElement('article');
        row.className = 'cert-row';
        row.innerHTML = `
            <div class="cert-thumb card-thumb${pdfUrl ? '' : (cert.logo ? ' cert-thumb-logo' : ' cert-thumb-empty')}"${pdfUrl ? ` data-pdf-url="${pdfUrl}" role="button" tabindex="0" aria-label="Voir l'attestation ${escapeHTML(cert.name)}"` : ''}>
                ${!pdfUrl && cert.logo
                    ? `<img class="cert-thumb-logo-img" src="${escapeHTML(cert.logo)}" alt="Logo ${escapeHTML(cert.name)}" loading="lazy">`
                    : `<span class="cert-thumb-fallback" aria-hidden="true">${renderIcon(cert.icon)}</span>`}
            </div>
            <div class="cert-row-body">
                <div class="cert-row-head">
                    <span class="cert-row-logo">${renderIcon(cert.icon)}</span>
                    <div class="cert-row-id">
                        <h4>${escapeHTML(cert.name)}${cert.status ? ` <span class="cert-status">${escapeHTML(cert.status)}</span>` : ''}</h4>
                        <span>${escapeHTML(cert.issuer || 'Certification')}</span>
                    </div>
                </div>
                <div class="cert-row-actions">
                    ${pdfUrl ? `<button type="button" class="cert-btn-main">
                        <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>
                        Voir l'attestation
                    </button>` : ''}
                    ${linkBtn(cert, 'Site officiel')}
                </div>
            </div>
        `;

        if (pdfUrl) {
            const open = () => openPDFModal(pdfUrl, cert.name);
            const thumb = row.querySelector('.cert-thumb');
            thumb.addEventListener('click', open);
            thumb.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
            });
            row.querySelector('.cert-btn-main').addEventListener('click', open);
            if (window.observePdfThumb) window.observePdfThumb(thumb);
        }
        rows.appendChild(row);
    });
    certList.appendChild(rows);
}

// Procédures : la section n'affiche qu'un point d'entrée, la bibliothèque
// complète s'ouvre en popup avec sa recherche et ses filtres.
function renderProcedures() {
    const grid = document.getElementById('procedure-grid');
    const procs = config.procedures || [];
    if (!procs.length) {
        grid.innerHTML = '<p style="color: var(--muted); font-style: italic;">Aucune procédure disponible pour le moment.</p>';
        return null;
    }
    addCountBadge('procedures', procs.length);

    const n = procs.length;
    document.getElementById('procs-entry-sub').textContent =
        `${n} procédure${n > 1 ? 's' : ''} technique${n > 1 ? 's' : ''} au format PDF`;

    // Répartition par thème : elle dit l'ampleur du travail mieux qu'une poignée de cartes
    const counts = {};
    procs.forEach(p => (p.tags || []).forEach(t => { counts[t] = (counts[t] || 0) + 1; }));
    document.getElementById('procs-entry-tags').innerHTML = Object.entries(counts)
        .sort((a, b) => b[1] - a[1])
        .map(([tag, c]) => `<span class="project-tag">${escapeHTML(tag)} · ${c}</span>`)
        .join('');

    const popup = wireDocsPopup('procs-modal', 'procs-modal-close');
    document.getElementById('procs-entry').addEventListener('click', (e) => popup.open(e.currentTarget));

    renderDocLibrary(grid, procs, {
        folder: 'Procédures',
        param: 'proc',
        allLabel: 'Toutes les procédures',
        placeholder: 'Rechercher une procédure...',
        emptyText: 'Aucune procédure ne correspond à votre recherche.',
        defaultIcon: ICONS.file
    });
    return popup;
}

// Projets perso : carte TechNova (ouvre la popup des documents) + config.personalProjects
function renderPersonalProjects() {
    const grid = document.getElementById('perso-project-grid');
    const projects = config.projects || [];
    const perso = config.personalProjects || [];
    let popup = null;

    if (!projects.length && !perso.length) {
        document.getElementById('perso-project-empty').style.display = 'block';
        return null;
    }

    if (projects.length) {
        popup = wireDocsPopup('docs-modal', 'docs-modal-close');
        renderDocLibrary(document.getElementById('project-grid'), projects, {
            folder: 'Projet',
            param: 'proj',
            allLabel: 'Tous les projets',
            placeholder: 'Rechercher par mot-clé (titre, description...)',
            emptyText: 'Aucun projet ne correspond à votre recherche.'
        });

        const card = document.createElement('div');
        card.className = 'project-card perso-card';
        card.innerHTML = `
            <div class="card-header" style="cursor: default;">
                <div class="icon">${renderIcon('assets/technova.png')}</div>
                <div class="meta">
                    <h4>Projets TechNova</h4>
                    <p>Simulation d'une refonte complète de l'architecture réseau d'une PME, documentée pas à pas.</p>
                </div>
            </div>
            <div class="perso-card-links">
                <button type="button" class="perso-link-btn perso-link-demo" aria-haspopup="dialog">
                    <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>
                    Voir les ${projects.length} documents
                </button>
            </div>
        `;
        card.querySelector('button').addEventListener('click', (e) => popup.open(e.currentTarget));
        grid.appendChild(card);
    }

    addCountBadge('projets-perso', perso.length + (projects.length ? 1 : 0));

    // Les tags ne sont pas affichés sur ces cartes : la recherche Ctrl+K s'en sert
    perso.forEach(proj => {
        let links = '';
        if (proj.github) {
            links += `<a href="${escapeHTML(proj.github)}" target="_blank" rel="noopener noreferrer" class="perso-link-btn">${ICONS.github} GitHub</a>`;
        }
        if (proj.demo) {
            links += `<a href="${escapeHTML(proj.demo)}" target="_blank" rel="noopener noreferrer" class="perso-link-btn perso-link-demo"><svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg> Voir le site</a>`;
        }
        const div = document.createElement('div');
        div.className = 'project-card perso-card';
        div.innerHTML = `
            <div class="card-header" style="cursor: default;">
                <div class="icon">${proj.icon ? renderIcon(proj.icon) : ICONS.globe}</div>
                <div class="meta">
                    <h4>${escapeHTML(proj.title)}</h4>
                    <p>${escapeHTML(proj.description || '')}</p>
                </div>
            </div>
            ${links ? `<div class="perso-card-links">${links}</div>` : ''}
        `;
        grid.appendChild(div);
    });
    return popup;
}

// Lien partagé (?proc=<slug> ou ?proj=<slug>) : ouvre la bibliothèque puis le PDF
function openSharedDoc(popups) {
    const params = new URLSearchParams(window.location.search);
    const targets = [
        { param: 'proc', items: config.procedures, folder: 'Procédures', popup: popups.procs },
        { param: 'proj', items: config.projects, folder: 'Projet', popup: popups.projects }
    ];
    for (const t of targets) {
        const value = params.get(t.param);
        if (!value) continue;
        const slug = slugifyDoc(value);
        const item = (t.items || []).find(it => slugifyDoc(it.title) === slug);
        if (!item) continue;
        // La popup est ouverte dessous : fermer le PDF ramène sur la bibliothèque
        t.popup?.open();
        openPDFModal(docUrl(t.folder, item.path), item.title, docShareUrl(t.param, item.title));
        history.replaceState({}, '', '/');
        return;
    }
}

/* ==========================================================================
   7. INTERFACE : thème, en-tête, défilement, animations
   ========================================================================== */

function setupTheme() {
    const btn = document.getElementById('theme-toggle');
    // Sombre par défaut, sauf si l'utilisateur a explicitement choisi le clair
    if (localStorage.getItem('theme') === 'light') {
        document.body.classList.add('light-mode');
        btn.innerText = '🌙';
    }
    btn.addEventListener('click', () => {
        const light = document.body.classList.toggle('light-mode');
        btn.innerText = light ? '🌙' : '☀️';
        localStorage.setItem('theme', light ? 'light' : 'dark');
    });
}

function setupScrollUI() {
    const header = document.querySelector('.app-header');
    const navCapsule = document.querySelector('.nav-capsule');
    const backToTop = document.getElementById('back-to-top');

    // Barre de progression en haut de page
    const bar = document.createElement('div');
    bar.id = 'scroll-progress';
    document.body.appendChild(bar);

    // Apparition des sections au défilement
    const sections = document.querySelectorAll('.section-wrapper');
    sections.forEach(sec => sec.classList.add('reveal'));

    let ticking = false;
    const update = () => {
        const y = window.scrollY;
        const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
        bar.style.width = (height > 0 ? (y / height) * 100 : 0) + '%';

        if (y > 50) header.classList.add('scrolled');
        else header.classList.remove('scrolled', 'menu-open');

        backToTop.classList.toggle('visible', y > 400);

        sections.forEach(sec => {
            if (sec.getBoundingClientRect().top < window.innerHeight - 100) sec.classList.add('active');
        });
        ticking = false;
    };
    window.addEventListener('scroll', () => {
        if (!ticking) { requestAnimationFrame(update); ticking = true; }
    }, { passive: true });
    update();

    backToTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

    // Menu mobile
    document.querySelector('.menu-icon').addEventListener('click', (e) => {
        e.stopPropagation();
        header.classList.toggle('menu-open');
    });
    document.addEventListener('click', (e) => {
        if (header.classList.contains('menu-open') && !navCapsule.contains(e.target)) header.classList.remove('menu-open');
    });
}

// Les cartes apparaissent en fondu quand elles entrent dans le viewport
function setupCardReveal() {
    if (!('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('card-revealed');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
    document.querySelectorAll('.project-card').forEach(card => {
        card.classList.add('card-reveal-init');
        observer.observe(card);
    });
}

function setupKeyboard() {
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            document.querySelectorAll('.modal-overlay').forEach(closeModal);
            closeAllDocShare();
        }
        if ((e.key === 'd' || e.key === 'D') && e.target.tagName !== 'INPUT') {
            document.getElementById('theme-toggle').click();
        }
    });
}

/* ==========================================================================
   8. RECHERCHE GLOBALE (Ctrl+K / Cmd+K)
   ========================================================================== */

function setupGlobalSearch() {
    const palette = document.createElement('div');
    palette.id = 'cmdk-palette';
    palette.innerHTML = `
        <div class="cmdk-overlay"></div>
        <div class="cmdk-content" role="dialog" aria-label="Recherche globale">
            <div class="cmdk-header">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                <input type="text" id="cmdk-input" placeholder="Rechercher un projet, une procédure, une certif..." autocomplete="off">
                <kbd class="cmdk-esc">Échap</kbd>
            </div>
            <div class="cmdk-results" id="cmdk-results"></div>
            <div class="cmdk-footer">
                <span><kbd>↑</kbd><kbd>↓</kbd> naviguer</span>
                <span><kbd>↵</kbd> ouvrir</span>
                <span><kbd>Échap</kbd> fermer</span>
            </div>
        </div>
    `;
    document.body.appendChild(palette);

    const input = palette.querySelector('#cmdk-input');
    const results = palette.querySelector('#cmdk-results');
    let selectedIndex = 0;
    let currentItems = [];

    const docItems = (list, type, icon, folder, param) => (list || []).map(p => ({
        type, icon, title: p.title, desc: p.longDescription || '', tags: p.tags || [],
        action: () => openPDFModal(docUrl(folder, p.path), p.title, docShareUrl(param, p.title))
    }));

    const index = [
        ...docItems(config.projects, 'Projet', '📁', 'Projet', 'proj'),
        ...docItems(config.procedures, 'Procédure', '📋', 'Procédures', 'proc'),
        ...(config.certifications || []).filter(c => c.pdf).map(c => ({
            type: 'Certif', icon: '🎓', title: c.name, desc: c.issuer || '', tags: [],
            action: () => openPDFModal(docUrl('Certifs', c.pdf), c.name)
        })),
        ...(config.personalProjects || []).map(p => ({
            type: 'Projet Perso', icon: '💻', title: p.title, desc: p.description || '', tags: p.tags || [],
            action: () => window.open(p.github || p.demo || '#', '_blank', 'noopener,noreferrer')
        })),
        ...['profil', 'projet-pro', 'parcours', 'competences', 'certifications', 'procedures', 'projets-perso', 'veille']
            .map(id => document.getElementById(id))
            .filter(el => el && !el.hidden && el.querySelector('h3, .veille-title'))
            .map(el => ({
                type: 'Section', icon: '📍', title: el.querySelector('h3, .veille-title').textContent.trim(),
                desc: 'Aller à la section', tags: [],
                action: () => el.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }))
    ];

    const normalize = (s) => (s || '').toString().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

    const updateSelection = () => {
        results.querySelectorAll('.cmdk-item').forEach((el, i) => {
            el.classList.toggle('selected', i === selectedIndex);
            if (i === selectedIndex) el.scrollIntoView({ block: 'nearest' });
        });
    };

    const render = (query) => {
        const q = normalize(query.trim());
        currentItems = !q ? index.slice(0, 8) : index.filter(item =>
            normalize(`${item.title} ${item.desc} ${item.tags.join(' ')} ${item.type}`).includes(q)
        ).slice(0, 12);
        selectedIndex = 0;

        if (!currentItems.length) {
            results.innerHTML = `<div class="cmdk-empty">Aucun résultat pour "${escapeHTML(query)}"</div>`;
            return;
        }
        results.innerHTML = currentItems.map((item, i) => `
            <div class="cmdk-item ${i === 0 ? 'selected' : ''}" data-idx="${i}">
                <span class="cmdk-icon">${item.icon}</span>
                <div class="cmdk-text">
                    <div class="cmdk-title">${escapeHTML(item.title)}</div>
                    <div class="cmdk-desc">${escapeHTML(item.desc.slice(0, 90))}${item.desc.length > 90 ? '…' : ''}</div>
                </div>
                <span class="cmdk-type">${item.type}</span>
            </div>
        `).join('');
        results.querySelectorAll('.cmdk-item').forEach(el => {
            const idx = parseInt(el.dataset.idx, 10);
            el.addEventListener('click', () => execute(idx));
            el.addEventListener('mouseenter', () => { selectedIndex = idx; updateSelection(); });
        });
    };

    const open = () => {
        palette.classList.add('open');
        document.body.classList.add('cmdk-open');
        input.value = '';
        render('');
        setTimeout(() => input.focus(), 50);
    };
    const close = () => {
        palette.classList.remove('open');
        document.body.classList.remove('cmdk-open');
    };
    const execute = (idx) => {
        const item = currentItems[idx];
        if (!item) return;
        close();
        setTimeout(item.action, 100);
    };

    document.addEventListener('keydown', (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            palette.classList.contains('open') ? close() : open();
            return;
        }
        if (!palette.classList.contains('open')) return;
        if (e.key === 'Escape') { e.preventDefault(); close(); }
        if (e.key === 'ArrowDown') { e.preventDefault(); selectedIndex = Math.min(selectedIndex + 1, currentItems.length - 1); updateSelection(); }
        if (e.key === 'ArrowUp') { e.preventDefault(); selectedIndex = Math.max(selectedIndex - 1, 0); updateSelection(); }
        if (e.key === 'Enter') { e.preventDefault(); execute(selectedIndex); }
    });
    input.addEventListener('input', () => render(input.value));
    palette.querySelector('.cmdk-overlay').addEventListener('click', close);

    // Bouton flottant pour mobile / découvrabilité
    const fab = document.createElement('button');
    fab.id = 'cmdk-fab';
    fab.setAttribute('aria-label', 'Ouvrir la recherche');
    fab.title = 'Recherche (Ctrl+K)';
    fab.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>';
    fab.addEventListener('click', open);
    document.body.appendChild(fab);
}

/* ==========================================================================
   9. SEO (JSON-LD) & SERVICE WORKER
   ========================================================================== */

function injectStructuredData() {
    const p = config.profile;
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: p.name,
        jobTitle: p.typewriterText || '',
        description: p.bio || '',
        url: window.location.origin,
        image: new URL(p.avatar, window.location.href).href,
        sameAs: [config.social.github, config.social.linkedin].filter(Boolean)
    });
    document.head.appendChild(script);
}

function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    // Enregistré après le chargement pour ne pas voler de bande passante
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').then(reg => {
            reg.addEventListener('updatefound', () => {
                const worker = reg.installing;
                worker?.addEventListener('statechange', () => {
                    if (worker.state === 'installed' && navigator.serviceWorker.controller) showUpdateToast();
                });
            });
        }).catch(err => console.warn('[SW] Erreur enregistrement:', err));
    });
}

function showUpdateToast() {
    const toast = document.createElement('div');
    toast.id = 'sw-update-toast';
    toast.innerHTML = `
        <span>🔄 Nouvelle version disponible</span>
        <button id="sw-update-btn">Actualiser</button>
        <button id="sw-update-close" aria-label="Fermer">×</button>
    `;
    document.body.appendChild(toast);
    toast.querySelector('#sw-update-btn').addEventListener('click', () => window.location.reload());
    toast.querySelector('#sw-update-close').addEventListener('click', () => toast.remove());
}

/* ==========================================================================
   10. INITIALISATION
   ========================================================================== */

registerServiceWorker();

document.addEventListener('DOMContentLoaded', () => {
    if (typeof config === 'undefined') {
        console.error("ERREUR : config.js n'est pas chargé.");
        return;
    }

    setupTheme();
    renderNavigation();
    renderHero();

    wireModal('email-modal', 'modal-close-btn', 'email-trigger');
    wireModal('legal-modal', 'legal-close-btn', 'legal-trigger');
    wireModal('info-modal', 'info-close-btn', 'info-trigger');
    wireModal('rss-modal', 'rss-close-btn', 'rss-trigger');
    wireModal('project-modal', 'project-close-btn');
    setupContact();

    renderProfile();
    renderCareerProject();
    renderTimeline(document.getElementById('exp-list'), config.experiences);
    renderTimeline(document.getElementById('formation-list'), config.formations);
    renderCompetences();
    renderCertifications();
    const popups = {
        procs: renderProcedures(),
        projects: renderPersonalProjects()
    };

    setupScrollUI();
    setupCardReveal();
    setupKeyboard();
    setupGlobalSearch();
    injectStructuredData();
    openSharedDoc(popups);
});
