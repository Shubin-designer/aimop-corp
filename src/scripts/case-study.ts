const caseReduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function initCaseFog() {
  const target = document.querySelector<HTMLElement>('[data-case-fog]');
  if (!target || caseReduceMotion) return;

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
    if (document.hidden || effect) return;
    const token = ++loadToken;
    modules ??= Promise.all([import('vanta/src/vanta.fog.js'), import('three')]);

    try {
      const [fogModule, THREE] = await modules;
      if (token !== loadToken || document.hidden) return;

      effect = fogModule.default({
        el: target,
        THREE,
        mouseControls: false,
        touchControls: false,
        gyroControls: false,
        minHeight: 200,
        minWidth: 200,
        highlightColor: 0x6955e3,
        midtoneColor: 0xffffff,
        lowlightColor: 0xbbb6ed,
        baseColor: 0xfbfbfd,
        blurFactor: 0.5,
        speed: 0.55,
        zoom: 0.3,
        scale: Math.max(1, window.devicePixelRatio / 1.25),
      });
    } catch (error) {
      console.warn('Vanta Fog не запустился, используется статичный фон.', error);
    }
  };

  const sync = () => {
    if (document.hidden) destroy();
    else start();
  };

  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', destroy, { once: true });
  start();
}

initCaseFog();
