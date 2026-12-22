(function () {
  'use strict';

  var WEDDING_TARGET_ISO = '2027-01-23T08:00:00+07:00';
  var STORAGE_KEY_WISHES = 'shirly_eko_rsvp_wishes_v1';

  var body = document.body;
  var coverEl = document.getElementById('cover');
  var openBtn = document.getElementById('open-invitation-btn');
  var heroEl = document.getElementById('hero');
  var musicBtn = document.getElementById('music-toggle-btn');
  var musicIconNote = document.getElementById('music-icon-note');
  var musicIconDisc = document.getElementById('music-icon-disc');
  var bgAudio = document.getElementById('bg-music');
  var toastEl = document.getElementById('toast-banner');

  var isOpened = false;
  var isPlaying = false;
  var toastTimer = null;

  /* ------------------------------------------------------------------------
     DOM Visibility Helper (works on both HTMLElement & SVGElement)
     ------------------------------------------------------------------------ */
  function setVisible(el, visible) {
    if (!el) return;
    if (visible) {
      el.removeAttribute('hidden');
    } else {
      el.setAttribute('hidden', '');
    }
  }

  /* ------------------------------------------------------------------------
     Toast Feedback Helper
     ------------------------------------------------------------------------ */
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('is-visible');
    }, 2400);
  }

  /* ------------------------------------------------------------------------
     Personalized Guest Name via ?to= or ?kepada=
     ------------------------------------------------------------------------ */
  function initGuestName() {
    var guestDisplay = document.getElementById('guest-name-display');
    if (!guestDisplay) return;
    try {
      var params = new URLSearchParams(window.location.search);
      var rawName = params.get('to') || params.get('kepada');
      if (rawName && rawName.trim().length > 0) {
        guestDisplay.textContent = rawName.trim().slice(0, 80);
      }
    } catch (_) {
      // Ignore malformed query string
    }
  }

  /* ------------------------------------------------------------------------
     Music Control (HTMLAudioElement with Loop)
     ------------------------------------------------------------------------ */
  function updateMusicUI(playing) {
    isPlaying = playing;
    if (!musicBtn) return;
    musicBtn.setAttribute('aria-pressed', playing ? 'true' : 'false');
    musicBtn.setAttribute('aria-label', playing ? 'Jeda musik latar' : 'Putar musik latar');
    musicBtn.classList.toggle('is-playing', playing);
    setVisible(musicIconNote, !playing);
    setVisible(musicIconDisc, playing);
  }

  function startMusic() {
    if (!bgAudio) return;
    bgAudio.loop = true;
    bgAudio.volume = 0.7;
    updateMusicUI(true);
    var playPromise = bgAudio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(function () {
        updateMusicUI(false);
        showToast('Ketuk tombol musik untuk memutar lagu');
      });
    }
  }

  function pauseMusic() {
    updateMusicUI(false);
    if (bgAudio && !bgAudio.paused) {
      bgAudio.pause();
    }
  }

  function toggleMusic() {
    if (isPlaying) {
      pauseMusic();
      showToast('Musik latar dijeda');
    } else {
      startMusic();
      showToast('Musik latar diputar');
    }
  }

  if (bgAudio) {
    bgAudio.addEventListener('error', function () {
      updateMusicUI(false);
    });
  }

  if (musicBtn) {
    musicBtn.addEventListener('click', toggleMusic);
  }

  /* ------------------------------------------------------------------------
     1. Buka Undangan (Unlock Page, Reveal Content, Start Music, Scroll)
     ------------------------------------------------------------------------ */
  function openInvitation() {
    if (isOpened) return;
    isOpened = true;

    body.classList.remove('is-locked');
    body.classList.add('is-opened');
    startMusic();

    if (coverEl) {
      coverEl.classList.add('is-opening');
      var finishCover = function () {
        coverEl.classList.add('is-opened');
        coverEl.setAttribute('aria-hidden', 'true');
      };
      var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reducedMotion) {
        finishCover();
      } else {
        setTimeout(finishCover, 680);
      }
    }

    if (heroEl) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }

  if (openBtn) {
    openBtn.addEventListener('click', openInvitation);
  }

  /* ------------------------------------------------------------------------
     2. Live Countdown Timer
     ------------------------------------------------------------------------ */
  function initCountdown() {
    var targetMs = new Date(WEDDING_TARGET_ISO).getTime();
    var dEl = document.getElementById('cd-days');
    var hEl = document.getElementById('cd-hours');
    var mEl = document.getElementById('cd-minutes');
    var sEl = document.getElementById('cd-seconds');
    var statusEl = document.getElementById('countdown-status');

    function render() {
      var now = Date.now();
      var diff = targetMs - now;

      if (diff <= 0) {
        if (dEl) dEl.textContent = '00';
        if (hEl) hEl.textContent = '00';
        if (mEl) mEl.textContent = '00';
        if (sEl) sEl.textContent = '00';
        if (statusEl) {
          var elapsedHours = Math.abs(diff) / 3600000;
          statusEl.textContent = elapsedHours <= 12
            ? 'Hari Bahagia Sedang Berlangsung'
            : 'Terima Kasih Atas Doa Restu Anda';
          setVisible(statusEl, true);
        }
        return;
      }

      var days = Math.floor(diff / 86400000);
      var hours = Math.floor((diff / 3600000) % 24);
      var minutes = Math.floor((diff / 60000) % 60);
      var seconds = Math.floor((diff / 1000) % 60);

      if (dEl) dEl.textContent = String(days).padStart(2, '0');
      if (hEl) hEl.textContent = String(hours).padStart(2, '0');
      if (mEl) mEl.textContent = String(minutes).padStart(2, '0');
      if (sEl) sEl.textContent = String(seconds).padStart(2, '0');
    }

    render();
    setInterval(render, 1000);
  }

  /* ------------------------------------------------------------------------
     3. Copy Bank Account Number (Clipboard API + Reliable Fallback)
     ------------------------------------------------------------------------ */
  function copyTextToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () {
        return legacyCopy(text);
      });
    }
    return legacyCopy(text);
  }

  function legacyCopy(text) {
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      var ok = false;
      try {
        ok = document.execCommand('copy');
      } catch (_) {
        ok = false;
      }
      document.body.removeChild(ta);
      if (ok) resolve();
      else reject(new Error('Clipboard copy unavailable'));
    });
  }

  function initCopyButtons() {
    var copyButtons = document.querySelectorAll('[data-copy-account]');
    copyButtons.forEach(function (btn) {
      var labelEl = btn.querySelector('.copy-btn-label');
      var copyIcon = btn.querySelector('.copy-icon');
      var checkIcon = btn.querySelector('.check-icon');
      var originalLabel = labelEl ? labelEl.textContent : 'Salin Nomor Rekening';
      var resetTimer = null;

      btn.addEventListener('click', function () {
        var acct = btn.getAttribute('data-copy-account') || '';
        var bankName = btn.getAttribute('data-bank-name') || 'Rekening';

        copyTextToClipboard(acct).then(function () {
          btn.classList.add('is-copied');
          if (labelEl) labelEl.textContent = 'Nomor Disalin';
          setVisible(copyIcon, false);
          setVisible(checkIcon, true);
          showToast('Nomor rekening ' + bankName + ' disalin');

          if (resetTimer) clearTimeout(resetTimer);
          resetTimer = setTimeout(function () {
            btn.classList.remove('is-copied');
            if (labelEl) labelEl.textContent = originalLabel;
            setVisible(copyIcon, true);
            setVisible(checkIcon, false);
          }, 2200);
        }).catch(function () {
          showToast('Salin manual nomor: ' + acct);
        });
      });
    });
  }

  /* ------------------------------------------------------------------------
     4. Interactive RSVP & Guestbook (with Safe localStorage Persistence)
     ------------------------------------------------------------------------ */
  function createWishCard(item) {
    var card = document.createElement('article');
    card.className = 'wish-card';

    var header = document.createElement('div');
    header.className = 'wish-header';

    var h4 = document.createElement('h4');
    h4.className = 'wish-author';
    h4.textContent = item.name;

    var badge = document.createElement('span');
    badge.className = 'wish-badge' + (item.attendance === 'Berhalangan' ? ' is-absent' : '');
    badge.textContent = item.attendance;

    var p = document.createElement('p');
    p.className = 'wish-body';
    p.textContent = item.message;

    header.appendChild(h4);
    header.appendChild(badge);
    card.appendChild(header);
    card.appendChild(p);
    return card;
  }

  function initRSVP() {
    var rsvpForm = document.getElementById('rsvp-form');
    var guestbookList = document.getElementById('guestbook-list');
    if (!rsvpForm || !guestbookList) return;

    // Load saved wishes from localStorage
    try {
      var saved = JSON.parse(localStorage.getItem(STORAGE_KEY_WISHES) || '[]');
      if (Array.isArray(saved)) {
        saved.slice().reverse().forEach(function (item) {
          if (item && item.name && item.message) {
            guestbookList.insertBefore(createWishCard(item), guestbookList.firstChild);
          }
        });
      }
    } catch (_) {
      // Ignore storage read errors
    }

    rsvpForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var nameInput = document.getElementById('rsvp-name');
      var attInput = document.getElementById('rsvp-attendance');
      var msgInput = document.getElementById('rsvp-message');
      if (!nameInput || !attInput || !msgInput) return;

      var nameVal = nameInput.value.trim();
      var attVal = attInput.value || 'Hadir';
      var msgVal = msgInput.value.trim();
      if (!nameVal || !msgVal) return;

      var newWish = { name: nameVal, attendance: attVal, message: msgVal };
      guestbookList.insertBefore(createWishCard(newWish), guestbookList.firstChild);
      guestbookList.scrollTop = 0;

      try {
        var current = JSON.parse(localStorage.getItem(STORAGE_KEY_WISHES) || '[]');
        if (!Array.isArray(current)) current = [];
        current.unshift(newWish);
        localStorage.setItem(STORAGE_KEY_WISHES, JSON.stringify(current.slice(0, 30)));
      } catch (_) {
        // Ignore storage write errors
      }

      rsvpForm.reset();
      showToast('Ucapan & konfirmasi Anda tersimpan!');
    });
  }

  /* ------------------------------------------------------------------------
     5. Gallery Lightbox
     ------------------------------------------------------------------------ */
  function initLightbox() {
    var modal = document.getElementById('gallery-lightbox');
    var modalImg = document.getElementById('lightbox-image');
    var modalCaption = document.getElementById('lightbox-caption');
    var closeBtn = document.getElementById('lightbox-close');
    var triggers = document.querySelectorAll('.gallery-trigger');

    if (!modal || !modalImg || !closeBtn) return;

    function closeModal() {
      setVisible(modal, false);
      modalImg.src = '';
    }

    triggers.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var img = btn.querySelector('img');
        if (!img) return;
        modalImg.src = img.currentSrc || img.src;
        modalImg.alt = img.alt;
        if (modalCaption) modalCaption.textContent = img.alt;
        setVisible(modal, true);
        closeBtn.focus();
      });
    });

    closeBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeModal();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !modal.hasAttribute('hidden')) closeModal();
    });
  }

  /* ------------------------------------------------------------------------
     6. Bottom Nav Active Section Observer
     ------------------------------------------------------------------------ */
  function initNavObserver() {
    var navLinks = Array.prototype.slice.call(document.querySelectorAll('.bottom-nav a[href^="#"]'));
    if (!navLinks.length || !('IntersectionObserver' in window)) return;

    var linkById = {};
    navLinks.forEach(function (link) {
      var id = link.getAttribute('href').slice(1);
      linkById[id] = link;
    });

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting && linkById[entry.target.id]) {
          navLinks.forEach(function (a) { a.classList.remove('is-active'); });
          linkById[entry.target.id].classList.add('is-active');
        }
      });
    }, { rootMargin: '-35% 0px -50% 0px', threshold: 0.05 });

    Object.keys(linkById).forEach(function (id) {
      var section = document.getElementById(id);
      if (section) observer.observe(section);
    });
  }

  initGuestName();
  initCountdown();
  initCopyButtons();
  initRSVP();
  initLightbox();
  initNavObserver();
})();
