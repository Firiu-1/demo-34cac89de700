'use strict';

const filters = [...document.querySelectorAll('.filter')];
const cards = [...document.querySelectorAll('[data-service]')];
const selected = new Set();
const selectedServices = document.querySelector('#selected-services');
const emptySelection = document.querySelector('#empty-selection');
const model = document.querySelector('#car-model');
const date = document.querySelector('#visit-date');
const total = document.querySelector('#total');
const totalLabel = document.querySelector('#total-label');
const telegram = document.querySelector('#telegram-link');
const telegramAddress = 'https://t.me/Firium_pro';
const selectionCount = document.querySelector('#selection-count');
const editLink = document.querySelector('.booking-intro .text-link');
const today = new Date();
const localDate = [today.getFullYear(), String(today.getMonth() + 1).padStart(2, '0'), String(today.getDate()).padStart(2, '0')].join('-');
date.min = localDate;
date.value = '';

const numberFormat = new Intl.NumberFormat('ru-RU');
const currency = value => numberFormat.format(value) + ' ₽';
const hasPrice = card => Boolean(card.dataset.price) && Number.isFinite(Number(card.dataset.price));

function cardPrice(card) {
  if (!hasPrice(card)) return 'Уточняется';
  return currency(Number(card.dataset.price)) + (card.dataset.unit === 'hour' ? '/ч' : '');
}

function selectCategory(category) {
  for (const filter of filters) {
    const active = filter.dataset.category === category;
    filter.setAttribute('aria-pressed', String(active));
    document.getElementById(filter.dataset.category).hidden = !active;
  }
}

function selectedCards() {
  return cards.filter(card => selected.has(card.dataset.service));
}

function renderSelection() {
  const chosen = selectedCards();
  for (const card of cards) {
    const active = selected.has(card.dataset.service);
    const button = card.querySelector('.pick');
    button.setAttribute('aria-pressed', String(active));
    button.setAttribute('aria-label', (active ? 'Убрать услугу «' : 'Выбрать услугу «') + card.dataset.name + '»');
    button.firstChild.nodeValue = active ? 'Выбрано ' : 'Выбрать ';
    button.querySelector('span').textContent = active ? '✓' : '+';
    card.classList.toggle('is-selected', active);
  }

  emptySelection.hidden = chosen.length > 0;
  selectedServices.replaceChildren();

  for (const card of chosen) {
    const row = document.createElement('li');
    const name = document.createElement('span');
    const price = document.createElement('strong');
    const remove = document.createElement('button');

    name.textContent = card.dataset.name;
    price.textContent = cardPrice(card);
    remove.type = 'button';
    remove.className = 'remove-item';
    remove.textContent = '×';
    remove.setAttribute('aria-label', 'Убрать услугу ' + card.dataset.name);
    remove.addEventListener('click', () => {
      const currentIndex = [...selectedServices.children].indexOf(row);
      selected.delete(card.dataset.service);
      renderSelection();
      const next = selectedServices.children[Math.min(currentIndex, selectedServices.children.length - 1)];
      if (next) next.querySelector('button').focus();
      else editLink.focus();
    });
    row.append(name, price, remove);
    selectedServices.append(row);
  }

  const fixedPrices = chosen.filter(card => hasPrice(card) && card.dataset.unit !== 'hour');
  if (fixedPrices.length) {
    const amount = fixedPrices.reduce((sum, card) => sum + Number(card.dataset.price), 0);
    totalLabel.textContent = fixedPrices.length === chosen.length ? 'Ориентировочная сумма' : 'По фиксированным ценам';
    total.textContent = '≈ ' + currency(amount);
  } else if (chosen.length === 1) {
    totalLabel.textContent = chosen[0].dataset.unit === 'hour' ? 'Почасовой тариф' : 'Стоимость';
    total.textContent = cardPrice(chosen[0]);
  } else {
    totalLabel.textContent = 'Выбрано услуг';
    total.textContent = chosen.length;
  }
  selectionCount.textContent = chosen.length;
  updateTelegram(chosen);
}

for (const filter of filters) {
  filter.addEventListener('click', () => selectCategory(filter.dataset.category));
}

for (const card of cards) {
  card.querySelector('.pick').addEventListener('click', () => {
    const id = card.dataset.service;
    if (selected.has(id)) selected.delete(id);
    else selected.add(id);
    renderSelection();
  });
}

function updateTelegram(chosen) {
  const enabled = chosen.length > 0 && date.validity.valid;
  telegram.setAttribute('aria-disabled', String(!enabled));
  if (!enabled) {
    telegram.removeAttribute('href');
    telegram.tabIndex = -1;
    return;
  }

  const lines = [
    'Здравствуйте! Хочу записаться в автосервис «Сфера BMW».',
    '',
    ...chosen.map(card => '• ' + card.dataset.name + ' — ' + cardPrice(card)),
  ];
  if (total.textContent.includes('₽')) lines.push(totalLabel.textContent + ' — ' + total.textContent);
  if (model.value.trim()) lines.push('Автомобиль — ' + model.value.trim());
  if (date.value) lines.push('Желаемая дата — ' + date.value.split('-').reverse().join('.'));
  lines.push('Подскажите, пожалуйста, итоговую стоимость и свободное время.');
  telegram.href = telegramAddress + '?text=' + encodeURIComponent(lines.join('\n'));
  telegram.removeAttribute('tabindex');
}

for (const field of [model, date]) {
  const update = () => updateTelegram(selectedCards());
  field.addEventListener('input', update);
  field.addEventListener('change', update);
}

telegram.addEventListener('click', event => {
  if (!date.reportValidity() || !selected.size) event.preventDefault();
});

renderSelection();

const menuToggle = document.querySelector('.menu-toggle');
const mainNavigation = document.querySelector('#main-navigation');
if (menuToggle && mainNavigation) {
  document.documentElement.classList.add('js-menu-ready');
  const closeMenu = () => {
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Открыть меню');
    mainNavigation.classList.remove('is-open');
  };
  menuToggle.addEventListener('click', () => {
    const open = menuToggle.getAttribute('aria-expanded') !== 'true';
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    mainNavigation.classList.toggle('is-open', open);
  });
  mainNavigation.addEventListener('click', event => { if (event.target.closest('a')) closeMenu(); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') { closeMenu(); menuToggle.focus(); }
  });
  window.matchMedia('(min-width: 831px)').addEventListener('change', event => { if (event.matches) closeMenu(); });
}
