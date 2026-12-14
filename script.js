const root = document.documentElement;
const modeButton = document.querySelector('[data-mode-toggle]');
const modeLabel = document.querySelector('[data-mode-label]');
const themeColor = document.querySelector('meta[name="theme-color"]');
const siteFooter = document.querySelector('.site-footer');
const year = document.querySelector('[data-year]');
const heroTitle = document.querySelector('#hero-title');
const heroNames = heroTitle ? [...heroTitle.querySelectorAll('.hero-name')] : [];
const compactHero = window.matchMedia('(max-width: 800px), (max-height: 480px)');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let footerInView = false;

const createHeroLetterMotion = () => {
  if (!heroTitle || heroNames.length === 0 || reduceMotion.matches) return;

  const letters = [];

  heroNames.forEach((name) => {
    name.querySelectorAll(':scope > span:not(.hero-surname-head), .hero-surname-head > span').forEach((part) => {
      const text = part.textContent;
      part.textContent = '';

      [...text].forEach((character) => {
        const letter = document.createElement('span');
        letter.className = 'hero-letter';
        letter.textContent = character;
        part.append(letter);
        letters.push({
          element: letter,
          x: 0,
          y: 0,
          velocityX: 0,
          velocityY: 0
        });
      });
    });
  });

  heroTitle.classList.add('hero-title-interactive');

  const pointer = {
    active: false,
    x: 0,
    y: 0
  };
  let motionFrame = 0;

  const requestMotionFrame = () => {
    if (motionFrame) return;
    motionFrame = requestAnimationFrame(updateLetters);
  };

  const updateLetters = () => {
    motionFrame = 0;
    let moving = false;
    const repulsionRadius = Math.min(Math.max(window.innerWidth * 0.12, 96), 168);

    const bounds = letters.map(({ element }) => element.getBoundingClientRect());
    letters.forEach((letter, index) => {
      const rect = bounds[index];
      const centerX = rect.left + (rect.width / 2) - letter.x;
      const centerY = rect.top + (rect.height / 2) - letter.y;
      const distanceX = centerX - pointer.x;
      const distanceY = centerY - pointer.y;
      const distance = Math.hypot(distanceX, distanceY) || 1;
      const proximity = pointer.active
        ? Math.max(0, 1 - (distance / repulsionRadius))
        : 0;
      const displacement = proximity * proximity * 22;
      const targetX = (distanceX / distance) * displacement;
      const targetY = (distanceY / distance) * displacement;

      letter.velocityX = (letter.velocityX + ((targetX - letter.x) * 0.14)) * 0.76;
      letter.velocityY = (letter.velocityY + ((targetY - letter.y) * 0.14)) * 0.76;
      letter.x += letter.velocityX;
      letter.y += letter.velocityY;

      if (
        Math.abs(letter.x - targetX) > 0.02
        || Math.abs(letter.y - targetY) > 0.02
        || Math.abs(letter.velocityX) > 0.02
        || Math.abs(letter.velocityY) > 0.02
      ) {
        moving = true;
      }

      letter.element.style.setProperty('--letter-x', `${letter.x.toFixed(2)}px`);
      letter.element.style.setProperty('--letter-y', `${letter.y.toFixed(2)}px`);
    });

    if (moving) requestMotionFrame();
  };

  heroTitle.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch' || compactHero.matches || root.dataset.mode === 'calm') return;
    pointer.active = true;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    requestMotionFrame();
  }, { passive: true });

  heroTitle.addEventListener('pointerleave', () => {
    pointer.active = false;
    requestMotionFrame();
  }, { passive: true });

  heroTitle.addEventListener('pointerdown', (event) => {
    if (compactHero.matches || root.dataset.mode === 'calm') return;
    const titleRect = heroTitle.getBoundingClientRect();
    const reach = Math.hypot(titleRect.width, titleRect.height) || 1;

    letters.forEach((letter, index) => {
      const rect = letter.element.getBoundingClientRect();
      const centerX = rect.left + (rect.width / 2) - letter.x;
      const centerY = rect.top + (rect.height / 2) - letter.y;
      let distanceX = centerX - event.clientX;
      let distanceY = centerY - event.clientY;
      let distance = Math.hypot(distanceX, distanceY);

      if (distance < 1) {
        const angle = (index / letters.length) * Math.PI * 2;
        distanceX = Math.cos(angle);
        distanceY = Math.sin(angle);
        distance = 1;
      }

      const impulse = Math.max(3.5, 18 * (1 - Math.min(distance / reach, 0.82)));
      letter.velocityX += (distanceX / distance) * impulse;
      letter.velocityY += (distanceY / distance) * impulse;
    });

    requestMotionFrame();
  }, { passive: true });
};

createHeroLetterMotion();

document.querySelectorAll('a[target="_blank"]').forEach((link) => {
  const notice = 'abre nunha nova lapela';
  const accessibleLabel = link.getAttribute('aria-label');

  if (accessibleLabel) {
    link.setAttribute('aria-label', `${accessibleLabel}, ${notice}`);
    return;
  }

  const screenReaderNotice = document.createElement('span');
  screenReaderNotice.className = 'sr-only';
  screenReaderNotice.textContent = `, ${notice}`;
  link.append(screenReaderNotice);
});

const fitHeroNames = () => {
  if (!heroTitle || heroNames.length === 0) return;

  const titleWidth = heroTitle.clientWidth;
  const stacked = getComputedStyle(heroNames[0].firstElementChild).display === 'block';
  const minimum = stacked ? 64 : 72;
  const measureText = (part) => {
    const range = document.createRange();
    range.selectNodeContents(part);
    return range.getBoundingClientRect().width;
  };
  const fillRatios = stacked ? [0.98, 0.995, 0.94] : [0.74, 0.96, 0.78];
  const heightLimit = window.innerHeight * (stacked ? 0.17 : 0.255);
  const widthFits = [];

  heroNames.forEach((name, index) => {
    const style = getComputedStyle(name);
    const currentSize = Number.parseFloat(style.fontSize);
    const paddingLeft = Number.parseFloat(style.paddingLeft) || 0;
    const availableWidth = Math.max(titleWidth - paddingLeft - 2, 1);
    const surnameHead = name.querySelector('.hero-surname-head');
    let parts = [...name.children];
    if (surnameHead) {
      const syllables = [...surnameHead.children];
      const combinedWidth = syllables.reduce((width, part) => width + measureText(part), 0);
      const extraBreak = stacked && combinedWidth * minimum > availableWidth * currentSize;
      name.classList.toggle('hero-name-extra-break', extraBreak);
      if (extraBreak) parts = [...syllables, name.lastElementChild];
    }

    const textWidths = parts.map(measureText);
    const textWidth = stacked
      ? Math.max(...textWidths)
      : textWidths.reduce((total, width) => total + width, 0);

    if (!currentSize || !textWidth) return;

    widthFits.push(currentSize * ((availableWidth * fillRatios[index]) / textWidth));
  });

  if (widthFits.length !== heroNames.length) return;

  const maximum = stacked ? 156 : 272;
  const sharedSize = Math.min(...widthFits, heightLimit, maximum);

  heroNames.forEach((name) => {
    name.style.fontSize = `${sharedSize.toFixed(2)}px`;
  });
};

let heroFitQueued = false;
const queueHeroFit = () => {
  if (heroFitQueued) return;
  heroFitQueued = true;

  requestAnimationFrame(() => {
    fitHeroNames();
    heroFitQueued = false;
  });
};

queueHeroFit();
window.addEventListener('resize', queueHeroFit, { passive: true });

if (heroTitle && 'ResizeObserver' in window) {
  let previousWidth = heroTitle.clientWidth;
  new ResizeObserver(() => {
    const width = heroTitle.clientWidth;
    if (width === previousWidth) return;
    previousWidth = width;
    queueHeroFit();
  }).observe(heroTitle);
}

if (document.fonts?.ready) {
  document.fonts.ready.then(queueHeroFit);
}

const updateThemeColor = () => {
  if (!themeColor) return;

  const pageColor = root.dataset.mode === 'calm' ? '#f7f7f3' : '#c7ff00';
  themeColor.setAttribute('content', footerInView ? '#000000' : pageColor);
};

const updateMode = () => {
  if (!modeButton || !modeLabel) return;
  const calm = root.dataset.mode === 'calm';
  modeButton.setAttribute('aria-pressed', String(calm));
  modeButton.setAttribute('aria-label', calm ? 'Activar o modo flúor' : 'Activar o modo calma');
  modeLabel.textContent = calm ? 'CALMA → FLÚOR' : 'FLÚOR → CALMA';
  updateThemeColor();
};

updateMode();

if (siteFooter && 'IntersectionObserver' in window) {
  const footerThemeObserver = new IntersectionObserver((entries) => {
    footerInView = entries.some((entry) => entry.isIntersecting);
    updateThemeColor();
  }, {
    threshold: 0.01
  });

  footerThemeObserver.observe(siteFooter);
}

if (year) {
  year.textContent = new Date().getFullYear();
}

const emailAction = document.querySelector('[data-email-action]');
const contactWorker = 'https://contacto-aleatorio.miguel-guisantes.workers.dev';
const instapaperLink = document.querySelector('[data-instapaper-link]');
const instapaperTitle = document.querySelector('[data-instapaper-title]');
const privacyToggle = document.querySelector('[data-privacy-toggle]');
const privacyPanel = document.querySelector('#privacidade');
const privacySymbol = document.querySelector('[data-privacy-symbol]');

const setPrivacyPanel = (open) => {
  if (!privacyToggle || !privacyPanel) return;

  privacyPanel.hidden = !open;
  privacyToggle.setAttribute('aria-expanded', String(open));
  if (privacySymbol) privacySymbol.textContent = open ? '−' : '+';

};

privacyToggle?.addEventListener('click', () => {
  setPrivacyPanel(privacyToggle.getAttribute('aria-expanded') !== 'true');
});

const openPrivacyFromHash = () => {
  if (window.location.hash !== '#privacidade' || !privacyPanel) return;

  setPrivacyPanel(true);
  requestAnimationFrame(() => privacyPanel.scrollIntoView({ block: 'start' }));
};

window.addEventListener('hashchange', openPrivacyFromHash);
openPrivacyFromHash();

if (instapaperLink && instapaperTitle) {
  fetch(`${contactWorker}/instapaper-latest`, {
    headers: { Accept: 'application/json' },
    cache: 'no-store'
  })
    .then((response) => {
      if (!response.ok) throw new Error('Non se puido consultar Instapaper');
      return response.json();
    })
    .then(({ title }) => {
      if (typeof title !== 'string' || title.trim() === '') return;

      const cleanTitle = title.trim();
      instapaperTitle.textContent = cleanTitle;
      instapaperLink.setAttribute(
        'aria-label',
        `Abrir o perfil público de Instapaper de Miguel. Último artigo que lle gustou: ${cleanTitle}, abre nunha nova lapela`
      );
    })
    .catch(() => {
      // Mantense o último título comprobado incluído no HTML.
    });
}

const citationCounters = [...document.querySelectorAll('[data-citation-doi]')];

const citationLabel = (count) => `${count} ${count === 1 ? 'CITA' : 'CITAS'}`;

citationCounters.forEach(async (counter) => {
  const doi = counter.dataset.citationDoi;
  const countNode = counter.querySelector('[data-citation-count]');
  if (!doi || !countNode) return;

  try {
    const response = await fetch(`https://api.openalex.org/works/https://doi.org/${doi}`, {
      headers: { Accept: 'application/json' }
    });

    if (!response.ok) return;

    const work = await response.json();
    if (!Number.isInteger(work.cited_by_count) || work.cited_by_count < 0) return;

    countNode.textContent = citationLabel(work.cited_by_count);
  } catch (error) {
    // Mantense a última cifra comprobada incluída no HTML.
  }
});

const altmetricOutputs = new Map(
  Array.from(document.querySelectorAll('[data-altmetric-output]'), (output) => [
    output.dataset.altmetricOutput,
    output
  ])
);

document.querySelectorAll('[data-altmetric-source]').forEach((altmetricSource) => {
  const altmetricOutput = altmetricOutputs.get(altmetricSource.dataset.altmetricSource);
  if (!altmetricOutput) return;

  const scoreNode = altmetricOutput.querySelector('[data-altmetric-score]');

  const updateAltmetricScore = () => {
    const badgeImage = altmetricSource.querySelector('img');
    if (!badgeImage || !scoreNode) return;

    const scoreMatch = badgeImage.alt.match(/score of (\d+)/i)
      || badgeImage.src.match(/[?&]score=(\d+)/i);
    if (!scoreMatch) return;

    const score = Number.parseInt(scoreMatch[1], 10);
    if (!Number.isInteger(score) || score < 0) return;

    const badgeLink = altmetricSource.querySelector('a[href]');
    if (badgeLink) altmetricOutput.href = badgeLink.href;
    scoreNode.textContent = String(score);
    altmetricOutput.hidden = false;
    altmetricOutput.setAttribute(
      'aria-label',
      `Abrir en Altmetric os datos de atención en liña deste artigo. Puntuación Altmetric: ${score}`
    );
  };

  new MutationObserver(updateAltmetricScore).observe(altmetricSource, {
    childList: true,
    subtree: true
  });
  updateAltmetricScore();
});

if (emailAction) {
  const addressLabel = emailAction.querySelector('.email-address-visual');
  const contactError = document.querySelector('[data-contact-error]');
  const contactStatus = document.querySelector('[data-contact-status]');
  const contactCard = emailAction.parentElement;
  let address = '';
  let pending = null;

  const setContactLabel = (label, accessibleLabel = label) => {
    if (addressLabel) addressLabel.textContent = label;
    emailAction.setAttribute('aria-label', accessibleLabel);
  };

  const loadContactAddress = () => {
    if (pending) return pending;

    emailAction.setAttribute('aria-busy', 'true');
    if (contactError) contactError.hidden = true;
    if (contactStatus) contactStatus.textContent = 'Preparando o enderezo…';
    setContactLabel('PREPARANDO O ENDEREZO…');
    pending = Promise.resolve().then(async () => {
      try {
        const response = await fetch(`${contactWorker}/?format=name`, {
          method: 'POST',
          headers: { Accept: 'application/json' },
          cache: 'no-store',
          signal: AbortSignal.timeout(8000)
        });
        if (!response.ok) throw new Error('Non se puido obter unha máscara');

        const data = await response.json();
        if (typeof data.address !== 'string' || !/^[a-z]{3,24}[0-9]{3}@mig\.mozmail\.com$/.test(data.address)) {
          throw new Error('Formato de máscara incorrecto');
        }

        address = data.address;
        setContactLabel(address, `Abrir o correo para escribir a ${address}`);
        if (contactStatus) contactStatus.textContent = 'O enderezo de correo está listo.';
      } catch {
        if (contactError) contactError.hidden = false;
        if (contactStatus) contactStatus.textContent = 'Non cargou o enderezo. Podes tentar de novo.';
        setContactLabel('TENTAR DE NOVO', 'Non cargou o enderezo. Tentar de novo');
      } finally {
        emailAction.removeAttribute('aria-busy');
        pending = null;
      }
    });
    return pending;
  };

  emailAction.addEventListener('click', () => {
    if (address) window.location.href = `mailto:${address}`;
    else void loadContactAddress();
  });

  if (contactCard && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      if (!address) void loadContactAddress();
    });
    observer.observe(contactCard);
  }
}

modeButton?.addEventListener('click', () => {
  root.dataset.mode = root.dataset.mode === 'calm' ? 'fluor' : 'calm';

  try {
    localStorage.setItem('site-mode', root.dataset.mode);
  } catch (error) {
    // O cambio segue activo durante esta visita.
  }

  updateMode();
  queueHeroFit();
});

const revealElements = document.querySelectorAll('.reveal');

if ('IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.08,
    rootMargin: '0px 0px -30px'
  });

  revealElements.forEach((element) => revealObserver.observe(element));
} else {
  revealElements.forEach((element) => element.classList.add('is-visible'));
}

const navLinks = [...document.querySelectorAll('.site-nav a[href^="#"]')];
const sections = navLinks
  .map((link) => document.querySelector(link.getAttribute('href')))
  .filter(Boolean);
const siteHeader = document.querySelector('.site-header');

const menuToggle = siteHeader.querySelector('.menu-toggle');

const compactHeader = compactHero;
const placeModeToggle = () => {
  if (compactHeader.matches) menuToggle.before(modeButton);
  else siteHeader.append(modeButton);
};

placeModeToggle();
compactHeader.addEventListener('change', placeModeToggle);

const setMenuExpanded = (expanded) => {
  menuToggle.setAttribute('aria-expanded', String(expanded));
  menuToggle.querySelector('span').textContent = expanded ? '−' : '+';
};

menuToggle.addEventListener('click', () => {
  setMenuExpanded(menuToggle.getAttribute('aria-expanded') === 'false');
});

siteHeader.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !menuToggle.offsetWidth ||
    menuToggle.getAttribute('aria-expanded') !== 'true') return;
  setMenuExpanded(false);
  menuToggle.focus();
});

navLinks.forEach((link) => {
  link.addEventListener('click', () => {
    if (!menuToggle.offsetWidth) return;
    setMenuExpanded(false);

    const destination = document.getElementById(link.hash.slice(1));
    requestAnimationFrame(() => {
      destination.focus({ preventScroll: true });
      destination.scrollIntoView({ block: 'start', behavior: 'instant' });
    });
  });
});

const updateActiveNav = () => {
  const headerHeight = getComputedStyle(siteHeader).position === 'sticky' ? siteHeader.offsetHeight : 0;
  const marker = headerHeight + Math.min(window.innerHeight * 0.22, 170);
  let activeSection = null;

  sections.forEach((section) => {
    if (section.getBoundingClientRect().top <= marker) {
      activeSection = section;
    }
  });

  const atPageEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
  if (atPageEnd) activeSection = sections.at(-1) ?? activeSection;

  navLinks.forEach((link) => {
    const current = activeSection && link.getAttribute('href') === `#${activeSection.id}`;
    if (current) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });
};

let navUpdateQueued = false;
const queueActiveNavUpdate = () => {
  if (navUpdateQueued) return;
  navUpdateQueued = true;

  requestAnimationFrame(() => {
    updateActiveNav();
    navUpdateQueued = false;
  });
};

window.addEventListener('scroll', queueActiveNavUpdate, { passive: true });
window.addEventListener('resize', queueActiveNavUpdate);
window.addEventListener('hashchange', queueActiveNavUpdate);
queueActiveNavUpdate();
