/**
 * Aishwarya & Rebu — Wedding Invitation Interactive Script
 * Sections:
 *  1. Scroll-Reveal Animations (IntersectionObserver)
 *  2. Live Countdown Timer (March 22, 2027 IST)
 *  3. Add to Calendar (.ics Generator)
 *  4. Photo Gallery Lightbox
 *  5. Interactive RSVP & Blessings Wall (localStorage + Formspree/Sheets hook)
 *  6. Floating Ambient Audio & WhatsApp Share Bar
 */

document.addEventListener('DOMContentLoaded', () => {
  initScrollProgress();
  initScrollReveal();
  initCountdown();
  initCalendarButtons();
  initLightbox();
  initRSVP();
  initFloatingBar();
});

/* =========================================================================
   0. TOP SCROLL PROGRESS HAIRLINE
   ========================================================================= */
function initScrollProgress() {
  const bar = document.getElementById('scroll-progress');
  if (!bar) return;

  const update = () => {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;
    bar.style.width = `${pct}%`;
  };

  window.addEventListener('scroll', update, { passive: true });
  update();
}

/* =========================================================================
   1. SCROLL-REVEAL ANIMATIONS
   ========================================================================= */
function initScrollReveal() {
  const elements = document.querySelectorAll('.reveal-on-scroll');
  if (!('IntersectionObserver' in window)) {
    elements.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
  );

  elements.forEach((el) => observer.observe(el));
}

/* =========================================================================
   2. LIVE COUNTDOWN TIMER (March 22, 2027 • 10:30 AM IST)
   ========================================================================= */
function initCountdown() {
  // Update the time below to match your exact Muhurtham start time
  const targetDate = new Date('2027-03-22T10:30:00+05:30').getTime();

  const daysEl = document.getElementById('cd-days');
  const hoursEl = document.getElementById('cd-hours');
  const minutesEl = document.getElementById('cd-minutes');
  const secondsEl = document.getElementById('cd-seconds');
  const gridEl = document.getElementById('countdown-grid');

  if (!daysEl || !hoursEl || !minutesEl || !secondsEl) return;

  const pad = (n) => String(Math.max(0, n)).padStart(2, '0');

  function update() {
    const now = Date.now();
    const diff = targetDate - now;

    if (diff <= 0) {
      daysEl.textContent = '00';
      hoursEl.textContent = '00';
      minutesEl.textContent = '00';
      secondsEl.textContent = '00';
      if (gridEl && !document.getElementById('cd-celebrating')) {
        const msg = document.createElement('p');
        msg.id = 'cd-celebrating';
        msg.className = 'col-span-4 mt-4 font-serif italic text-xl text-kasavu-green';
        msg.textContent = 'Today is the day — celebrating Aishwarya & Rebu!';
        gridEl.appendChild(msg);
      }
      return;
    }

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((diff / (1000 * 60)) % 60);
    const seconds = Math.floor((diff / 1000) % 60);

    daysEl.textContent = pad(days);
    hoursEl.textContent = pad(hours);
    minutesEl.textContent = pad(minutes);
    secondsEl.textContent = pad(seconds);
  }

  update();
  setInterval(update, 1000);
}

/* =========================================================================
   3. ADD TO CALENDAR (.ics FILE GENERATOR)
   ========================================================================= */
function initCalendarButtons() {
  const buttons = document.querySelectorAll('.add-to-calendar-btn');

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const title = btn.dataset.title || 'Aishwarya & Rebu Wedding';
      const start = btn.dataset.start || '20270322T103000';
      const end = btn.dataset.end || '20270322T113000';
      const location = btn.dataset.location || 'Kerala, India';
      const description = btn.dataset.description || 'Wedding Celebration of Aishwarya & Rebu';

      const icsContent = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Aishwarya & Rebu//Wedding Invitation//EN',
        'CALSCALE:GREGORIAN',
        'BEGIN:VEVENT',
        `DTSTAMP:${formatUtcNow()}`,
        `DTSTART;TZID=Asia/Kolkata:${start}`,
        `DTEND;TZID=Asia/Kolkata:${end}`,
        `SUMMARY:${escapeIcs(title)}`,
        `LOCATION:${escapeIcs(location)}`,
        `DESCRIPTION:${escapeIcs(description)}`,
        'END:VEVENT',
        'END:VCALENDAR',
      ].join('\r\n');

      const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    });
  });
}

function formatUtcNow() {
  return new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
}

function escapeIcs(str) {
  return str.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

/* =========================================================================
   4. PHOTO GALLERY LIGHTBOX
   ========================================================================= */
function initLightbox() {
  const items = Array.from(document.querySelectorAll('.gallery-item'));
  const lightbox = document.getElementById('lightbox');
  const contentEl = document.getElementById('lightbox-content');
  const captionEl = document.getElementById('lightbox-caption');
  const counterEl = document.getElementById('lightbox-counter');
  const closeBtn = document.getElementById('lightbox-close');
  const prevBtn = document.getElementById('lightbox-prev');
  const nextBtn = document.getElementById('lightbox-next');

  if (!lightbox || !items.length) return;

  let currentIndex = 0;

  function renderSlide(index) {
    currentIndex = (index + items.length) % items.length;
    const item = items[currentIndex];
    const img = item.querySelector('img');
    const caption = item.dataset.caption || '';

    contentEl.innerHTML = '';

    if (img && img.getAttribute('src')) {
      const fullImg = document.createElement('img');
      fullImg.src = img.src;
      fullImg.alt = img.alt || caption;
      fullImg.className = 'w-full h-full object-contain max-h-[70vh]';
      contentEl.appendChild(fullImg);
    } else {
      const num = document.createElement('span');
      num.className = 'font-serif italic text-3xl text-kasavu-green';
      num.textContent = `0${currentIndex + 1}`;

      const note = document.createElement('p');
      note.className = 'text-xs uppercase tracking-widest text-kasavu-slate mt-3';
      note.textContent = `[Photo ${currentIndex + 1} Placeholder]`;

      const hint = document.createElement('p');
      hint.className = 'text-xs text-kasavu-gold mt-2 max-w-xs';
      hint.textContent = 'Add your photo inside index.html to display it here.';

      contentEl.append(num, note, hint);
    }

    captionEl.textContent = caption;
    counterEl.textContent = `${currentIndex + 1} / ${items.length}`;
  }

  function openLightbox(index) {
    renderSlide(index);
    lightbox.classList.remove('hidden');
    lightbox.classList.add('flex');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    lightbox.classList.add('hidden');
    lightbox.classList.remove('flex');
    document.body.style.overflow = '';
  }

  items.forEach((item, idx) => {
    item.addEventListener('click', () => openLightbox(idx));
  });

  closeBtn?.addEventListener('click', closeLightbox);
  prevBtn?.addEventListener('click', () => renderSlide(currentIndex - 1));
  nextBtn?.addEventListener('click', () => renderSlide(currentIndex + 1));

  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  document.addEventListener('keydown', (e) => {
    if (lightbox.classList.contains('hidden')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') renderSlide(currentIndex - 1);
    if (e.key === 'ArrowRight') renderSlide(currentIndex + 1);
  });
}

/* =========================================================================
   5. INTERACTIVE RSVP & BLESSINGS WALL
   ========================================================================= */
function initRSVP() {
  const STORAGE_KEY = 'aishwarya_rebu_rsvps_v1';
  const form = document.getElementById('rsvp-form');
  const confirmationEl = document.getElementById('rsvp-confirmation');
  const wallEl = document.getElementById('blessings-wall');
  const countEl = document.getElementById('blessings-count');

  if (!form || !wallEl) return;

  const defaultBlessings = [
    {
      name: 'Lakshmi & Krishnan Kutty',
      attending: 'Joyfully Accepts',
      guests: '2',
      blessing: 'Wishing Aishwarya & Rebu a lifetime of warmth, laughter, and togetherness. See you at the Muhurtham!',
      createdAt: 'Sample Blessing',
    },
    {
      name: 'Dr. Thomas & Priya',
      attending: 'Joyfully Accepts',
      guests: '3',
      blessing: 'May your new chapter be blessed with endless joy and grace. Warmest congratulations to both families!',
      createdAt: 'Sample Blessing',
    },
  ];

  function loadEntries() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultBlessings;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length ? parsed : defaultBlessings;
    } catch {
      return defaultBlessings;
    }
  }

  function saveEntries(entries) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    } catch {
      // Ignore storage quota errors in private browsing
    }
  }

  function renderWall() {
    const entries = loadEntries();
    wallEl.innerHTML = '';

    if (countEl) {
      countEl.textContent = `${entries.length} ${entries.length === 1 ? 'Note' : 'Notes'}`;
    }

    entries.forEach((entry) => {
      const card = document.createElement('article');
      card.className = 'heritage-card rounded-2xl p-5 sm:p-6';

      const header = document.createElement('div');
      header.className = 'flex items-center justify-between gap-2';

      const nameEl = document.createElement('h4');
      nameEl.className = 'font-serif text-lg font-semibold text-kasavu-ink';
      nameEl.textContent = entry.name;

      const badge = document.createElement('span');
      const isAttending = entry.attending === 'Joyfully Accepts';
      badge.className = isAttending
        ? 'text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-kasavu-green/10 text-kasavu-green font-medium'
        : 'text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-kasavu-gold/15 text-kasavu-slate font-medium';
      badge.textContent = isAttending ? 'Attending' : 'With Love';

      header.append(nameEl, badge);
      card.appendChild(header);

      if (entry.blessing) {
        const noteEl = document.createElement('p');
        noteEl.className = 'text-sm text-kasavu-slate mt-2 leading-relaxed italic';
        noteEl.textContent = `“${entry.blessing}”`;
        card.appendChild(noteEl);
      }

      wallEl.appendChild(card);
    });
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const formData = new FormData(form);
    const name = String(formData.get('name') || '').trim();
    const phone = String(formData.get('phone') || '').trim();
    const guests = String(formData.get('guests') || '1');
    const attending = String(formData.get('attending') || 'Joyfully Accepts');
    const blessing = String(formData.get('blessing') || '').trim();

    if (!name || !phone) return;

    const newEntry = {
      name,
      phone,
      guests,
      attending,
      blessing: blessing || 'Sending our warmest blessings for your wedding day!',
      createdAt: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
    };

    const existing = loadEntries();
    saveEntries([newEntry, ...existing]);
    renderWall();

    /*
     * OPTIONAL BACKEND HOOK (Formspree / Google Sheets):
     * fetch('https://formspree.io/f/YOUR_FORM_ID', {
     *   method: 'POST',
     *   headers: { 'Content-Type': 'application/json' },
     *   body: JSON.stringify(newEntry),
     * });
     */

    if (confirmationEl) {
      confirmationEl.textContent =
        attending === 'Joyfully Accepts'
          ? `Thank you, ${name}! We have recorded your RSVP for ${guests} ${guests === '1' ? 'guest' : 'guests'} and look forward to celebrating with you on March 22, 2027.`
          : `Thank you, ${name}, for letting us know and for your kind blessings. You will be warmly missed on March 22, 2027.`;
      confirmationEl.classList.remove('hidden');
    }

    form.reset();
  });

  renderWall();
}

/* =========================================================================
   6. FLOATING BACKGROUND MUSIC & WHATSAPP SHARE BAR
   ========================================================================= */
function initFloatingBar() {
  const audioEl = document.getElementById('bg-audio');
  const toggleBtn = document.getElementById('audio-toggle');
  const iconEl = document.getElementById('audio-icon');
  const labelEl = document.getElementById('audio-label');
  const whatsappLink = document.getElementById('whatsapp-share');
  const curtain = document.getElementById('welcome-curtain');
  const openBtn = document.getElementById('open-invitation-btn');

  // Pre-fill WhatsApp share link with invitation message + live URL
  if (whatsappLink) {
    const shareText =
      `You are warmly invited to the wedding of Aishwarya & Rebu on March 22, 2027 in Kerala, India! View schedule, venue & RSVP here: ${window.location.href}`;
    whatsappLink.href = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
  }

  if (!audioEl || !toggleBtn || !iconEl || !labelEl) return;

  let userManuallyMuted = false;

  function updateToggleUI(playing) {
    toggleBtn.setAttribute('aria-pressed', String(playing));
    labelEl.textContent = playing ? 'Music On' : 'Play Music';
    toggleBtn.classList.toggle('bg-kasavu-gold/15', playing);
    toggleBtn.classList.toggle('border-kasavu-gold/60', playing);
    iconEl.classList.toggle('bg-kasavu-green', playing);
    iconEl.classList.toggle('text-kasavu-ivory', playing);
    iconEl.classList.toggle('bg-kasavu-ivory', !playing);
    iconEl.classList.toggle('text-kasavu-gold', !playing);

    iconEl.innerHTML = playing
      ? `<span class="flex items-end gap-0.5 h-3.5" aria-hidden="true">
           <span class="eq-bar w-0.5 h-full bg-current rounded-full"></span>
           <span class="eq-bar eq-bar-2 w-0.5 h-full bg-current rounded-full"></span>
           <span class="eq-bar eq-bar-3 w-0.5 h-full bg-current rounded-full"></span>
         </span>`
      : `<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
           <path d="M9 18V5l12-2v13" />
           <circle cx="6" cy="18" r="3" />
           <circle cx="18" cy="16" r="3" />
         </svg>`;
  }

  function tryStartAudio() {
    if (userManuallyMuted || !audioEl.paused) return;
    audioEl.volume = 0.65;
    audioEl
      .play()
      .then(() => {
        updateToggleUI(true);
        removeUnlockListeners();
      })
      .catch(() => {
        // Browser blocked unmuted autoplay; will unlock on first user gesture
        updateToggleUI(false);
      });
  }

  function onFirstGesture(e) {
    if (toggleBtn.contains(e.target)) return;
    tryStartAudio();
  }

  function removeUnlockListeners() {
    document.removeEventListener('pointerdown', onFirstGesture);
    document.removeEventListener('touchstart', onFirstGesture);
    document.removeEventListener('click', onFirstGesture);
    document.removeEventListener('keydown', onFirstGesture);
  }

  // Attempt immediate playback on load, and unlock via Welcome Curtain or first interaction
  tryStartAudio();
  document.addEventListener('pointerdown', onFirstGesture, { passive: true });
  document.addEventListener('touchstart', onFirstGesture, { passive: true });
  document.addEventListener('click', onFirstGesture);
  document.addEventListener('keydown', onFirstGesture);

  function dismissCurtainAndPlay() {
    userManuallyMuted = false;
    tryStartAudio();
    if (curtain) {
      curtain.classList.add('opacity-0', 'pointer-events-none');
      setTimeout(() => {
        curtain.classList.add('hidden');
      }, 700);
    }
  }

  curtain?.addEventListener('click', dismissCurtainAndPlay);
  openBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    dismissCurtainAndPlay();
  });

  toggleBtn.addEventListener('click', () => {
    if (audioEl.paused) {
      userManuallyMuted = false;
      audioEl.volume = 0.65;
      audioEl
        .play()
        .then(() => {
          updateToggleUI(true);
          removeUnlockListeners();
        })
        .catch(() => updateToggleUI(false));
    } else {
      userManuallyMuted = true;
      audioEl.pause();
      updateToggleUI(false);
    }
  });
}
