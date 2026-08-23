const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function initHomeFog() {
  const target = document.querySelector<HTMLElement>('[data-home-fog]');
  if (!target) return;

  const fogMedia = window.matchMedia('(min-width: 20rem)');
  type FogEffect = { destroy(): void };
  type FogModules = [typeof import('vanta/src/vanta.fog.js'), typeof import('three')];
  let effect: FogEffect | null = null;
  let modules: Promise<FogModules> | null = null;
  let loadToken = 0;

  const destroy = () => {
    loadToken += 1;
    effect?.destroy();
    effect = null;
  };

  const start = async () => {
    if (!fogMedia.matches || reduceMotion || document.hidden || effect) return;
    const token = ++loadToken;
    modules ??= Promise.all([import('vanta/src/vanta.fog.js'), import('three')]);
    try {
      const [fogModule, THREE] = await modules;
      if (token !== loadToken || !fogMedia.matches || reduceMotion || document.hidden) return;
      effect = fogModule.default({
        el: target,
        THREE,
        mouseControls: false,
        touchControls: false,
        gyroControls: false,
        minHeight: 200,
        minWidth: 200,
        highlightColor: 0x9573d4,
        midtoneColor: 0x807af2,
        lowlightColor: 0xad93fc,
        baseColor: 0x000000,
        blurFactor: 0.64,
        speed: 0.55,
        zoom: 0.3,
        scale: Math.max(1, window.devicePixelRatio / 1.25),
      });
    } catch (error) {
      console.warn('Vanta Fog не запустился, используется статичный фон.', error);
    }
  };

  const sync = () => {
    if (fogMedia.matches && !reduceMotion && !document.hidden) start();
    else destroy();
  };

  fogMedia.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', destroy, { once: true });
  start();
}

function initHomeSignals() {
  const root = document.querySelector<HTMLElement>('[data-home-signals]');
  const signals = Array.from(root?.querySelectorAll<HTMLElement>('[data-home-signal]') ?? []);
  const orb = root?.querySelector<HTMLElement>('[data-voice-orb]');
  if (!root || signals.length === 0) return;

  let cursor = 0;
  let interval = 0;
  let transitionTimer = 0;
  let visible = true;

  const show = (index: number) => {
    signals.forEach((signal, signalIndex) => {
      signal.classList.remove('is-leaving');
      signal.classList.toggle('is-active', signalIndex === index);
    });
    window.requestAnimationFrame(() => orb?.dispatchEvent(new CustomEvent('voice-orb-pulse')));
  };

  const showNext = () => {
    const current = signals[cursor];
    const next = (cursor + 1) % signals.length;
    current.classList.remove('is-active');
    current.classList.add('is-leaving');
    window.clearTimeout(transitionTimer);
    transitionTimer = window.setTimeout(() => {
      current.classList.remove('is-leaving');
      cursor = next;
      window.requestAnimationFrame(() => show(cursor));
    }, 420);
  };

  const start = () => {
    if (reduceMotion || interval || !visible) return;
    interval = window.setInterval(showNext, 3400);
  };

  const stop = () => {
    window.clearInterval(interval);
    window.clearTimeout(transitionTimer);
    interval = 0;
    transitionTimer = 0;
  };

  show(cursor);
  if (reduceMotion) return;
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) start(); else stop();
  }, { threshold: .1 });
  observer.observe(root);
  start();
}

function initScenarioSequence() {
  const section = document.querySelector<HTMLElement>('[data-scenario-sequence]');
  if (!section) return;

  const buttons = Array.from(section.querySelectorAll<HTMLButtonElement>('[data-scenario-button]'));
  const panels = Array.from(section.querySelectorAll<HTMLElement>('[data-scenario-panel]'));
  const orb = section.querySelector<HTMLElement>('[data-voice-orb]');
  if (buttons.length === 0 || panels.length === 0) return;

  const compactDial = window.matchMedia('(max-width: 47.999rem)');
  let active = -1;
  let scrollFrame = 0;
  let motionFrame = 0;
  let currentRotation = 0;
  let targetRotation = 0;
  let lastMotionTime = 0;

  const angleStep = () => compactDial.matches ? -30 : 20;

  const renderRotation = (now: number) => {
    motionFrame = 0;
    const elapsed = lastMotionTime ? Math.min(64, now - lastMotionTime) : 16.667;
    lastMotionTime = now;
    const smoothing = 1 - Math.exp(-elapsed / 100);
    currentRotation += (targetRotation - currentRotation) * smoothing;
    if (Math.abs(targetRotation - currentRotation) < .01) currentRotation = targetRotation;
    section.style.setProperty('--scenario-rotation', `${currentRotation.toFixed(3)}deg`);
    section.style.setProperty('--scenario-counter-rotation', `${(-currentRotation).toFixed(3)}deg`);
    if (currentRotation !== targetRotation) motionFrame = window.requestAnimationFrame(renderRotation);
    else lastMotionTime = 0;
  };

  const setRotation = (rotation: number, immediate = false) => {
    targetRotation = rotation;
    if (immediate || reduceMotion) currentRotation = targetRotation;
    if (!motionFrame) motionFrame = window.requestAnimationFrame(renderRotation);
  };

  const setActive = (index: number) => {
    const next = Math.max(0, Math.min(buttons.length - 1, index));
    if (next === active) return;
    active = next;

    buttons.forEach((button, buttonIndex) => {
      const isActive = buttonIndex === active;
      button.toggleAttribute('aria-current', isActive);
      button.classList.toggle('is-active', isActive);
      button.classList.toggle('is-previous', buttonIndex === active - 1);
      button.classList.toggle('is-next', buttonIndex === active + 1);
    });
    panels.forEach((panel, panelIndex) => {
      const isActive = panelIndex === active;
      panel.classList.toggle('is-active', isActive);
      panel.setAttribute('aria-hidden', String(!isActive));
    });
    orb?.dispatchEvent(new CustomEvent('voice-orb-pulse'));
  };

  const updatePanelProgress = (stepProgress: number) => {
    const lastPanelIndex = panels.length - 1;
    const boundedProgress = Math.max(0, Math.min(lastPanelIndex, stepProgress));
    const segmentIndex = Math.min(lastPanelIndex - 1, Math.floor(boundedProgress));
    const segmentProgress = boundedProgress >= lastPanelIndex ? 1 : boundedProgress - segmentIndex;
    const smootherStep = (value: number) => {
      const boundedValue = Math.max(0, Math.min(1, value));
      return boundedValue ** 3 * (boundedValue * (boundedValue * 6 - 15) + 10);
    };

    panels.forEach((panel, panelIndex) => {
      let opacity = 0;

      if (reduceMotion) {
        opacity = panelIndex === Math.round(boundedProgress) ? 1 : 0;
      } else if (boundedProgress >= lastPanelIndex) {
        opacity = panelIndex === lastPanelIndex ? 1 : 0;
      } else if (panelIndex === segmentIndex && segmentProgress < .5) {
        opacity = 1 - smootherStep(segmentProgress * 2);
      } else if (panelIndex === segmentIndex + 1 && segmentProgress >= .5) {
        opacity = smootherStep((segmentProgress - .5) * 2);
      }

      panel.style.setProperty('--scenario-panel-opacity', opacity.toFixed(4));
      panel.classList.toggle('is-visible', opacity > .001);
    });
  };

  const updateFromScroll = () => {
    scrollFrame = 0;
    const bounds = section.getBoundingClientRect();
    const travel = Math.max(1, section.offsetHeight - window.innerHeight);
    const progress = Math.max(0, Math.min(1, -bounds.top / travel));
    const stepProgress = progress * (buttons.length - 1);
    setRotation(-stepProgress * angleStep());
    updatePanelProgress(stepProgress);
    orb?.dispatchEvent(new CustomEvent<number>('voice-orb-variant', { detail: stepProgress }));
    setActive(Math.round(stepProgress));
  };

  const requestUpdate = () => {
    if (scrollFrame) return;
    scrollFrame = window.requestAnimationFrame(updateFromScroll);
  };

  buttons.forEach((button, index) => button.addEventListener('click', () => {
    setActive(index);
    if (reduceMotion) return;
    const sectionTop = window.scrollY + section.getBoundingClientRect().top;
    const travel = Math.max(1, section.offsetHeight - window.innerHeight);
    const target = sectionTop + travel * (index / Math.max(1, buttons.length - 1));
    window.scrollTo({ top: target, behavior: 'smooth' });
  }));

  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', () => {
    requestUpdate();
  }, { passive: true });
  setActive(0);
  requestUpdate();
}

function initPlatformTabs() {
  const root = document.querySelector<HTMLElement>('[data-platform-tabs]');
  if (!root) return;

  const tabs = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-platform-tab]'));
  const panels = Array.from(root.querySelectorAll<HTMLElement>('[data-platform-panel]'));
  const visuals = Array.from(root.querySelectorAll<HTMLElement>('[data-platform-visual]'));
  if (tabs.length === 0 || panels.length === 0) return;

  const staticLayout = window.matchMedia('(max-width: 63.999rem)');
  const rotationDuration = 5000;
  let active = 0;
  let rotationTimer = 0;
  let visible = false;

  const stopRotation = () => {
    window.clearInterval(rotationTimer);
    rotationTimer = 0;
    root.classList.add('is-platform-paused');
  };

  const restartActiveProgress = () => {
    const activeTab = tabs[active];
    if (!activeTab) return;
    activeTab.classList.remove('is-progressing');
    void activeTab.offsetWidth;
    activeTab.classList.add('is-progressing');
  };

  const startRotation = () => {
    stopRotation();
    if (reduceMotion || staticLayout.matches || !visible || document.hidden) return;
    root.classList.remove('is-platform-paused');
    restartActiveProgress();
    rotationTimer = window.setInterval(() => reveal(active + 1), rotationDuration);
  };

  const reveal = (index: number, focus = false) => {
    active = (index + tabs.length) % tabs.length;
    tabs.forEach((tab, tabIndex) => {
      const selected = tabIndex === active;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      tab.classList.toggle('is-complete', tabIndex < active);
      tab.classList.remove('is-progressing');
      if (selected) {
        void tab.offsetWidth;
        tab.classList.add('is-progressing');
      }
      if (selected && focus) tab.focus({ preventScroll: true });
    });
    panels.forEach((panel, panelIndex) => {
      const selected = panelIndex === active;
      panel.classList.toggle('is-active', selected);
      if (staticLayout.matches) panel.removeAttribute('aria-hidden');
      else panel.setAttribute('aria-hidden', String(!selected));
    });
    visuals.forEach((visual, visualIndex) => {
      visual.classList.toggle('is-active', visualIndex === active);
    });
  };

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => {
      reveal(index);
      startRotation();
    });
    tab.addEventListener('keydown', (event) => {
      let target = active;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') target += 1;
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') target -= 1;
      else if (event.key === 'Home') target = 0;
      else if (event.key === 'End') target = tabs.length - 1;
      else return;
      event.preventDefault();
      reveal(target, true);
      startRotation();
    });
  });

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) startRotation();
    else stopRotation();
  }, { threshold: .15 });
  observer.observe(root);

  root.style.setProperty('--platform-step-duration', `${rotationDuration}ms`);
  document.addEventListener('visibilitychange', startRotation);
  staticLayout.addEventListener('change', () => {
    reveal(active);
    startRotation();
  });
  reveal(0);
  startRotation();
}

initHomeFog();
initHomeSignals();
initScenarioSequence();
initPlatformTabs();
