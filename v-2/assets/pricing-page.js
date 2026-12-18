'use strict';

const toggle = document.querySelector('.mobile-menu-toggle');
const menu = document.querySelector('#mobileNav');
const overlay = document.querySelector('#mobileOverlay');
const isOpen = () => menu.classList.contains('active');
function setMenu(open) {
  toggle.classList.toggle('active', open);
  menu.classList.toggle('active', open);
  overlay.classList.toggle('active', open);
  document.body.classList.toggle('menu-open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
toggle.addEventListener('click', () => setMenu(!isOpen()));
overlay.addEventListener('click', () => setMenu(false));
menu.addEventListener('click', event => { if (event.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && isOpen()) { setMenu(false); toggle.focus(); }
});
document.querySelector('#bookTest').addEventListener('click', () => {
  alert('Thank you for your interest! Please contact us via phone or WhatsApp to finalize your Drive Test reservation.');
});

const suburb = document.querySelector('#pageSuburb');
const result = document.querySelector('#areaResult');
const cards = [...document.querySelectorAll('.lesson-rate-card')];

function updateSuburb() {
  const zone = suburb.selectedOptions[0]?.closest('optgroup')?.dataset.zone;
  let match = null;
  for (const card of cards) {
    const active = card.dataset.zone === zone;
    card.classList.toggle('is-match', active);
    card.querySelector('.lesson-match').hidden = !active;
    for (const item of card.querySelectorAll('.lesson-suburbs li')) {
      item.classList.toggle('selected-suburb', active && item.textContent.trim() === suburb.value);
    }
    if (active) match = card;
  }
  if (match) {
    const amount = match.querySelector('.card-price strong').textContent;
    result.textContent = suburb.value + ' · ' + (zone === 'local'
      ? amount + ' per hour' : amount + ' for 90 minutes. 90-minute lessons only.');
  } else if (suburb.value === 'other') {
    result.textContent = 'Call 0417 545 545 to check whether lessons are available in your suburb.';
  } else {
    result.textContent = 'Choose a suburb to see its lesson length and price.';
  }
}
suburb.addEventListener('change', updateSuburb);
addEventListener('pageshow', updateSuburb);
updateSuburb();
