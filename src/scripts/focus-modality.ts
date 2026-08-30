const documentRoot = document.documentElement;

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Tab' || event.metaKey || event.altKey || event.ctrlKey) return;
  documentRoot.dataset.focusModality = 'keyboard';
}, true);

document.addEventListener('pointerdown', () => {
  documentRoot.dataset.focusModality = 'pointer';
}, true);
