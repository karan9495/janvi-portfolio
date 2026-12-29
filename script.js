(() => {
  'use strict';

  /* =========================================
     1. STICKY HEADER & ACTIVE SECTION NAV
  ========================================= */
  const header = document.getElementById('site-header');
  const navToggle = document.getElementById('nav-toggle');
  const navMenu = document.getElementById('nav-menu');
  const navBackdrop = document.getElementById('nav-backdrop');
  const navLinks = Array.from(document.querySelectorAll('.nav-link'));
  const sections = navLinks
    .map(link => {
      const id = link.getAttribute('href');
      return id && id.startsWith('#') ? document.querySelector(id) : null;
    })
    .filter(Boolean);

  function updateHeaderState() {
    if (!header) return;
    header.classList.toggle('scrolled', window.scrollY > 36);
  }

  function setMenuOpen(open) {
    if (!navToggle || !navMenu || !navBackdrop) return;
    navToggle.classList.toggle('is-open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    navMenu.classList.toggle('is-open', open);
    navBackdrop.classList.toggle('is-open', open);
    document.body.classList.toggle('no-scroll', open);
  }

  if (navToggle) {
    navToggle.addEventListener('click', () => {
      const isOpen = navToggle.getAttribute('aria-expanded') === 'true';
      setMenuOpen(!isOpen);
    });
  }

  if (navBackdrop) {
    navBackdrop.addEventListener('click', () => setMenuOpen(false));
  }

  navLinks.forEach(link => {
    link.addEventListener('click', () => setMenuOpen(false));
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 960) setMenuOpen(false);
  });

  // Deterministic active link highlighting based on scroll position
  function setActiveLink(id) {
    navLinks.forEach(link => {
      const isMatch = link.getAttribute('href') === `#${id}`;
      link.classList.toggle('active', isMatch);
      if (isMatch) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  let spyTicking = false;
  function updateActiveSection() {
    if (sections.length === 0) return;

    const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40;
    if (atBottom) {
      setActiveLink(sections[sections.length - 1].id);
      return;
    }

    const navOffset = header ? header.offsetHeight + 120 : 190;
    const scrollPos = window.scrollY + navOffset;
    let activeId = sections[0].id;

    for (const sec of sections) {
      if (sec.offsetTop <= scrollPos) {
        activeId = sec.id;
      }
    }

    setActiveLink(activeId);
  }

  function onScroll() {
    updateHeaderState();
    if (!spyTicking) {
      spyTicking = true;
      requestAnimationFrame(() => {
        updateActiveSection();
        spyTicking = false;
      });
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', updateActiveSection);
  updateHeaderState();
  updateActiveSection();

  /* =========================================
     2. SCROLL REVEAL (IntersectionObserver)
  ========================================= */
  const fadeElements = document.querySelectorAll('.fade-in');

  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('show');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    fadeElements.forEach(el => revealObserver.observe(el));
  } else {
    fadeElements.forEach(el => el.classList.add('show'));
  }

  /* =========================================
     3. YOUTUBE THUMBNAIL FALLBACK
  ========================================= */
  document.querySelectorAll('img[data-fallback]').forEach(img => {
    img.addEventListener('error', () => {
      const fallback = img.getAttribute('data-fallback');
      if (fallback && img.src !== fallback) {
        img.src = fallback;
      }
    }, { once: true });
  });

  /* =========================================
     4. GALLERY CAROUSEL CONTROLS & PROGRESS
  ========================================= */
  const track = document.getElementById('gallery-track');
  const galleryItems = Array.from(document.querySelectorAll('.gallery-item'));
  const prevBtn = document.getElementById('gallery-prev');
  const nextBtn = document.getElementById('gallery-next');
  const counterEl = document.getElementById('gallery-counter');
  const progressBar = document.getElementById('gallery-progress');
  const progressTrack = document.getElementById('gallery-progress-track');
  let galleryScrollTimer = null;

  function formatNum(n) {
    return String(n).padStart(2, '0');
  }

  function getScrollStep() {
    const first = galleryItems[0];
    if (!first) return 300;
    const style = window.getComputedStyle(track);
    const gap = parseFloat(style.columnGap || style.gap) || 20;
    return first.getBoundingClientRect().width + gap;
  }

  function updateGalleryUI(forcedRatio = null) {
    if (!track || galleryItems.length === 0) return;
    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    const rawRatio = maxScroll > 0 ? Math.min(1, Math.max(0, track.scrollLeft / maxScroll)) : 0;
    const ratio = forcedRatio !== null ? Math.min(1, Math.max(0, forcedRatio)) : rawRatio;

    if (prevBtn) prevBtn.disabled = ratio <= 0.01;
    if (nextBtn) nextBtn.disabled = ratio >= 0.99;

    const currentIdx = Math.min(
      galleryItems.length,
      Math.max(1, Math.round(ratio * (galleryItems.length - 1)) + 1)
    );
    if (counterEl) {
      counterEl.textContent = `${formatNum(currentIdx)} / ${formatNum(galleryItems.length)}`;
    }
    if (progressTrack) {
      progressTrack.setAttribute('aria-valuenow', String(currentIdx));
    }

    if (progressBar) {
      const thumbPct = Math.max(12, Math.min(100, (track.clientWidth / track.scrollWidth) * 100));
      const travelPct = 100 - thumbPct;
      progressBar.style.width = `${thumbPct}%`;
      progressBar.style.transform = `translateX(${ratio * travelPct * (100 / thumbPct)}%)`;
    }
  }

  function scrollGalleryBy(delta) {
    if (!track) return;
    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    const targetLeft = Math.min(maxScroll, Math.max(0, track.scrollLeft + delta));
    const targetRatio = maxScroll > 0 ? targetLeft / maxScroll : 0;
    updateGalleryUI(targetRatio);
    track.scrollTo({ left: targetLeft, behavior: 'smooth' });
    window.clearTimeout(galleryScrollTimer);
    galleryScrollTimer = window.setTimeout(() => updateGalleryUI(), 420);
  }

  if (prevBtn && track) {
    prevBtn.addEventListener('click', () => {
      scrollGalleryBy(-getScrollStep());
    });
  }

  if (nextBtn && track) {
    nextBtn.addEventListener('click', () => {
      scrollGalleryBy(getScrollStep());
    });
  }

  if (track) {
    track.addEventListener('scroll', () => updateGalleryUI(), { passive: true });
    if ('onscrollend' in window) {
      track.addEventListener('scrollend', () => updateGalleryUI(), { passive: true });
    }
    track.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') {
        scrollGalleryBy(getScrollStep());
      } else if (e.key === 'ArrowLeft') {
        scrollGalleryBy(-getScrollStep());
      }
    });
    window.addEventListener('resize', () => updateGalleryUI());
    updateGalleryUI();
  }

  /* =========================================
     5. LIGHTBOX (Keyboard + Swipe Support)
  ========================================= */
  const popup = document.getElementById('popup');
  const popupImg = document.getElementById('popup-img');
  const popupCaption = document.getElementById('popup-caption');
  const popupCounter = document.getElementById('popup-counter');
  const popupClose = document.getElementById('popup-close');
  const popupPrev = document.getElementById('popup-prev');
  const popupNext = document.getElementById('popup-next');
  const popupStage = document.getElementById('popup-stage');

  let activeIndex = 0;
  let lastFocusedEl = null;
  let touchStartX = 0;
  let touchStartY = 0;

  function renderLightbox(index) {
    const total = galleryItems.length;
    if (!total || !popupImg) return;
    activeIndex = (index + total) % total;
    const img = galleryItems[activeIndex].querySelector('img');
    if (!img) return;

    popupImg.style.opacity = '0.35';
    popupImg.src = img.currentSrc || img.src;
    popupImg.alt = img.alt;
    if (popupCaption) popupCaption.textContent = img.alt;
    if (popupCounter) popupCounter.textContent = `${activeIndex + 1} / ${total}`;

    requestAnimationFrame(() => {
      popupImg.style.opacity = '1';
    });
  }

  function openLightbox(index) {
    if (!popup) return;
    lastFocusedEl = document.activeElement;
    renderLightbox(index);
    popup.classList.add('is-open');
    popup.setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
    if (popupClose) popupClose.focus({ preventScroll: true });
  }

  function closeLightbox() {
    if (!popup) return;
    popup.classList.remove('is-open');
    popup.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('no-scroll');
    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      lastFocusedEl.focus({ preventScroll: true });
    }
  }

  galleryItems.forEach((item, idx) => {
    item.setAttribute('tabindex', '0');
    item.setAttribute('role', 'button');
    const img = item.querySelector('img');
    if (img) {
      item.setAttribute('aria-label', `Open full photo: ${img.alt}`);
    }

    item.addEventListener('click', () => openLightbox(idx));
    item.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openLightbox(idx);
      }
    });
  });

  if (popupClose) popupClose.addEventListener('click', closeLightbox);
  if (popupPrev) popupPrev.addEventListener('click', () => renderLightbox(activeIndex - 1));
  if (popupNext) popupNext.addEventListener('click', () => renderLightbox(activeIndex + 1));

  if (popup) {
    popup.addEventListener('click', (e) => {
      if (e.target === popup || e.target === popupStage) {
        closeLightbox();
      }
    });
  }

  // Global keyboard shortcuts (Escape for menu & lightbox, arrows for lightbox)
  document.addEventListener('keydown', (e) => {
    const lightboxOpen = popup && popup.classList.contains('is-open');
    const menuOpen = navMenu && navMenu.classList.contains('is-open');

    if (e.key === 'Escape') {
      if (lightboxOpen) closeLightbox();
      else if (menuOpen) setMenuOpen(false);
    } else if (lightboxOpen && e.key === 'ArrowRight') {
      renderLightbox(activeIndex + 1);
    } else if (lightboxOpen && e.key === 'ArrowLeft') {
      renderLightbox(activeIndex - 1);
    }
  });

  // Mobile swipe navigation inside lightbox
  if (popupStage) {
    popupStage.addEventListener('touchstart', (e) => {
      if (e.changedTouches.length !== 1) return;
      touchStartX = e.changedTouches[0].clientX;
      touchStartY = e.changedTouches[0].clientY;
    }, { passive: true });

    popupStage.addEventListener('touchend', (e) => {
      if (e.changedTouches.length !== 1) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        if (dx < 0) renderLightbox(activeIndex + 1);
        else renderLightbox(activeIndex - 1);
      }
    }, { passive: true });
  }

  /* =========================================
     6. COPY EMAIL BUTTON
  ========================================= */
  const copyBtn = document.getElementById('copy-email-btn');
  const copyLabel = document.getElementById('copy-email-label');

  if (copyBtn && copyLabel) {
    copyBtn.addEventListener('click', async () => {
      const email = copyBtn.getAttribute('data-email');
      if (!email) return;

      try {
        await navigator.clipboard.writeText(email);
      } catch {
        const temp = document.createElement('textarea');
        temp.value = email;
        temp.setAttribute('readonly', '');
        temp.style.position = 'absolute';
        temp.style.left = '-9999px';
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        document.body.removeChild(temp);
      }

      copyBtn.classList.add('copied');
      copyLabel.textContent = 'Copied';
      window.setTimeout(() => {
        copyBtn.classList.remove('copied');
        copyLabel.textContent = 'Copy';
      }, 2000);
    });
  }
})();
