'use strict';

const laboratorySelector = document.querySelector('[data-laboratory-selector]');

if (laboratorySelector) {
  laboratorySelector.addEventListener('change', () => {
    if (laboratorySelector.value) {
      window.location.assign(laboratorySelector.value);
    }
  });
}

const telegramWebApp = window.Telegram?.WebApp;

if (telegramWebApp) {
  if (typeof telegramWebApp.ready === 'function') {
    telegramWebApp.ready();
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
