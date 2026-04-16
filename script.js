const body = document.body;
const themeToggle = document.getElementById('themeToggle');
const menuToggle = document.getElementById('menuToggle');
const navMenu = document.getElementById('navMenu');
const pageLoader = document.getElementById('pageLoader');
const heroSection = document.querySelector('.scroll-hero');
const heroVideo = document.getElementById('heroVideo');
const heroStages = Array.from(document.querySelectorAll('.hero-stage'));
const heroDots = Array.from(document.querySelectorAll('.hero-dot'));

const hideLoader = () => pageLoader?.classList.add('hidden');
window.addEventListener('DOMContentLoaded', () => {
  setTimeout(hideLoader, 140);
});
window.addEventListener('load', hideLoader);

const storedTheme = localStorage.getItem('kifaru-theme');
if (storedTheme === 'light') body.classList.add('light');

themeToggle?.addEventListener('click', () => {
  body.classList.toggle('light');
  localStorage.setItem('kifaru-theme', body.classList.contains('light') ? 'light' : 'dark');
});

menuToggle?.addEventListener('click', () => {
  navMenu.classList.toggle('open');
});

navMenu?.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => navMenu.classList.remove('open'));
});

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) entry.target.classList.add('visible');
  });
}, { threshold: 0.14 });

document.querySelectorAll('.reveal').forEach(el => observer.observe(el));

const tiltCards = document.querySelectorAll('.tilt-card');
tiltCards.forEach(card => {
  card.addEventListener('mousemove', (e) => {
    if (window.innerWidth < 900) return;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const rotateY = ((x / rect.width) - 0.5) * 9;
    const rotateX = ((y / rect.height) - 0.5) * -9;
    card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-4px)`;
  });

  card.addEventListener('mouseleave', () => {
    card.style.transform = 'perspective(1000px) rotateX(0) rotateY(0) translateY(0)';
  });
});

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function easeInOutCubic(value) {
  return value < 0.5 ? 4 * value * value * value : 1 - Math.pow(-2 * value + 2, 3) / 2;
}

function setHeroStage(progress) {
  const stageIndex = progress < 0.24 ? 0 : progress < 0.66 ? 1 : 2;
  heroStages.forEach((stage, index) => stage.classList.toggle('active', index === stageIndex));
  heroDots.forEach((dot, index) => dot.classList.toggle('active', index === stageIndex));
  if (heroSection) heroSection.dataset.progress = String(stageIndex);
}

function setupHeroScrollVideo() {
  if (!heroSection || !heroVideo) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = window.innerWidth <= 760;

  heroVideo.muted = true;
  heroVideo.playsInline = true;
  heroVideo.preload = 'metadata';
  heroVideo.setAttribute('muted', '');
  heroVideo.setAttribute('playsinline', '');

  if (mobile || reduceMotion) {
    heroSection.style.setProperty('--hero-progress', '0');
    heroStages.forEach((stage, index) => stage.classList.toggle('active', index === 0));
    heroDots.forEach((dot, index) => dot.classList.toggle('active', index === 0));
    heroVideo.autoplay = true;
    heroVideo.loop = true;
    heroVideo.controls = false;
    heroVideo.play().catch(() => {});
    return;
  }

  let duration = 0;
  let targetProgress = 0;
  let currentProgress = 0;
  let rafId = 0;
  let isReady = false;

  const measureProgress = () => {
    const rect = heroSection.getBoundingClientRect();
    const totalScrollable = Math.max(heroSection.offsetHeight - window.innerHeight, 1);
    const scrolled = clamp(-rect.top, 0, totalScrollable);
    return clamp(scrolled / totalScrollable, 0, 1);
  };

  const render = () => {
    targetProgress = measureProgress();
    currentProgress += (targetProgress - currentProgress) * 0.2;

    if (Math.abs(targetProgress - currentProgress) < 0.0008) {
      currentProgress = targetProgress;
    }

    const eased = easeInOutCubic(currentProgress);
    heroSection.style.setProperty('--hero-progress', eased.toFixed(4));
    setHeroStage(eased);

    if (isReady && duration) {
      const desiredTime = duration * eased;
      const delta = Math.abs(heroVideo.currentTime - desiredTime);
      if (delta > 0.028) {
        heroVideo.currentTime = desiredTime;
      }
    }

    rafId = requestAnimationFrame(render);
  };

  const initScrub = () => {
    duration = heroVideo.duration || 0;
    isReady = duration > 0;
    heroVideo.pause();
    heroVideo.currentTime = 0;
    heroSection.classList.add('is-ready');
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(render);
  };

  if (heroVideo.readyState >= 1) {
    initScrub();
  } else {
    heroVideo.addEventListener('loadedmetadata', initScrub, { once: true });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(rafId);
    } else {
      rafId = requestAnimationFrame(render);
    }
  });

  window.addEventListener('resize', () => {
    targetProgress = measureProgress();
  });

  window.addEventListener('beforeunload', () => cancelAnimationFrame(rafId));
}

setupHeroScrollVideo();
