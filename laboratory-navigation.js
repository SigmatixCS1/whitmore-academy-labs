'use strict';

const laboratorySelector = document.querySelector('[data-laboratory-selector]');

if (laboratorySelector) {
  const harmonicOption = laboratorySelector.querySelector('option[value="Reliqua_The_Composer_Harmonic_Palettes_Rev05.html"]');
  if (harmonicOption) {
    harmonicOption.textContent = harmonicOption.textContent.replace('Rev 005', 'Rev 006');
  }

  laboratorySelector.addEventListener('change', () => {
    if (laboratorySelector.value) {
      window.location.assign(laboratorySelector.value);
    }
  });
}

function initializeTelegramNavigation() {
  const telegramWebApp = window.Telegram?.WebApp;
  if (!telegramWebApp) return;

  if (typeof telegramWebApp.ready === 'function') {
    telegramWebApp.ready();
  }

  if (typeof telegramWebApp.isVersionAtLeast === 'function' && !telegramWebApp.isVersionAtLeast('6.1')) {
    return;
  }

  const backButton = telegramWebApp.BackButton;

  if (document.body.hasAttribute('data-laboratory-portal')) {
    if (typeof backButton?.hide === 'function') {
      backButton.hide();
    }
  } else if (document.querySelector('.lab-navigation') && backButton) {
    if (typeof backButton.show === 'function' && typeof backButton.onClick === 'function') {
      backButton.show();
      backButton.onClick(() => {
        window.location.assign('index.html');
      });
    }
  }
}

if (window.Telegram?.WebApp) {
  initializeTelegramNavigation();
} else {
  const telegramSdk = document.querySelector('script[src="https://telegram.org/js/telegram-web-app.js"]');
  if (telegramSdk) {
    telegramSdk.addEventListener('load', initializeTelegramNavigation, { once: true });
  }
}
