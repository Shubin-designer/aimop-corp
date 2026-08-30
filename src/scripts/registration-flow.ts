import { bindRussianTypography } from '../lib/russian-typography';
import './focus-modality';

const root = document.querySelector<HTMLElement>('[data-registration-page]');

if (root) {
  const steps = Array.from(root.querySelectorAll<HTMLElement>('[data-registration-step]'));
  const desktopFogMedia = window.matchMedia('(min-width: 80rem)');
  const reducedMotionMedia = window.matchMedia('(prefers-reduced-motion: reduce)');
  const phonePattern = /^\+7 \(\d{3}\) \d{3}-\d{2}-\d{2}$/;
  const commonPasswords = new Set(['password', 'password123', 'qwerty123456', '123456789012', 'admin12345678']);

  type FogEffect = { destroy(): void };
  type FogModules = [typeof import('vanta/src/vanta.fog.js'), typeof import('three')];

  let accountType = '';
  let countdownTimer = 0;
  let countdownSeconds = 42;
  let fogEffect: FogEffect | null = null;
  let fogLoadToken = 0;
  let fogModules: Promise<FogModules> | null = null;
  let conversationIndex = 0;
  let conversationRotation = 0;
  let conversationTimer = 0;
  let conversationTransitioning = false;
  const conversationPhaseTimers: number[] = [];

  const stepByName = (name: string) => steps.find((step) => step.dataset.registrationStep === name);

  const initReturnLink = () => {
    const link = root.querySelector<HTMLAnchorElement>('[data-registration-return]');
    const label = link?.querySelector<HTMLElement>('[data-registration-return-label]');
    if (!link || !label || !document.referrer) return;

    try {
      const previousUrl = new URL(document.referrer);
      const cameFromThisSite = previousUrl.origin === window.location.origin && previousUrl.pathname !== window.location.pathname;
      if (!cameFromThisSite) return;
      link.href = `${previousUrl.pathname}${previousUrl.search}${previousUrl.hash}`;
      label.textContent = previousUrl.pathname === '/'
        ? 'На главную'
        : previousUrl.pathname === '/login' || previousUrl.pathname === '/login/'
          ? 'К странице входа'
          : 'Вернуться на сайт';
    } catch {
      // При некорректном referrer остаётся безопасная ссылка на главную.
    }
  };

  const applyTypography = () => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const textNodes: Text[] = [];
    while (walker.nextNode()) {
      const node = walker.currentNode as Text;
      if (!node.parentElement?.closest('script, style, textarea, input, option, [data-no-typography]')) {
        node.data = bindRussianTypography(node.data);
        textNodes.push(node);
      }
    }

    const trailingPreposition = /(^|[\s(«„“"—–-])((?:а|без|бы|в|во|для|до|же|за|и|из|или|к|ко|ли|на|над|не|ни|но|о|об|обо|от|по|под|при|с|со|у))\s+$/iu;
    const flowSelector = 'p, li, h1, h2, h3, h4, h5, h6, small, label, button, figcaption, blockquote';

    for (let index = 0; index < textNodes.length; index += 1) {
      const node = textNodes[index];
      if (!trailingPreposition.test(node.data)) continue;
      const flow = node.parentElement?.closest(flowSelector) ?? node.parentElement;

      for (let nextIndex = index + 1; nextIndex < textNodes.length; nextIndex += 1) {
        const nextNode = textNodes[nextIndex];
        const nextFlow = nextNode.parentElement?.closest(flowSelector) ?? nextNode.parentElement;
        if (nextFlow !== flow) break;
        if (!/\S/u.test(nextNode.data)) continue;
        node.data = node.data.replace(trailingPreposition, '$1$2\u00a0');
        nextNode.data = nextNode.data.replace(/^\s+/u, '');
        break;
      }
    }
  };

  const phoneMaskTemplate = '+7 (___) ___-__-__';
  const phoneMaskSlots = [4, 5, 6, 9, 10, 11, 13, 14, 16, 17] as const;

  const extractPhoneDigits = (rawValue: string) => {
    let digits = rawValue.replace(/\D/g, '');
    const hasExplicitPrefix = /^\s*\+7/u.test(rawValue);
    if (hasExplicitPrefix && digits.startsWith('7')) digits = digits.slice(1);
    else if (digits.length > 10 && (digits.startsWith('7') || digits.startsWith('8'))) digits = digits.slice(1);
    return digits.slice(0, phoneMaskSlots.length);
  };

  const renderPhoneMask = (digits: string) => {
    const characters = Array.from(phoneMaskTemplate);
    Array.from(digits.slice(0, phoneMaskSlots.length)).forEach((digit, index) => {
      characters[phoneMaskSlots[index]] = digit;
    });
    return characters.join('');
  };

  const phoneSlotIndexAtCaret = (caret: number) => {
    const index = phoneMaskSlots.findIndex((position) => position >= caret);
    return index === -1 ? phoneMaskSlots.length : index;
  };

  const setPhoneMaskState = (phone: HTMLInputElement, digits: string, caretIndex = digits.length) => {
    const normalized = digits.replace(/\D/g, '').slice(0, phoneMaskSlots.length);
    phone.dataset.phoneDigits = normalized;
    phone.value = renderPhoneMask(normalized);
    phone.classList.toggle('has-phone-digits', normalized.length > 0);
    const boundedIndex = Math.max(0, Math.min(caretIndex, phoneMaskSlots.length));
    const caret = phoneMaskSlots[boundedIndex] ?? phoneMaskTemplate.length;
    phone.setSelectionRange(caret, caret);
  };

  type FieldControl = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

  const clearFieldError = (control: FieldControl) => {
    const field = control.closest<HTMLElement>('.registration-field');
    field?.classList.remove('field--invalid');
    control.setAttribute('aria-invalid', 'false');
    const message = field?.querySelector<HTMLElement>('.field__message');
    if (message) message.textContent = '';
  };

  const setFieldError = (control: FieldControl, text: string) => {
    const field = control.closest<HTMLElement>('.registration-field');
    field?.classList.add('field--invalid');
    control.setAttribute('aria-invalid', 'true');
    const message = field?.querySelector<HTMLElement>('.field__message');
    if (message) message.textContent = text;
  };

  const stopCountdown = () => {
    if (countdownTimer) window.clearInterval(countdownTimer);
    countdownTimer = 0;
  };

  const updateCountdown = () => {
    const output = root.querySelector<HTMLElement>('[data-registration-countdown]');
    if (!output) return;
    output.textContent = countdownSeconds > 0
      ? `Запросить звонок через 00:${String(countdownSeconds).padStart(2, '0')}`
      : 'Можно запросить звонок';
  };

  const startCountdown = () => {
    stopCountdown();
    countdownSeconds = 42;
    updateCountdown();
    countdownTimer = window.setInterval(() => {
      countdownSeconds = Math.max(0, countdownSeconds - 1);
      updateCountdown();
      if (countdownSeconds === 0) stopCountdown();
    }, 1000);
  };

  const showStep = (name: string) => {
    root.dataset.registrationCurrentStep = name;

    steps.forEach((step) => {
      const active = step.dataset.registrationStep === name;
      step.hidden = !active;
      step.classList.toggle('is-active', active);
    });

    const footer = root.querySelector<HTMLElement>('[data-registration-footer]');
    const footerMode = name === 'password' ? 'password' : (name === 'phone' || name === 'otp' ? 'phone' : '');
    if (footer) footer.hidden = !footerMode;
    root.querySelectorAll<HTMLElement>('[data-registration-footer-copy]').forEach((copy) => {
      copy.hidden = copy.dataset.registrationFooterCopy !== footerMode;
    });
    const socials = root.querySelector<HTMLElement>('[data-registration-socials]');
    if (socials) socials.hidden = name !== 'phone' && name !== 'otp';
    const businessProgress = root.querySelector<HTMLElement>('[data-registration-business-progress]');
    if (businessProgress) businessProgress.hidden = name !== 'source' || accountType !== 'business';

    if (name === 'otp') startCountdown();
    else stopCountdown();

    window.scrollTo({ top: 0, behavior: reducedMotionMedia.matches ? 'auto' : 'smooth' });
    window.requestAnimationFrame(() => {
      const title = stepByName(name)?.querySelector<HTMLElement>('h2');
      title?.setAttribute('tabindex', '-1');
      title?.focus({ preventScroll: true });
    });
  };

  const destroyFog = () => {
    fogLoadToken += 1;
    fogEffect?.destroy();
    fogEffect = null;
  };

  const initFog = async () => {
    if (!desktopFogMedia.matches || reducedMotionMedia.matches || document.hidden || fogEffect) return;
    const target = root.querySelector<HTMLElement>('[data-registration-fog]');
    if (!target) return;

    const token = ++fogLoadToken;
    fogModules ??= Promise.all([import('vanta/src/vanta.fog.js'), import('three')]);

    try {
      const [fogModule, THREE] = await fogModules;
      if (token !== fogLoadToken || !desktopFogMedia.matches || reducedMotionMedia.matches || document.hidden) return;

      const scale = Math.max(1, window.devicePixelRatio / 1.25);
      fogEffect = fogModule.default({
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
        scale,
      });
    } catch (error) {
      console.warn('Vanta Fog не запустился, используется статичный фон.', error);
    }
  };

  const validateRequiredFields = (form: HTMLFormElement) => {
    const controls = Array.from(form.querySelectorAll<FieldControl>('input:not([type="radio"]), textarea, select'));
    const invalidControls: FieldControl[] = [];

    controls.forEach((control) => {
      clearFieldError(control);
      const value = control.value.trim();
      let error = '';
      if (control instanceof HTMLInputElement && control.type === 'checkbox' && control.required && !control.checked) error = 'Подтвердите согласие';
      else if (control.required && !value) error = 'Заполните поле';
      if (!error && control.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) error = 'Введите корректный email';
      if (!error && control.name === 'inn' && !/^(?:\d{10}|\d{12})$/.test(value)) error = 'ИНН должен содержать 10 или 12 цифр';
      if (error) {
        setFieldError(control, error);
        invalidControls.push(control);
      }
    });

    invalidControls[0]?.focus();
    return invalidControls.length === 0;
  };

  const validateRadioGroup = (form: HTMLFormElement, name: string, message: string) => {
    const selected = form.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`);
    const error = form.querySelector<HTMLElement>('[data-group-error]');
    if (error) error.textContent = selected ? '' : message;
    if (!selected) form.querySelector<HTMLInputElement>(`input[name="${name}"]`)?.focus();
    return selected;
  };

  const passwordState = (password: string) => {
    const length = password.length >= 12;
    const complexity = /\d/.test(password) && /[A-ZА-ЯЁ]/u.test(password) && /[^\p{L}\d\s]/u.test(password);
    const common = password.length > 0 && !commonPasswords.has(password.toLowerCase());
    return { length, complexity, common, valid: length && complexity && common };
  };

  const updatePasswordRules = () => {
    const form = stepByName('password');
    const input = form?.querySelector<HTMLInputElement>('input[name="password"]');
    if (!form || !input) return;
    const state = passwordState(input.value);

    Object.entries(state).forEach(([rule, valid]) => {
      if (rule !== 'valid') form.querySelector<HTMLElement>(`[data-password-rule="${rule}"]`)?.classList.toggle('is-valid', valid);
    });

    const score = Number(state.length) + Number(state.complexity) + Number(state.common);
    const strength = form.querySelector<HTMLElement>('[data-password-strength]');
    if (strength) {
      const level = input.value ? (score === 3 ? 'high' : score === 2 ? 'medium' : 'low') : 'empty';
      const label = { empty: '—', low: 'низкая', medium: 'средняя', high: 'высокая' }[level];
      strength.dataset.strength = level;
      strength.textContent = `Надёжность пароля: ${label}`;
    }
  };

  const closeDropdown = (dropdown: HTMLElement, restoreFocus = false) => {
    const trigger = dropdown.querySelector<HTMLButtonElement>('[data-registration-select-trigger]');
    const options = dropdown.querySelector<HTMLElement>('[data-registration-select-options]');
    dropdown.classList.remove('is-open');
    trigger?.setAttribute('aria-expanded', 'false');
    if (options) options.hidden = true;
    if (restoreFocus) trigger?.focus();
  };

  const openDropdown = (dropdown: HTMLElement) => {
    root.querySelectorAll<HTMLElement>('[data-registration-select].is-open').forEach((opened) => {
      if (opened !== dropdown) closeDropdown(opened);
    });
    const trigger = dropdown.querySelector<HTMLButtonElement>('[data-registration-select-trigger]');
    const options = dropdown.querySelector<HTMLElement>('[data-registration-select-options]');
    dropdown.classList.add('is-open');
    trigger?.setAttribute('aria-expanded', 'true');
    if (options) options.hidden = false;
    dropdown.querySelector<HTMLButtonElement>('[data-registration-select-option].is-selected')?.focus();
  };

  const selectDropdownOption = (option: HTMLButtonElement) => {
    const dropdown = option.closest<HTMLElement>('[data-registration-select]');
    if (!dropdown) return;
    const input = dropdown.querySelector<HTMLInputElement>('[data-registration-select-input]');
    const output = dropdown.querySelector<HTMLElement>('[data-registration-select-value]');
    const value = option.dataset.registrationSelectOption ?? '';
    if (input) input.value = value;
    if (output) output.textContent = option.textContent?.trim() ?? '';
    dropdown.querySelectorAll<HTMLButtonElement>('[data-registration-select-option]').forEach((item) => {
      const selected = item === option;
      item.classList.toggle('is-selected', selected);
      item.setAttribute('aria-selected', String(selected));
    });
    closeDropdown(dropdown, true);
  };

  const syncSourceOtherField = (control: HTMLInputElement) => {
    const form = control.closest<HTMLFormElement>('form[data-registration-step="source"]');
    const field = form?.querySelector<HTMLElement>('[data-source-other-field]');
    const input = field?.querySelector<HTMLInputElement>('input[name="sourceOther"]');
    if (!field || !input) return;
    const visible = control.value === 'other' && control.checked;
    field.hidden = !visible;
    input.required = visible;
    if (!visible) clearFieldError(input);
    else window.requestAnimationFrame(() => input.focus({ preventScroll: true }));
  };

  root.addEventListener('click', (event) => {
    const selectOption = (event.target as Element).closest<HTMLButtonElement>('[data-registration-select-option]');
    if (selectOption) {
      selectDropdownOption(selectOption);
      return;
    }

    const selectTrigger = (event.target as Element).closest<HTMLButtonElement>('[data-registration-select-trigger]');
    if (selectTrigger) {
      const dropdown = selectTrigger.closest<HTMLElement>('[data-registration-select]');
      if (dropdown) dropdown.classList.contains('is-open') ? closeDropdown(dropdown) : openDropdown(dropdown);
      return;
    }

    const backButton = (event.target as Element).closest<HTMLElement>('[data-registration-back]');
    if (backButton?.dataset.registrationBack) {
      showStep(backButton.dataset.registrationBack);
      return;
    }

    if ((event.target as Element).closest('[data-registration-back-dynamic]')) {
      const currentStep = (event.target as Element).closest<HTMLElement>('[data-registration-step]')?.dataset.registrationStep;
      showStep(currentStep === 'source' && accountType === 'business' ? 'workspace' : accountType === 'business' ? 'business' : 'account');
      return;
    }

    const skipButton = (event.target as Element).closest<HTMLElement>('[data-registration-skip]');
    if (skipButton?.dataset.registrationSkip) {
      showStep(skipButton.dataset.registrationSkip);
      return;
    }

  });

  root.addEventListener('input', (event) => {
    const control = event.target;
    if (!(control instanceof HTMLInputElement || control instanceof HTMLTextAreaElement)) return;
    if (control instanceof HTMLInputElement && (control.name === 'otp' || control.name === 'inn')) control.value = control.value.replace(/\D/g, '');
    if (control instanceof HTMLInputElement && control.name === 'password') updatePasswordRules();
    if (control.getAttribute('aria-invalid') === 'true') clearFieldError(control);
    if (control instanceof HTMLInputElement && control.type === 'radio') {
      const error = control.closest('form')?.querySelector<HTMLElement>('[data-group-error]');
      if (error) error.textContent = '';
      if (control.name === 'source') syncSourceOtherField(control);
    }
  });

  root.querySelectorAll<HTMLInputElement>('[data-phone-mask]').forEach((phone) => {
    const initialDigits = extractPhoneDigits(phone.value);
    phone.dataset.phoneDigits = initialDigits;
    phone.classList.toggle('has-phone-digits', initialDigits.length > 0);

    phone.addEventListener('focus', () => {
      const digits = phone.dataset.phoneDigits ?? extractPhoneDigits(phone.value);
      setPhoneMaskState(phone, digits, digits.length);
    });

    phone.addEventListener('pointerup', () => {
      window.requestAnimationFrame(() => {
        const digits = phone.dataset.phoneDigits ?? '';
        const requestedIndex = phoneSlotIndexAtCaret(phone.selectionStart ?? phoneMaskSlots[0]);
        const caretIndex = Math.min(requestedIndex, digits.length);
        const caret = phoneMaskSlots[caretIndex] ?? phoneMaskTemplate.length;
        phone.setSelectionRange(caret, caret);
      });
    });

    phone.addEventListener('beforeinput', (event) => {
      const inputEvent = event as InputEvent;
      const digits = Array.from(phone.dataset.phoneDigits ?? '');
      const selectionStart = phone.selectionStart ?? phoneMaskSlots[digits.length] ?? phoneMaskTemplate.length;
      const selectionEnd = phone.selectionEnd ?? selectionStart;
      let startIndex = phoneSlotIndexAtCaret(selectionStart);
      const endIndex = phoneSlotIndexAtCaret(selectionEnd);

      if (selectionEnd > selectionStart) digits.splice(startIndex, Math.max(0, endIndex - startIndex));

      if (inputEvent.inputType.startsWith('insert')) {
        const incoming = (inputEvent.data ?? '').replace(/\D/g, '');
        if (!incoming) {
          event.preventDefault();
          return;
        }
        event.preventDefault();
        Array.from(incoming).forEach((digit) => {
          if (startIndex >= phoneMaskSlots.length) return;
          if (startIndex < digits.length) digits[startIndex] = digit;
          else digits.push(digit);
          startIndex += 1;
        });
        setPhoneMaskState(phone, digits.join(''), startIndex);
      } else if (inputEvent.inputType === 'deleteContentBackward') {
        event.preventDefault();
        if (selectionEnd === selectionStart && startIndex > 0) startIndex -= 1;
        if (startIndex < digits.length) digits.splice(startIndex, 1);
        setPhoneMaskState(phone, digits.join(''), startIndex);
      } else if (inputEvent.inputType === 'deleteContentForward') {
        event.preventDefault();
        if (startIndex < digits.length) digits.splice(startIndex, 1);
        setPhoneMaskState(phone, digits.join(''), startIndex);
      }

      if (phone.getAttribute('aria-invalid') === 'true') clearFieldError(phone);
    });

    phone.addEventListener('paste', (event) => {
      event.preventDefault();
      const pastedDigits = extractPhoneDigits(event.clipboardData?.getData('text') ?? '');
      setPhoneMaskState(phone, pastedDigits, pastedDigits.length);
      if (phone.getAttribute('aria-invalid') === 'true') clearFieldError(phone);
    });

    phone.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight' && event.key !== 'Home' && event.key !== 'End') return;
      event.preventDefault();
      const digits = phone.dataset.phoneDigits ?? '';
      const currentIndex = phoneSlotIndexAtCaret(phone.selectionStart ?? phoneMaskSlots[digits.length]);
      const nextIndex = event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? digits.length
          : Math.max(0, Math.min(digits.length, currentIndex + (event.key === 'ArrowRight' ? 1 : -1)));
      const caret = phoneMaskSlots[nextIndex] ?? phoneMaskTemplate.length;
      phone.setSelectionRange(caret, caret);
    });

    phone.addEventListener('input', () => {
      const digits = extractPhoneDigits(phone.value);
      setPhoneMaskState(phone, digits, digits.length);
      if (phone.getAttribute('aria-invalid') === 'true') clearFieldError(phone);
    });

    phone.addEventListener('blur', () => {
      const digits = phone.dataset.phoneDigits ?? '';
      if (!digits) {
        phone.value = '';
        phone.classList.remove('has-phone-digits');
      } else {
        phone.value = renderPhoneMask(digits);
      }
    });
  });

  root.addEventListener('keydown', (event) => {
    const target = event.target as HTMLElement;
    const dropdown = target.closest<HTMLElement>('[data-registration-select]');
    if (!dropdown) return;
    const trigger = target.closest<HTMLElement>('[data-registration-select-trigger]');
    const option = target.closest<HTMLButtonElement>('[data-registration-select-option]');
    const options = Array.from(dropdown.querySelectorAll<HTMLButtonElement>('[data-registration-select-option]'));

    if (trigger && (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      openDropdown(dropdown);
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      closeDropdown(dropdown, true);
      return;
    }
    if (!option || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp' && event.key !== 'Enter' && event.key !== ' ')) return;
    event.preventDefault();
    if (event.key === 'Enter' || event.key === ' ') {
      selectDropdownOption(option);
      return;
    }
    const currentIndex = options.indexOf(option);
    const offset = event.key === 'ArrowDown' ? 1 : -1;
    options[(currentIndex + offset + options.length) % options.length]?.focus();
  });

  document.addEventListener('pointerdown', (event) => {
    root.querySelectorAll<HTMLElement>('[data-registration-select].is-open').forEach((dropdown) => {
      if (!dropdown.contains(event.target as Node)) closeDropdown(dropdown);
    });
  });

  root.querySelectorAll<HTMLButtonElement>('[data-password-toggle]').forEach((button) => {
    button.addEventListener('click', () => {
      const input = button.parentElement?.querySelector<HTMLInputElement>('input');
      if (!input) return;
      const visible = input.type === 'text';
      input.type = visible ? 'password' : 'text';
      button.setAttribute('aria-label', visible ? 'Показать пароль' : 'Скрыть пароль');
    });
  });

  root.querySelectorAll<HTMLFormElement>('form[data-registration-step]').forEach((form) => {
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const name = form.dataset.registrationStep;

      if (name === 'phone') {
        const phone = form.elements.namedItem('phone') as HTMLInputElement;
        clearFieldError(phone);
        const digits = phone.dataset.phoneDigits ?? extractPhoneDigits(phone.value);
        phone.value = renderPhoneMask(digits);
        if (digits.length !== phoneMaskSlots.length || !phonePattern.test(phone.value)) {
          setFieldError(phone, digits ? 'Введите номер полностью' : 'Введите номер телефона');
          phone.focus();
          return;
        }
        const phoneLabel = phone.value.replaceAll(' ', '\u00a0');
        root.querySelectorAll<HTMLElement>('[data-registration-phone]').forEach((output) => { output.textContent = phoneLabel; });
        showStep('otp');
        return;
      }

      if (name === 'login') {
        const identifier = form.elements.namedItem('identifier') as HTMLInputElement;
        const password = form.elements.namedItem('loginPassword') as HTMLInputElement;
        clearFieldError(identifier);
        clearFieldError(password);
        const value = identifier.value.trim();
        const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
        const isPhone = value.replace(/\D/g, '').length >= 10;
        if (!value || (!isEmail && !isPhone)) {
          setFieldError(identifier, value ? 'Введите корректный логин' : 'Введите логин');
          identifier.focus();
          return;
        }
        if (!password.value) {
          setFieldError(password, 'Введите пароль');
          password.focus();
          return;
        }
        window.location.assign('/');
        return;
      }

      if (name === 'otp') {
        const otp = form.elements.namedItem('otp') as HTMLInputElement;
        clearFieldError(otp);
        if (!/^\d{6}$/.test(otp.value)) {
          setFieldError(otp, 'Введите шестизначный код');
          otp.focus();
          return;
        }
        showStep('password');
        return;
      }

      if (name === 'password') {
        const password = form.elements.namedItem('password') as HTMLInputElement;
        const repeat = form.elements.namedItem('passwordRepeat') as HTMLInputElement;
        clearFieldError(password);
        clearFieldError(repeat);
        if (!passwordState(password.value).valid) {
          setFieldError(password, 'Пароль не соответствует требованиям');
          password.focus();
          return;
        }
        if (password.value !== repeat.value) {
          setFieldError(repeat, 'Пароли не совпадают');
          repeat.focus();
          return;
        }
        showStep('account');
        return;
      }

      if (name === 'account') {
        const selected = validateRadioGroup(form, 'accountType', 'Выберите тип аккаунта');
        if (!selected) return;
        accountType = selected.value;
        root.dataset.registrationAccountType = accountType;
        showStep(accountType === 'business' ? 'business' : 'source');
        return;
      }

      if (name === 'business') {
        if (validateRequiredFields(form)) showStep('workspace');
        return;
      }

      if (name === 'workspace') {
        const fieldsValid = validateRequiredFields(form);
        const useCase = validateRadioGroup(form, 'useCase', 'Выберите сценарий использования');
        if (fieldsValid && useCase) showStep('source');
        return;
      }

      if (name === 'source') {
        const selected = validateRadioGroup(form, 'source', 'Выберите один из вариантов');
        if (!selected) return;
        if (selected.value === 'other' && !validateRequiredFields(form)) return;
        window.location.assign('/login');
        return;
      }
    });
  });

  const conversationDrum = root.querySelector<HTMLElement>('[data-registration-drum]');
  const conversationPanels = Array.from(root.querySelectorAll<HTMLElement>('[data-registration-drum-panel]'));

  const stopConversations = () => {
    if (conversationTimer) window.clearInterval(conversationTimer);
    conversationTimer = 0;
    conversationPhaseTimers.forEach((timer) => window.clearTimeout(timer));
    conversationPhaseTimers.length = 0;
    conversationTransitioning = false;

    if (conversationDrum) {
      const rotationIndex = ((Math.round(conversationRotation / 90) % conversationPanels.length) + conversationPanels.length) % conversationPanels.length;
      if (rotationIndex !== conversationIndex) conversationRotation += 90;
      conversationDrum.classList.remove('is-repositioning', 'is-entering');
      conversationDrum.style.setProperty('--drum-rotation', `${conversationRotation}deg`);
    }

    conversationPanels.forEach((panel, index) => {
      panel.classList.remove('is-leaving');
      panel.classList.toggle('is-current', index === conversationIndex);
    });
  };

  const advanceConversation = () => {
    if (!conversationDrum || conversationPanels.length < 2 || conversationTransitioning) return;
    conversationTransitioning = true;

    const nextIndex = (conversationIndex + 1) % conversationPanels.length;
    const nextRotation = conversationRotation + 90;
    const currentPanel = conversationPanels[conversationIndex];

    // Сначала текущее сообщение уходит за верхний горизон и растворяется.
    currentPanel?.classList.add('is-leaving');
    currentPanel?.classList.remove('is-current');
    conversationDrum.style.setProperty('--drum-rotation', `${conversationRotation + 60}deg`);

    conversationPhaseTimers.push(window.setTimeout(() => {
      // Средняя часть поворота проходит полностью невидимой — механика барабана не считывается.
      conversationDrum.classList.add('is-repositioning');
      conversationDrum.style.setProperty('--drum-rotation', `${conversationRotation + 30}deg`);
      conversationIndex = nextIndex;
      currentPanel?.classList.remove('is-leaving');
      conversationPanels[conversationIndex]?.classList.add('is-current');

      conversationPhaseTimers.push(window.setTimeout(() => {
        // Новая карточка появляется только на последней, мягкой части движения.
        conversationDrum.classList.remove('is-repositioning');
        conversationDrum.classList.add('is-entering');
        conversationDrum.style.setProperty('--drum-rotation', `${nextRotation}deg`);

        conversationPhaseTimers.push(window.setTimeout(() => {
          conversationRotation = nextRotation;
          conversationDrum.classList.remove('is-entering');
          conversationTransitioning = false;
        }, 1100));
      }, 110));
    }, 540));
  };

  const startConversations = () => {
    if (conversationTimer || !conversationDrum) return;
    conversationTimer = window.setInterval(advanceConversation, 5200);
  };

  const syncVisuals = () => {
    if (desktopFogMedia.matches && !reducedMotionMedia.matches && !document.hidden) void initFog();
    else destroyFog();
    if (desktopFogMedia.matches && !reducedMotionMedia.matches && !document.hidden) startConversations();
    else stopConversations();
  };

  desktopFogMedia.addEventListener('change', syncVisuals);
  reducedMotionMedia.addEventListener('change', syncVisuals);
  document.addEventListener('visibilitychange', syncVisuals);
  window.addEventListener('pagehide', () => {
    destroyFog();
    stopConversations();
  }, { once: true });

  applyTypography();
  initReturnLink();
  window.requestAnimationFrame(syncVisuals);
}
