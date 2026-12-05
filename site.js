const header = document.querySelector('.site-header');
const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('.main-nav');
const mobileLayout = matchMedia('(max-width: 65rem)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function setMenu(open) {
  menuButton.setAttribute('aria-expanded', String(open));
  navigation.toggleAttribute('data-open', open);
}

navigation.classList.add('is-mobile-menu');
menuButton.hidden = false;
menuButton.addEventListener('click', () => setMenu(!navigation.hasAttribute('data-open')));
mobileLayout.addEventListener('change', () => setMenu(false));

navigation.addEventListener('click', (event) => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || !navigation.hasAttribute('data-open')) return;

  setMenu(false);
  if (event.detail === 0) {
    const destination = document.getElementById(link.hash.slice(1));
    destination.tabIndex = -1;
    destination.focus({ preventScroll: true });
  }
});

document.addEventListener('click', (event) => {
  if (!header.contains(event.target)) setMenu(false);
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !navigation.hasAttribute('data-open')) return;
  setMenu(false);
  menuButton.focus();
});

const primaryLinks = [
  ...navigation.querySelectorAll('a:not(.button)'),
  document.querySelector('.header-reserve'),
];
const destinations = primaryLinks.map((link) => ({
  link,
  section: document.getElementById(link.hash.slice(1)),
}));
const progress = document.querySelector('.scroll-progress');
let scrollFrame = 0;
let currentLink;

function updateScroll() {
  scrollFrame = 0;
  const marker = header.offsetHeight + Math.min(window.innerHeight * 0.22, 140);
  const current = destinations.findLast(
    ({ section }) => section.getBoundingClientRect().top <= marker,
  )?.link;
  if (current !== currentLink) {
    currentLink?.removeAttribute('aria-current');
    current?.setAttribute('aria-current', 'location');
    const mobileReserve = navigation.querySelector('.mobile-reserve');
    if (current?.hash === '#reservas') {
      mobileReserve.setAttribute('aria-current', 'location');
    } else {
      mobileReserve.removeAttribute('aria-current');
    }
    currentLink = current;
  }

  if (!reducedMotion.matches) {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.setProperty('--progress', scrollable > 0 ? window.scrollY / scrollable : 0);
  }
}

function queueScrollUpdate() {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScroll);
}

window.addEventListener('scroll', queueScrollUpdate, { passive: true });
window.addEventListener('resize', queueScrollUpdate);
window.addEventListener('load', queueScrollUpdate);
reducedMotion.addEventListener('change', queueScrollUpdate);
updateScroll();

function animateMetrics(metrics) {
  const counters = [...metrics.querySelectorAll('[data-count-up]')].map((element) => ({
    element,
    value: Number(element.textContent),
  }));
  const duration = 1450;
  const startedAt = performance.now();

  function render(now) {
    const progress = reducedMotion.matches ? 1 : Math.min(1, Math.max(0, (now - startedAt) / duration));
    const eased = 1 - (1 - progress) ** 2;

    for (const { element, value } of counters) {
      const next = String(Math.floor(value * eased));
      if (element.textContent !== next) element.textContent = next;
    }

    if (progress < 1) requestAnimationFrame(render);
  }

  render(startedAt);
}

if ('IntersectionObserver' in window && !reducedMotion.matches) {
  const metrics = document.querySelector('.metrics');
  const visibleRatio = 0.25;
  const metricsObserver = new IntersectionObserver(
    ([entry], observer) => {
      if (entry.intersectionRatio < visibleRatio) return;
      observer.disconnect();
      if (!reducedMotion.matches) animateMetrics(metrics);
    },
    { threshold: visibleRatio },
  );
  metricsObserver.observe(metrics);

  const reveal = new IntersectionObserver(
    (entries, observer) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    },
    { rootMargin: '0px 0px -30px 0px', threshold: 0 },
  );

  for (const element of document.querySelectorAll('[data-reveal]')) {
    if (element.getBoundingClientRect().top < window.innerHeight) continue;
    element.classList.add('reveal-ready');
    reveal.observe(element);
  }
}

const gallery = document.querySelector('#galeria-ampliada');
const galleryItems = Array.from(document.querySelectorAll('.gallery-item'));

if (typeof gallery.showModal === 'function') {
  const photo = document.querySelector('#foto-ampliada');
  const caption = document.querySelector('#foto-leyenda');
  const count = document.querySelector('#foto-contador');
  let activePhoto = 0;

  function showPhoto(index) {
    activePhoto = (index + galleryItems.length) % galleryItems.length;
    const item = galleryItems[activePhoto];
    const thumbnail = item.querySelector('img');
    photo.src = item.href;
    photo.alt = thumbnail.alt;
    caption.textContent = thumbnail.alt;
    count.textContent = `Foto ${activePhoto + 1} de ${galleryItems.length}`;
  }

  galleryItems.forEach((item, index) => {
    item.setAttribute('aria-haspopup', 'dialog');
    item.addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      showPhoto(index);
      gallery.showModal();
      document.documentElement.classList.add('gallery-open');
    });
  });

  gallery.querySelector('[data-close]').addEventListener('click', () => gallery.close());
  gallery.querySelector('[data-previous]').addEventListener('click', () => showPhoto(activePhoto - 1));
  gallery.querySelector('[data-next]').addEventListener('click', () => showPhoto(activePhoto + 1));

  gallery.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      showPhoto(activePhoto + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  });

  gallery.addEventListener('click', (event) => {
    if (event.target !== gallery) return;
    const bounds = gallery.getBoundingClientRect();
    if (
      event.clientX < bounds.left ||
      event.clientX > bounds.right ||
      event.clientY < bounds.top ||
      event.clientY > bounds.bottom
    ) {
      gallery.close();
    }
  });

  gallery.addEventListener('close', () => document.documentElement.classList.remove('gallery-open'));
}

const booking = document.querySelector('#reserva-form');
const bookingName = document.querySelector('#nombre');
const date = document.querySelector('#fecha');
const interest = document.querySelector('#interes');
const whatsapp = document.querySelector('#contacto-whatsapp');
const parkDateFormat = new Intl.DateTimeFormat('es-AR', {
  timeZone: 'America/Argentina/Cordoba',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

function setMinimumDate() {
  const parts = parkDateFormat.formatToParts(new Date());
  const part = (type) => parts.find((entry) => entry.type === type).value;
  date.min = `${part('year')}-${part('month')}-${part('day')}`;
}

setMinimumDate();
date.addEventListener('focus', setMinimumDate);
bookingName.addEventListener('input', () => bookingName.setCustomValidity(''));

for (const link of document.querySelectorAll('[data-interest]')) {
  link.addEventListener('click', () => {
    interest.value = link.dataset.interest;
  });
}

booking.addEventListener('submit', (event) => {
  event.preventDefault();
  setMinimumDate();
  const name = bookingName.value.trim();
  if (!name) bookingName.setCustomValidity('Ingresá tu nombre y apellido.');
  if (!booking.reportValidity()) return;

  const values = new FormData(booking);
  const [year, month, day] = date.value.split('-');
  const message = [
    `¡Hola, Chunca! Soy ${name} y quiero consultar disponibilidad.`,
    '',
    `Fecha estimada: ${day}/${month}/${year}`,
    `Cantidad de personas: ${values.get('personas')}`,
    `Plan: ${interest.selectedOptions[0].textContent.trim()}`,
  ];
  const comment = values.get('mensaje').trim();
  if (comment) message.push('', comment);

  const destination = new URL(whatsapp.href);
  destination.searchParams.set('text', message.join('\n'));
  window.location.assign(destination);
});

booking.hidden = false;
