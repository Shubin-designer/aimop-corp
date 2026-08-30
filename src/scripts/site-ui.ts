import Lenis from 'lenis';
import { gsap } from 'gsap';
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './focus-modality';
import { initVoiceOrbs } from './voice-orb';
import { bindRussianTypography } from '../lib/russian-typography';

const TYPOGRAPHY_EXCLUSIONS = 'script, style, textarea, pre, code, svg, [data-no-typography]';
const TRAILING_SHORT_RUSSIAN_WORD = /(^|[\s(«„“"—–-])((?:а|без|бы|в|во|для|до|же|за|и|из|или|к|ко|ли|на|над|не|ни|но|о|об|обо|от|по|под|при|с|со|у))\s+$/iu;
const TEXT_FLOW_CONTAINER = 'p, li, h1, h2, h3, h4, h5, h6, summary, small, label, button, td, th, figcaption, blockquote';
let siteLenis: Lenis | null = null;

function getTextFlowContainer(node: Text) {
  return node.parentElement?.closest(TEXT_FLOW_CONTAINER) ?? node.parentElement;
}

function preventHangingWords(root: ParentNode = document) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const textNodes: Text[] = [];

  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    const parent = node.parentElement;
    if (!parent || parent.closest(TYPOGRAPHY_EXCLUSIONS)) continue;
    textNodes.push(node);
  }

  for (const node of textNodes) {
    node.data = bindRussianTypography(node.data);
  }

  for (let index = 0; index < textNodes.length; index += 1) {
    const node = textNodes[index];
    if (!TRAILING_SHORT_RUSSIAN_WORD.test(node.data)) continue;

    const flowContainer = getTextFlowContainer(node);
    const whitespaceNodes: Text[] = [];
    let nextTextNode: Text | undefined;

    for (let nextIndex = index + 1; nextIndex < textNodes.length; nextIndex += 1) {
      const candidate = textNodes[nextIndex];
      if (getTextFlowContainer(candidate) !== flowContainer) break;

      if (/\S/u.test(candidate.data)) {
        nextTextNode = candidate;
        break;
      }

      whitespaceNodes.push(candidate);
    }

    if (!nextTextNode) continue;

    node.data = node.data.replace(TRAILING_SHORT_RUSSIAN_WORD, '$1$2\u00a0');
    whitespaceNodes.forEach((whitespaceNode) => { whitespaceNode.data = ''; });
    nextTextNode.data = nextTextNode.data.replace(/^\s+/u, '');
  }
}

function formatRussianPhone(rawValue: string) {
  let digits = rawValue.replace(/\D/g, '');
  if (digits.startsWith('8')) digits = `7${digits.slice(1)}`;
  if (digits.startsWith('7')) digits = digits.slice(1);
  digits = digits.slice(0, 10);

  if (!digits) return '';

  let formatted = '+7';
  if (digits.length > 0) formatted += ` (${digits.slice(0, 3)}`;
  if (digits.length >= 3) formatted += ')';
  if (digits.length > 3) formatted += ` ${digits.slice(3, 6)}`;
  if (digits.length > 6) formatted += `-${digits.slice(6, 8)}`;
  if (digits.length > 8) formatted += `-${digits.slice(8, 10)}`;
  return formatted;
}

function initPhoneMasks(root: ParentNode = document) {
  root.querySelectorAll<HTMLInputElement>('[data-phone-mask]').forEach((input) => {
    input.addEventListener('input', () => {
      input.value = formatRussianPhone(input.value);
    });

    input.addEventListener('blur', () => {
      input.value = formatRussianPhone(input.value);
    });
  });
}

const NAME_DISALLOWED_CHARACTERS = /[^\p{L}\s'’\-]/gu;
const VALID_NAME = /^\p{L}+(?:[\s'’\-]\p{L}+)*$/u;
const VALID_PHONE = /^\+7 \(\d{3}\) \d{3}-\d{2}-\d{2}$/;

function setFieldError(input: HTMLInputElement, message = '') {
  const field = input.closest<HTMLElement>('.field');
  const messageElement = field?.querySelector<HTMLElement>('.field__message');
  const isInvalid = Boolean(message);

  field?.classList.toggle('field--invalid', isInvalid);
  input.setAttribute('aria-invalid', String(isInvalid));
  if (messageElement) messageElement.textContent = message;
}

function validateDemoField(input: HTMLInputElement) {
  if (input.matches('[data-name-input]')) {
    const value = input.value.trim();
    const letterCount = value.match(/\p{L}/gu)?.length ?? 0;

    if (!value) {
      setFieldError(input, 'Введите имя');
      return false;
    }

    if (letterCount < 3 || !VALID_NAME.test(value)) {
      setFieldError(input, 'Введите действующее имя');
      return false;
    }
  }

  if (input.matches('[data-phone-mask]')) {
    if (!input.value) {
      setFieldError(input, 'Введите номер телефона');
      return false;
    }

    if (!VALID_PHONE.test(input.value)) {
      setFieldError(input, 'Введите номер полностью');
      return false;
    }
  }

  setFieldError(input);
  return true;
}

function initDemoForms(root: ParentNode = document) {
  root.querySelectorAll<HTMLFormElement>('.demo-form').forEach((form) => {
    const inputs = Array.from(form.querySelectorAll<HTMLInputElement>('.field__control'));

    inputs.forEach((input) => {
      input.addEventListener('blur', () => {
        input.dataset.validationTouched = 'true';
        validateDemoField(input);
      });

      input.addEventListener('input', () => {
        if (input.matches('[data-name-input]')) {
          input.value = input.value.replace(NAME_DISALLOWED_CHARACTERS, '');
        }

        if (input.dataset.validationTouched === 'true') validateDemoField(input);
      });
    });

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      let firstInvalidInput: HTMLInputElement | undefined;

      inputs.forEach((input) => {
        input.dataset.validationTouched = 'true';
        if (!validateDemoField(input) && !firstInvalidInput) firstInvalidInput = input;
      });

      firstInvalidInput?.focus();
    });
  });
}

function initDemoDialog(root: ParentNode = document) {
  const dialog = root.querySelector<HTMLDialogElement>('[data-demo-dialog]');
  const closeButton = dialog?.querySelector<HTMLButtonElement>('[data-demo-close]');
  const openers = Array.from(root.querySelectorAll<HTMLElement>('[data-demo-open]'));
  if (!dialog || !closeButton || openers.length === 0) return;

  let returnFocus: HTMLElement | null = null;
  let lockedScrollPosition = 0;

  const preventPageScroll = (event: Event) => {
    if (dialog.open) event.preventDefault();
  };

  const holdPagePosition = () => {
    if (dialog.open && window.scrollY !== lockedScrollPosition) {
      window.scrollTo(window.scrollX, lockedScrollPosition);
    }
  };

  const openDialog = (opener: HTMLElement) => {
    if (dialog.open) return;
    returnFocus = opener;
    lockedScrollPosition = window.scrollY;
    siteLenis?.stop();
    dialog.showModal();
    dialog.focus({ preventScroll: true });
  };

  const closeDialog = () => {
    if (dialog.open) dialog.close();
  };

  openers.forEach((opener) => opener.addEventListener('click', (event) => {
    if (event instanceof MouseEvent && (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) return;
    event.preventDefault();
    openDialog(opener);
  }));

  closeButton.addEventListener('click', closeDialog);
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeDialog();
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) closeDialog();
  });
  dialog.addEventListener('close', () => {
    siteLenis?.start();
    returnFocus?.focus();
    returnFocus = null;
  });
  window.addEventListener('wheel', preventPageScroll, { passive: false });
  window.addEventListener('touchmove', preventPageScroll, { passive: false });
  window.addEventListener('scroll', holdPagePosition, { passive: true });
}

function formatAudioTime(value: number) {
  if (!Number.isFinite(value) || value < 0) return '0:00';
  const minutes = Math.floor(value / 60);
  const seconds = Math.floor(value % 60);
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

function initAudioPlayers(root: ParentNode = document) {
  const players = Array.from(root.querySelectorAll<HTMLElement>('.audio-player'));

  players.forEach((player) => {
    const audio = player.querySelector<HTMLAudioElement>('audio');
    const playButton = player.querySelector<HTMLButtonElement>('.audio-button');
    const timeline = player.querySelector<HTMLButtonElement>('.audio-progress');
    const progress = timeline?.querySelector<HTMLElement>('i');
    const currentTime = player.querySelector<HTMLElement>('[data-audio-current]');
    const duration = player.querySelector<HTMLElement>('[data-audio-duration]');
    if (!audio || !playButton || !timeline || !progress || !currentTime || !duration) return;

    const updatePlayer = () => {
      const ratio = audio.duration ? audio.currentTime / audio.duration : 0;
      currentTime.textContent = formatAudioTime(audio.currentTime);
      if (Number.isFinite(audio.duration)) duration.textContent = formatAudioTime(audio.duration);
      progress.style.width = `${Math.min(Math.max(ratio, 0), 1) * 100}%`;
    };

    const updatePlayState = () => {
      const isPlaying = !audio.paused;
      playButton.classList.toggle('is-playing', isPlaying);
      playButton.setAttribute('aria-label', isPlaying ? 'Приостановить запись' : 'Воспроизвести запись');
    };

    playButton.addEventListener('click', () => {
      if (audio.paused) {
        players.forEach((otherPlayer) => {
          const otherAudio = otherPlayer.querySelector<HTMLAudioElement>('audio');
          if (otherAudio && otherAudio !== audio) otherAudio.pause();
        });
        audio.play().catch(() => undefined);
      } else {
        audio.pause();
      }
    });

    timeline.addEventListener('click', (event) => {
      if (!audio.duration) return;
      const bounds = timeline.getBoundingClientRect();
      const ratio = Math.min(Math.max((event.clientX - bounds.left) / bounds.width, 0), 1);
      audio.currentTime = audio.duration * ratio;
      updatePlayer();
    });

    audio.addEventListener('loadedmetadata', updatePlayer);
    audio.addEventListener('timeupdate', updatePlayer);
    audio.addEventListener('play', updatePlayState);
    audio.addEventListener('pause', updatePlayState);
    audio.addEventListener('ended', updatePlayState);
    updatePlayer();
    updatePlayState();
  });
}

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function initSmartHeader(root: ParentNode = document) {
  const header = root.querySelector<HTMLElement>('.header');
  const hero = root.querySelector<HTMLElement>('.hero, [data-header-hero]');
  if (!header || !hero) return;

  const usesFloatingState = hero.hasAttribute('data-header-hero');

  let lastScrollPosition = window.scrollY;
  let frame = 0;
  let teleportFrame = 0;

  const getOriginRevealPoint = () => {
    const originTopValue = window
      .getComputedStyle(header)
      .getPropertyValue('--header-origin-top')
      .trim();
    const originTop = Number.parseFloat(originTopValue);

    if (!Number.isFinite(originTop)) return 1;
    if (originTopValue.endsWith('rem')) {
      const rootFontSize = Number.parseFloat(window.getComputedStyle(document.documentElement).fontSize);
      return originTop * rootFontSize;
    }

    return originTop;
  };

  const finishTeleport = () => {
    window.cancelAnimationFrame(teleportFrame);
    teleportFrame = window.requestAnimationFrame(() => {
      header.classList.remove('header--teleporting');
    });
  };

  const enterFloatingState = () => {
    if (!usesFloatingState || header.classList.contains('header--floating')) return;
    header.classList.add('header--teleporting', 'header--hidden');
    void header.offsetHeight;
    header.classList.add('header--floating');
    finishTeleport();
  };

  const leaveFloatingState = () => {
    if (!usesFloatingState || !header.classList.contains('header--floating')) return;
    header.classList.add('header--teleporting', 'header--hidden');
    header.classList.remove('header--floating');
    finishTeleport();
  };

  const updateHeader = () => {
    frame = 0;
    const currentScrollPosition = Math.max(window.scrollY, 0);
    const heroEnd = hero.offsetTop + hero.offsetHeight;
    const scrollDelta = currentScrollPosition - lastScrollPosition;
    const isPastHero = currentScrollPosition >= heroEnd;

    if (usesFloatingState) {
      if (isPastHero) enterFloatingState();
      else if (currentScrollPosition <= getOriginRevealPoint()) leaveFloatingState();
      else if (header.classList.contains('header--floating')) header.classList.add('header--hidden');
    }

    if (header.classList.contains('header--menu-open')) {
      header.classList.remove('header--hidden');
      lastScrollPosition = currentScrollPosition;
      return;
    }

    if (!isPastHero) {
      if (!header.classList.contains('header--floating')) header.classList.remove('header--hidden');
    } else if (scrollDelta > 2) {
      header.classList.add('header--hidden');
    } else if (scrollDelta < -2) {
      header.classList.remove('header--hidden');
    }

    lastScrollPosition = currentScrollPosition;
  };

  const requestHeaderUpdate = () => {
    if (!frame) frame = requestAnimationFrame(updateHeader);
  };

  if (lastScrollPosition >= hero.offsetTop + hero.offsetHeight) {
    if (usesFloatingState) {
      header.classList.add('header--floating');
    }
    header.classList.add('header--hidden');
  }

  window.addEventListener('scroll', requestHeaderUpdate, { passive: true });
  window.addEventListener('resize', requestHeaderUpdate, { passive: true });
}

function initHeaderMenu(root: ParentNode = document) {
  const header = root.querySelector<HTMLElement>('.header');
  const button = header?.querySelector<HTMLButtonElement>('.menu-toggle');
  const navigation = header?.querySelector<HTMLElement>('#primary-navigation');
  if (!header || !button || !navigation) return;

  const desktopNavigation = window.matchMedia('(min-width: 80rem)');
  const menuItems = Array.from(navigation.querySelectorAll<HTMLElement>('[data-nav-menu]'));
  const closeTimers = new WeakMap<HTMLElement, number>();

  const cancelScheduledClose = (item: HTMLElement) => {
    const timer = closeTimers.get(item);
    if (timer === undefined) return;
    window.clearTimeout(timer);
    closeTimers.delete(item);
  };

  const closeDropdowns = (except?: HTMLElement) => {
    menuItems.forEach((item) => {
      if (item === except) return;
      item.classList.remove('is-open');
      item.querySelector<HTMLElement>('[data-nav-menu-trigger]')?.setAttribute('aria-expanded', 'false');
      item.querySelector<HTMLElement>('[data-nav-menu-panel]')?.setAttribute('aria-hidden', 'true');
    });
  };

  const openDropdown = (item: HTMLElement) => {
    cancelScheduledClose(item);
    closeDropdowns(item);
    item.classList.add('is-open');
    item.querySelector<HTMLElement>('[data-nav-menu-trigger]')?.setAttribute('aria-expanded', 'true');
    item.querySelector<HTMLElement>('[data-nav-menu-panel]')?.setAttribute('aria-hidden', 'false');
  };

  const closeDropdown = (item: HTMLElement) => {
    cancelScheduledClose(item);
    item.classList.remove('is-open');
    item.querySelector<HTMLElement>('[data-nav-menu-trigger]')?.setAttribute('aria-expanded', 'false');
    item.querySelector<HTMLElement>('[data-nav-menu-panel]')?.setAttribute('aria-hidden', 'true');
  };

  const closeMenu = () => {
    header.classList.remove('header--menu-open');
    closeDropdowns();
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-label', 'Открыть меню');
  };

  menuItems.forEach((item) => {
    const trigger = item.querySelector<HTMLButtonElement>('[data-nav-menu-trigger]');
    if (!trigger) return;

    item.addEventListener('pointerenter', () => {
      if (desktopNavigation.matches) openDropdown(item);
    });
    item.addEventListener('pointerleave', () => {
      if (!desktopNavigation.matches) return;

      cancelScheduledClose(item);
      closeTimers.set(item, window.setTimeout(() => {
        closeTimers.delete(item);
        if (!item.matches(':hover') && !item.contains(document.activeElement)) closeDropdown(item);
      }, 80));
    });
    item.addEventListener('focusin', () => {
      if (desktopNavigation.matches) openDropdown(item);
    });
    item.addEventListener('focusout', (event) => {
      if (desktopNavigation.matches && !item.contains(event.relatedTarget as Node | null)) closeDropdown(item);
    });
    trigger.addEventListener('click', () => {
      if (desktopNavigation.matches || !item.classList.contains('is-open')) openDropdown(item);
      else closeDropdown(item);
    });
  });

  // A floating header can become interactive while the pointer is already over
  // it. In that case browsers do not always emit a fresh pointerenter event.
  navigation.addEventListener('pointermove', (event) => {
    if (!desktopNavigation.matches || !(event.target instanceof Element)) return;
    const item = event.target.closest<HTMLElement>('[data-nav-menu]');
    if (item && navigation.contains(item) && !item.classList.contains('is-open')) openDropdown(item);
  });

  button.addEventListener('click', () => {
    const willOpen = !header.classList.contains('header--menu-open');
    closeDropdowns();
    header.classList.toggle('header--menu-open', willOpen);
    header.classList.remove('header--hidden');
    button.setAttribute('aria-expanded', String(willOpen));
    button.setAttribute('aria-label', willOpen ? 'Закрыть меню' : 'Открыть меню');
  });

  navigation.addEventListener('click', (event) => {
    if ((event.target as Element).closest('a')) {
      closeMenu();
      closeDropdowns();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const openItem = navigation.querySelector<HTMLElement>('[data-nav-menu].is-open');
    if (openItem) {
      closeDropdown(openItem);
      openItem.querySelector<HTMLButtonElement>('[data-nav-menu-trigger]')?.focus();
      return;
    }
    closeMenu();
  });

  document.addEventListener('pointerdown', (event) => {
    if (!header.contains(event.target as Node)) {
      closeMenu();
      closeDropdowns();
    }
  });

  window.addEventListener('resize', () => {
    if (desktopNavigation.matches) closeMenu();
    else closeDropdowns();
  }, { passive: true });

  window.addEventListener('scroll', () => {
    if (!desktopNavigation.matches) return;

    const dropdownIsEngaged = menuItems.some((item) => (
      item.matches(':hover') || item.contains(document.activeElement)
    ));
    if (!dropdownIsEngaged) closeDropdowns();
  }, { passive: true });
}

function initSmoothScroll() {
  if (prefersReducedMotion) return;

  const lenis = new Lenis({
    autoRaf: false,
    duration: 1.05,
    easing: (time) => Math.min(1, 1.001 - Math.pow(2, -10 * time)),
    smoothWheel: true,
    wheelMultiplier: 0.9,
    touchMultiplier: 1,
    anchors: { duration: 1.05 },
  });
  siteLenis = lenis;

  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));

  // Safari can retain Lenis' previous scroll limit when a content-driven
  // footer grows after fonts or responsive layout have settled.
  let resizeFrame = 0;
  const syncScrollLimit = () => {
    window.cancelAnimationFrame(resizeFrame);
    resizeFrame = window.requestAnimationFrame(() => lenis.resize());
  };
  const footer = document.querySelector<HTMLElement>('#site-footer');
  const footerResizeObserver = footer && 'ResizeObserver' in window
    ? new ResizeObserver(syncScrollLimit)
    : null;

  if (footer && footerResizeObserver) footerResizeObserver.observe(footer);
  window.addEventListener('load', syncScrollLimit, { once: true });
  window.addEventListener('resize', syncScrollLimit, { passive: true });
  document.fonts?.ready.then(syncScrollLimit);
}

function initScrollReveals(root: ParentNode = document) {
  if (prefersReducedMotion) return;

  const revealSelector = [
    '.section-title',
    '.section-copy',
    '.example-card',
    '.case-preview-card',
    '.benefit-list > article',
    '.steps > article',
    '.alternative-copy > article',
    '.faq-list > details',
    '.field',
    '.footer-certification',
    '.footer-group',
  ].join(',');
  const elements = Array.from(root.querySelectorAll<HTMLElement>(revealSelector))
    .filter((element) => !element.closest('.launch'));

  gsap.set(elements, {
    autoAlpha: 0,
    y: 20,
    willChange: 'transform,opacity',
  });

  ScrollTrigger.batch(elements, {
    start: 'top 94%',
    interval: 0.08,
    batchMax: 4,
    once: true,
    onEnter: (batch) => {
      gsap.fromTo(
        batch,
        { autoAlpha: 0, y: 20 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.65,
          stagger: 0.07,
          ease: 'power3.out',
          force3D: true,
          clearProps: 'opacity,visibility,transform,willChange',
          overwrite: 'auto',
        },
      );
    },
  });
}

function initAlternativesOrbit(root: ParentNode = document) {
  if (prefersReducedMotion) return;
  if (window.matchMedia('(max-width: 47.999rem)').matches) return;

  const paths = Array.from(root.querySelectorAll<SVGPathElement>('.alternative-orbit path'));
  if (paths.length < 2) return;

  const shapes = paths.map((path) => path.getAttribute('d') ?? '');
  const opacities = paths.map((path) => Number.parseFloat(path.getAttribute('opacity') ?? '1'));
  const group = paths[0].parentElement;
  if (!group) return;

  const incomingPath = paths[paths.length - 1].cloneNode(true) as SVGPathElement;
  incomingPath.classList.add('alternative-orbit__incoming');
  incomingPath.setAttribute('opacity', '0');
  group.appendChild(incomingPath);

  const stageDuration = 0.6;
  const stageDelay = 0.8;
  const edgeOffset = 48;
  const resetOrbit = () => {
    paths.forEach((path, index) => {
      path.setAttribute('d', shapes[index]);
      path.setAttribute('opacity', String(opacities[index]));
      gsap.set(path, { clearProps: 'transform,opacity' });
    });
    incomingPath.setAttribute('d', shapes[shapes.length - 1]);
    gsap.set(incomingPath, { x: -edgeOffset, opacity: 0 });
  };

  resetOrbit();

  const timeline = gsap.timeline({
    delay: stageDelay,
    repeat: -1,
    repeatDelay: stageDelay,
  });

  paths.forEach((path, index) => {
    if (index === 0) {
      timeline.to(path, {
        x: edgeOffset,
        opacity: 0,
        duration: stageDuration,
        ease: 'sine.inOut',
      }, 0);
      return;
    }

    timeline.to(path, {
      morphSVG: shapes[index - 1],
      opacity: opacities[index - 1],
      duration: stageDuration,
      ease: 'sine.inOut',
    }, 0);
  });

  timeline.to(incomingPath, {
    x: 0,
    opacity: opacities[opacities.length - 1],
    duration: stageDuration,
    ease: 'sine.inOut',
  }, 0);
  timeline.call(resetOrbit, [], stageDuration);
}

function initHeroGradient(root: ParentNode = document) {
  if (prefersReducedMotion) return;

  const hero = root.querySelector<HTMLElement>('.hero');
  const stage = root.querySelector<HTMLElement>('.hero-stage');
  const cells = stage
    ? Array.from(stage.querySelectorAll<HTMLElement>('.hero-gradient-cell'))
    : [];
  if (!hero || !stage || cells.length === 0) return;

  const media = gsap.matchMedia();

  media.add('(min-width: 20rem)', () => {
    const timeline = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: hero,
        start: 'top top',
        end: '70% top',
        scrub: true,
        invalidateOnRefresh: true,
      },
    });

    timeline.to(cells, {
      yPercent: 100,
      duration: 1,
      stagger: 0,
      force3D: true,
    }, 0);

    return () => {
      timeline.scrollTrigger?.kill();
      timeline.kill();
      gsap.set(cells, { clearProps: 'transform' });
    };
  });
}

function initLaunchSequence(root: ParentNode = document) {
  if (prefersReducedMotion) return;

  const sections = Array.from(root.querySelectorAll<HTMLElement>('[data-step-sequence]'));

  sections.forEach((section) => {
    const stepContents = Array.from(section.querySelectorAll<HTMLElement>('.steps > article'))
      .map((step) => step.querySelector<HTMLElement>('.step-content'))
      .filter((content): content is HTMLElement => Boolean(content));
    const ending = section.querySelector<HTMLElement>('.launch-ending');
    if (stepContents.length < 4) return;

    const media = gsap.matchMedia();

    media.add('(min-width: 80rem)', () => {
      const animatedElements = ending ? [...stepContents, ending] : stepContents;
      const getEntryOffset = (element: HTMLElement) => (
        Math.max(window.innerHeight - element.offsetTop + 64, window.innerHeight * 0.5)
      );
      const timeline = gsap.timeline({
        defaults: { ease: 'power1.out' },
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.8,
          invalidateOnRefresh: true,
        },
      });

      stepContents.forEach((content, index) => {
        timeline.fromTo(
          content,
          { autoAlpha: 0, y: () => getEntryOffset(content) },
          { autoAlpha: 1, y: 0, duration: 800, immediateRender: true },
          index * 175,
        );
      });

      if (ending) {
        timeline.fromTo(
          ending,
          { autoAlpha: 0, y: () => getEntryOffset(ending) },
          { autoAlpha: 1, y: 0, duration: 600, immediateRender: true },
          1150,
        );
      } else {
        const hold = { progress: 0 };
        timeline.to(hold, { progress: 1, duration: 425, ease: 'none' }, 1325);
      }

      return () => {
        timeline.scrollTrigger?.kill();
        timeline.kill();
        gsap.set(animatedElements, { clearProps: 'opacity,transform,visibility' });
      };
    });
  });
}

function initCaseStack(root: ParentNode = document) {
  if (prefersReducedMotion) return;

  const cards = Array.from(root.querySelectorAll<HTMLElement>(
    '.case-list > .case, .case-list > .case-final-group > .case',
  ));
  if (cards.length < 2) return;

  const media = gsap.matchMedia();

  media.add('(min-width: 64rem)', () => {
    const caseList = cards[0]?.parentElement;
    const resolveCssLength = (value: string, element: HTMLElement) => {
      const normalized = value.trim().toLowerCase();
      const amount = Number.parseFloat(normalized) || 0;
      const rootFontSize = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;

      if (normalized.endsWith('rem')) return amount * rootFontSize;
      if (normalized.endsWith('em')) {
        const elementFontSize = Number.parseFloat(getComputedStyle(element).fontSize) || rootFontSize;
        return amount * elementFontSize;
      }

      return amount;
    };
    const readStackGeometry = (isFinalTransition = false) => {
      const cardStyles = getComputedStyle(cards[0]);
      const listStyles = caseList ? getComputedStyle(caseList) : null;
      const stackTop = Number.parseFloat(cardStyles.top) || 0;
      const fadeGapProperty = isFinalTransition
        ? '--case-stack-final-fade-gap'
        : '--case-stack-fade-gap';
      const fadeDistanceProperty = isFinalTransition
        ? '--case-stack-final-fade-distance'
        : '--case-stack-fade-distance';
      const fadeGap = caseList
        ? resolveCssLength(listStyles?.getPropertyValue(fadeGapProperty) ?? '', caseList)
        : 0;
      const fadeDistance = caseList
        ? resolveCssLength(listStyles?.getPropertyValue(fadeDistanceProperty) ?? '', caseList)
        : 0;

      return { stackTop, fadeGap, fadeDistance };
    };
    const tweens = cards.slice(0, -1).map((card, index) => {
      const nextCard = cards[index + 1];
      const isFinalTransition = index === cards.length - 2;

      return gsap.to(card, {
        scale: 0.96,
        autoAlpha: 0,
        ease: 'none',
        scrollTrigger: {
          trigger: nextCard,
          start: () => {
            const { stackTop, fadeGap, fadeDistance } = readStackGeometry(isFinalTransition);
            return `top ${stackTop + fadeGap + fadeDistance}px`;
          },
          end: () => {
            const { stackTop, fadeGap } = readStackGeometry(isFinalTransition);
            return `top ${stackTop + fadeGap}px`;
          },
          scrub: true,
          invalidateOnRefresh: true,
        },
      });
    });

    return () => {
      tweens.forEach((tween) => {
        tween.scrollTrigger?.kill();
        tween.kill();
      });
      gsap.set(cards, { clearProps: 'opacity,transform,visibility' });
    };
  });
}

const floatingNoteChoreography = [
  { startAt: 0, bottomInset: 0, duration: 0.94 },
  { startAt: 0.24, bottomInset: 50, duration: 0.9 },
  { startAt: 0.52, bottomInset: 24, duration: 0.98 },
  { startAt: 0.82, bottomInset: 68, duration: 0.92 },
] as const;

function initFloatingNoteSequence(
  root: ParentNode,
  sectionSelector: string,
  noteSelectors: readonly string[],
  activeClass: string,
) {
  if (prefersReducedMotion) return;

  const section = root.querySelector<HTMLElement>(sectionSelector);
  const notes = section
    ? noteSelectors
        .map((selector) => section.querySelector<HTMLElement>(selector))
        .filter((note): note is HTMLElement => Boolean(note))
    : [];
  if (!section || notes.length === 0) return;

  const media = gsap.matchMedia();

  media.add('(min-width: 20rem)', () => {
    document.documentElement.classList.add(activeClass);
    gsap.set(notes, { autoAlpha: 0 });

    const timeline = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: section,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
        invalidateOnRefresh: true,
      },
    });

    notes.forEach((note, index) => {
      const movement = floatingNoteChoreography[index] ?? floatingNoteChoreography[floatingNoteChoreography.length - 1];
      const startTop = window.innerHeight - movement.bottomInset;
      const travelDistance = Math.max(startTop - 50, 1);
      const fadeInDuration = movement.duration * Math.min(180 / travelDistance, 0.24);
      const fadeOutDuration = movement.duration * Math.min(120 / travelDistance, 0.18);

      timeline.fromTo(
        note,
        { y: () => window.innerHeight - movement.bottomInset - note.offsetTop },
        { y: () => 50 - note.offsetTop, duration: movement.duration, ease: 'none' },
        movement.startAt,
      );

      timeline.to(
        note,
        { autoAlpha: 1, duration: fadeInDuration, ease: 'power2.out' },
        movement.startAt,
      );
      timeline.to(
        note,
        { autoAlpha: 0, duration: fadeOutDuration, ease: 'power2.in' },
        movement.startAt + movement.duration - fadeOutDuration,
      );
    });

    return () => {
      timeline.scrollTrigger?.kill();
      timeline.kill();
      document.documentElement.classList.remove(activeClass);
      gsap.set(notes, { clearProps: 'opacity,transform,visibility' });
    };
  });
}

function initControlSequence(root: ParentNode = document) {
  initFloatingNoteSequence(
    root,
    '.control',
    ['.control-note--1', '.control-note--2', '.control-note--3', '.control-note--4'],
    'has-control-sequence',
  );
}

function initPainSequence(root: ParentNode = document) {
  initFloatingNoteSequence(
    root,
    '.pain',
    ['.pain-note--2', '.pain-note--1', '.pain-note--3', '.pain-note--4'],
    'has-pain-sequence',
  );
}

function animateFaqItem(item: HTMLDetailsElement, shouldOpen: boolean) {
  const answer = item.querySelector<HTMLElement>(':scope > p');
  item.classList.toggle('is-open', shouldOpen);
  if (!answer) {
    item.open = shouldOpen;
    return;
  }

  gsap.killTweensOf(answer);

  if (shouldOpen) {
    item.open = true;
    gsap.fromTo(
      answer,
      { autoAlpha: 0, height: 0, marginTop: 0, overflow: 'hidden' },
      {
        autoAlpha: 1,
        height: 'auto',
        marginTop: 12,
        overflow: 'hidden',
        duration: 0.3,
        ease: 'power2.out',
        clearProps: 'height,marginTop,opacity,overflow,visibility',
      },
    );
    return;
  }

  gsap.fromTo(
    answer,
    { autoAlpha: 1, height: answer.offsetHeight, marginTop: 12, overflow: 'hidden' },
    {
      autoAlpha: 0,
      height: 0,
      marginTop: 0,
      duration: 0.3,
      ease: 'power2.out',
      onComplete: () => {
        item.open = false;
        gsap.set(answer, { clearProps: 'height,marginTop,opacity,overflow,visibility' });
      },
    },
  );
}

function initFaq(root: ParentNode = document) {
  const items = Array.from(root.querySelectorAll<HTMLDetailsElement>('.faq-list > details'));

  items.forEach((item) => {
    const summary = item.querySelector<HTMLElement>(':scope > summary');
    if (!summary) return;

    item.classList.toggle('is-open', item.open);
    item.addEventListener('toggle', () => {
      if (prefersReducedMotion) item.classList.toggle('is-open', item.open);
    });

    summary.addEventListener('click', (event) => {
      if (prefersReducedMotion) {
        if (!item.open) items.forEach((otherItem) => {
          if (otherItem !== item) otherItem.open = false;
        });
        return;
      }

      event.preventDefault();
      const shouldOpen = !item.classList.contains('is-open');

      if (shouldOpen) {
        items.forEach((otherItem) => {
          if (otherItem !== item && otherItem.open) animateFaqItem(otherItem, false);
        });
      }

      animateFaqItem(item, shouldOpen);
    });
  });
}

function initCertificateDialog(root: ParentNode = document) {
  const dialog = root.querySelector<HTMLDialogElement>('[data-certificate-dialog]');
  const frame = dialog?.querySelector<HTMLIFrameElement>('[data-certificate-frame]');
  const closeButton = dialog?.querySelector<HTMLButtonElement>('[data-certificate-close]');
  const openLinks = Array.from(root.querySelectorAll<HTMLAnchorElement>('[data-certificate-open]'));
  if (!dialog || !frame || !closeButton || openLinks.length === 0) return;

  let returnFocus: HTMLElement | null = null;

  const openDialog = (link: HTMLAnchorElement) => {
    returnFocus = link;
    if (!frame.getAttribute('src')) frame.setAttribute('src', frame.dataset.src ?? '');
    dialog.showModal();
    closeButton.focus();
  };

  const closeDialog = () => {
    dialog.close();
    returnFocus?.focus();
    returnFocus = null;
  };

  openLinks.forEach((link) => link.addEventListener('click', (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openDialog(link);
  }));
  closeButton.addEventListener('click', closeDialog);
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) closeDialog();
  });
}

preventHangingWords();
gsap.registerPlugin(ScrollTrigger, MorphSVGPlugin);
initPhoneMasks();
initDemoForms();
initDemoDialog();
initAudioPlayers();
initVoiceOrbs();
initHeaderMenu();
initSmartHeader();
initSmoothScroll();
initScrollReveals();
initHeroGradient();
initLaunchSequence();
initCaseStack();
initPainSequence();
initControlSequence();
initAlternativesOrbit();
initFaq();
initCertificateDialog();

document.fonts?.ready.then(() => ScrollTrigger.refresh());
