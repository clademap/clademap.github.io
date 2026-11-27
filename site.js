'use strict';

const header = document.querySelector('.header');
const navigation = document.querySelector('#main-nav');
const menu = document.querySelector('.nav-toggle');
const mobile = window.matchMedia('(max-width: 960px)');

function setMenuOpen(open) {
  menu.setAttribute('aria-expanded', String(open));
  header.toggleAttribute('data-open', open);
}

header.setAttribute('data-enhanced', '');
menu.hidden = false;
menu.addEventListener('click', () => setMenuOpen(menu.getAttribute('aria-expanded') !== 'true'));
navigation.querySelectorAll('a[href^="#"]').forEach(link => link.addEventListener('click', () => {
  setMenuOpen(false);
  if (mobile.matches) {
    const target = document.querySelector(link.hash);
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
  }
}));
mobile.addEventListener('change', () => setMenuOpen(false));
header.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !header.hasAttribute('data-open')) return;
  setMenuOpen(false);
  menu.focus();
});

let stopAnimation;

document.querySelectorAll('[data-demo]').forEach(demo => {
  const button = demo.querySelector('[data-animation]');
  const image = demo.querySelector('img');
  const poster = image.getAttribute('src');
  const title = demo.querySelector('figcaption > span').textContent;

  function setPlaying(playing) {
    image.src = playing ? button.dataset.animation : poster;
    button.toggleAttribute('data-playing', playing);
    button.textContent = playing ? 'Stop animation' : 'Play animation';
    button.setAttribute('aria-label', button.textContent + ' for ' + title);
  }

  function stop() {
    setPlaying(false);
    stopAnimation = null;
  }

  button.setAttribute('aria-label', 'Play animation for ' + title);
  button.hidden = false;
  button.addEventListener('click', () => {
    if (button.hasAttribute('data-playing')) {
      stop();
      return;
    }
    stopAnimation?.();
    stopAnimation = stop;
    setPlaying(true);
  });
  image.addEventListener('error', () => {
    if (!button.hasAttribute('data-playing')) return;
    stop();
    button.textContent = 'Animation unavailable';
    button.setAttribute('aria-label', 'Animation unavailable for ' + title);
  });
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopAnimation?.();
});

const viewer = document.querySelector('.image-viewer');
const viewerImage = viewer.querySelector('img');
const viewerCaption = viewer.querySelector('.viewer-caption');
let figureTrigger;

document.querySelectorAll('[data-enlarge]').forEach(link => {
  const image = link.querySelector('img');
  link.setAttribute('aria-label', 'Enlarge figure. ' + image.alt);
  link.addEventListener('click', event => {
    if (!viewer.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    figureTrigger = link;
    viewerImage.src = image.currentSrc || link.href;
    viewerImage.alt = image.alt;
    const caption = link.closest('figure').querySelector('figcaption');
    viewerCaption.textContent = link.dataset.title
      ? link.dataset.title + ' · ' + link.dataset.context
      : caption.querySelector('button') ? caption.querySelector('span').textContent : caption.textContent;
    viewer.showModal();
  });
});
viewer.addEventListener('click', event => {
  if (event.target === viewer) viewer.close();
});
viewer.addEventListener('close', () => {
  viewerImage.removeAttribute('src');
  figureTrigger?.focus();
});

const carousel = document.querySelector('[data-hero-carousel]');
const slideStage = carousel.querySelector('.hero-slides');
const slides = [...slideStage.querySelectorAll('.hero-slide')];
const slideTitle = carousel.querySelector('[data-slide-title]');
const slideContext = carousel.querySelector('[data-slide-context]');
const slideStatus = carousel.querySelector('[data-slide-status]');
const slideToggle = carousel.querySelector('[data-slide-toggle]');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let slideIndex = 0;
let slideTimer;
let rotateSlides = !reducedMotion.matches;

if (!reducedMotion.matches && 'IntersectionObserver' in window) {
  const workspaceObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.intersectionRatio < .2) continue;
      entry.target.classList.add('figure-arrival');
      workspaceObserver.unobserve(entry.target);
    }
  }, { threshold: .2 });

  document.querySelectorAll('.workspace-figure').forEach(figure => workspaceObserver.observe(figure));
}

function canRotateSlides() {
  return rotateSlides && !document.hidden && !viewer.open &&
    !slideStage.matches(':hover') && !slideStage.contains(document.activeElement);
}

function scheduleSlide() {
  clearTimeout(slideTimer);
  if (canRotateSlides()) {
    slideTimer = setTimeout(() => {
      if (canRotateSlides()) showSlide(1);
    }, 5600);
  }
}

function showSlide(step, announce = false) {
  const previous = slides[slideIndex];
  previous.classList.remove('is-current');
  previous.inert = true;
  previous.setAttribute('aria-hidden', 'true');

  slideIndex = (slideIndex + step + slides.length) % slides.length;
  const current = slides[slideIndex];
  current.classList.add('is-current');
  current.inert = false;
  current.removeAttribute('aria-hidden');
  slideTitle.textContent = current.dataset.title;
  slideContext.textContent = current.dataset.context;
  if (announce) slideStatus.textContent = current.dataset.title + ' · ' + current.dataset.context;
  scheduleSlide();
}

function syncSlideToggle() {
  const label = rotateSlides ? 'Pause' : 'Play';
  slideToggle.textContent = label;
  slideToggle.setAttribute('aria-label', label + ' workspace previews');
  scheduleSlide();
}

carousel.querySelector('[data-slide-prev]').addEventListener('click', () => showSlide(-1, true));
carousel.querySelector('[data-slide-next]').addEventListener('click', () => showSlide(1, true));
slideToggle.addEventListener('click', () => {
  rotateSlides = !rotateSlides;
  syncSlideToggle();
});
reducedMotion.addEventListener('change', event => {
  if (event.matches) rotateSlides = false;
  syncSlideToggle();
});
for (const event of ['pointerenter', 'pointerleave', 'focusin', 'focusout']) {
  slideStage.addEventListener(event, scheduleSlide);
}
viewer.addEventListener('close', scheduleSlide);
document.addEventListener('visibilitychange', scheduleSlide);
carousel.querySelector('.hero-controls').hidden = false;
syncSlideToggle();

const copy = document.querySelector('[data-copy]');
const command = document.querySelector('.terminal code');
const copyStatus = document.querySelector('[data-copy-status]');
let copyTimeout;
copy.hidden = false;
copy.addEventListener('click', async () => {
  clearTimeout(copyTimeout);
  try {
    await navigator.clipboard.writeText(command.textContent);
    copy.textContent = 'Copied';
    copyStatus.textContent = 'Command copied to the clipboard.';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(command);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    copy.textContent = 'Selected';
    copyStatus.textContent = 'Command selected. Use your keyboard to copy it.';
  }
  copyTimeout = setTimeout(() => { copy.textContent = 'Copy'; }, 2200);
});
