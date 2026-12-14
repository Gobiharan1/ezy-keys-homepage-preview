'use strict';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const show = element => { element.hidden = false; };
const hide = element => { element.hidden = true; };

$('#footerYear').textContent = new Date().getFullYear();

// Keep the menu usable with touch, keyboard and in-page links.
const header = $('.site-header');
const menu = $('#navigation');
const menuToggle = $('.menu-toggle');
const sections = $$('a:not(.mobile-link)', menu).map(link => [link, $(link.hash)]);
const mobileNav = matchMedia('(max-width: 56.25rem)');
const mobileActions = $('.mobile-actions');
const mainActions = $('.hero-actions');
const bookingSection = $('#book');
const mobile = matchMedia('(max-width: 47.5rem)');
let frame = 0;

function toggleMenu(open) {
  menu.classList.toggle('open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  if (open) $('a', menu).focus({preventScroll: true});
  queueUpdate();
}

menuToggle.addEventListener('click', () => toggleMenu(!menu.classList.contains('open')));
mobileNav.addEventListener('change', () => toggleMenu(false));
document.addEventListener('click', event => {
  if (menu.classList.contains('open') && !menuToggle.contains(event.target)) toggleMenu(false);
});
document.addEventListener('focusin', event => {
  if (menu.classList.contains('open') && !header.contains(event.target)) toggleMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.classList.contains('open')) {
    toggleMenu(false);
    menuToggle.focus();
  }
});

function syncPage() {
  frame = 0;
  const top = header.offsetHeight;
  const mark = top + Math.min(135, innerHeight * .19);
  sections.forEach(([link, section]) => {
    const rect = section.getBoundingClientRect();
    const active = rect.top <= mark && rect.bottom > mark;
    if (active && !link.hasAttribute('aria-current')) link.setAttribute('aria-current', 'location');
    if (!active) link.removeAttribute('aria-current');
  });
  const needsBar = mobile.matches && !menu.classList.contains('open') &&
    mainActions.getBoundingClientRect().bottom < top &&
    bookingSection.getBoundingClientRect().top > innerHeight * .68;
  mobileActions.classList.toggle('visible', needsBar);
}
function queueUpdate() {
  if (!frame) frame = requestAnimationFrame(syncPage);
}
addEventListener('scroll', queueUpdate, {passive: true});
addEventListener('resize', queueUpdate);
addEventListener('load', queueUpdate);
queueUpdate();

// On Safari a tapped button may not take focus. Establish a reliable
// return target before opening each native modal dialog.
const method = $('#methodModal');
function openDialog(dialog, trigger) {
  trigger.focus({preventScroll:true});
  dialog.showModal();
}
$('#openMethodModalBtn').addEventListener('click', event => openDialog(method, event.currentTarget));
$('#modalBookCta').addEventListener('click', () => method.close());
$$('dialog').forEach(dialog => {
  $('.close', dialog).addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
});

const gallery = $('#proofGalleryGrid');
const photoButtons = $$('.show-photo', gallery);
const photos = photoButtons.map(el => $('img', el));
const photoDialog = $('#photoModal');
const enlarged = $('#largePhoto');
const prev = $('#proof [data-action="prev"]');
const next = $('#proof [data-action="next"]');
let photoIndex = 0;
function moveGallery(direction) {
  const distance = photoButtons[1].offsetLeft - photoButtons[0].offsetLeft;
  gallery.scrollBy({left: direction * distance});
}
function syncGallery() {
  const end = gallery.scrollWidth - gallery.clientWidth;
  prev.disabled = gallery.scrollLeft <= 2;
  next.disabled = gallery.scrollLeft >= end - 2;
  $('.controls').hidden = end <= 2;
}
prev.addEventListener('click', () => moveGallery(-1));
next.addEventListener('click', () => moveGallery(1));
gallery.addEventListener('scroll', syncGallery, {passive:true});
new ResizeObserver(syncGallery).observe(gallery);
syncGallery();

function showPhoto(index) {
  photoIndex = (index + photos.length) % photos.length;
  const img = photos[photoIndex];
  enlarged.alt = img.alt;
  enlarged.src = img.src;
  $('#photoStatus').textContent = 'Photo ' + (photoIndex + 1) + ' of ' + photos.length;
  if (!photoDialog.open) openDialog(photoDialog, photoButtons[photoIndex]);
}
photoButtons.forEach((button, index) => button.addEventListener('click', () => showPhoto(index)));
$('[data-action="prev"]', photoDialog).addEventListener('click', () => showPhoto(photoIndex - 1));
$('[data-action="next"]', photoDialog).addEventListener('click', () => showPhoto(photoIndex + 1));
photoDialog.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') showPhoto(photoIndex - 1);
  if (event.key === 'ArrowRight') showPhoto(photoIndex + 1);
});
let touchStart;
enlarged.addEventListener('touchstart', event => {
  touchStart = event.touches.length === 1 ? event.touches[0] : null;
}, {passive: true});
enlarged.addEventListener('touchend', event => {
  if (!touchStart) return;
  const dx = touchStart.clientX - event.changedTouches[0].clientX;
  const dy = touchStart.clientY - event.changedTouches[0].clientY;
  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.6) showPhoto(photoIndex + Math.sign(dx));
  touchStart = null;
}, {passive: true});


// The suburb picker, map, price cards and enquiry share one zone selection.
const picker = $('#suburbRateSelect');
const bookingArea = $('#bookingSuburb');
const pins = $$('.map-place');
const zonePlans = {
  local: {card: $('#cardLocal'), zoneName: 'Local zone', duration: '60 minutes'},
  extended: {card: $('#cardExtended'), zoneName: 'Extended zone', duration: '90 minutes'}
};
for (const plan of Object.values(zonePlans)) {
  plan.price = $('.price strong', plan.card).textContent;
}
const form = $('#bookingForm');
const nameInput = $('#bookingName');
const phoneInput = $('#bookingPhone');
const planSelection = $('#planSelection');
const confirmation = $('#bookingConfirmation');
const message = $('#confirmationSummary');
const draft = $('#whatsappDraft');
const recipient = draft.href;
const statusLine = $('#bookingStatus');
const areaRate = $('#suburbRateText');
const areaLink = $('#zoneLink');
let selected = null;

function editEnquiry() {
  show(form);
  hide(confirmation);
  draft.href = recipient;
  message.textContent = '';
}
function currentZone() {
  return picker.selectedOptions[0]?.dataset.zone;
}
function syncPlan() {
  const zone = currentZone();
  const rate = zonePlans[zone];
  const conflict = rate && selected && selected.zone !== 'test' && zone !== selected.zone;
  planSelection.hidden = !selected;
  $('#selectedPlanNote').textContent = selected?.label || '';
  statusLine.replaceChildren();
  const warning = conflict ? bookingArea.value + ' is in the ' + rate.zoneName.toLowerCase() + '. Choose a matching lesson or another suburb.' : '';
  bookingArea.setCustomValidity(warning);
  if (conflict) bookingArea.setAttribute('aria-invalid', 'true');
  else bookingArea.removeAttribute('aria-invalid');
  if (conflict) {
    statusLine.textContent = warning;
    const switchBtn = document.createElement('button');
    switchBtn.type = 'button';
    switchBtn.className = 'text-link';
    switchBtn.textContent = 'Switch to ' + rate.duration + ' for ' + rate.price;
    switchBtn.addEventListener('click', () => {
      choose(rate.card);
      bookingArea.focus({preventScroll:true});
    });
    statusLine.append(switchBtn);
  } else if (rate && !selected) {
    statusLine.textContent = rate.zoneName + ' · ' + rate.duration + ' · ' + rate.price + ' preview rate';
  } else if (selected) {
    statusLine.textContent = 'Preview price. Confirm the current rate when you enquire.';
  }
}
function setSuburb(value) {
  if (!confirmation.hidden) editEnquiry();
  picker.value = value;
  bookingArea.value = value;
  const zone = currentZone();
  const rate = zonePlans[zone];
  pins.forEach(pin => pin.setAttribute('aria-pressed', String(pin.dataset.suburb === value)));
  for (const [key, plan] of Object.entries(zonePlans)) {
    plan.card.classList.toggle('matched', key === zone);
    $('.plan-match', plan.card).hidden = key !== zone;
  }
  areaRate.replaceChildren();
  if (rate) {
    areaRate.append(rate.zoneName + ' · ' + rate.duration + ' · ' + rate.price);
    const note = document.createElement('small');
    note.textContent = 'Preview rate. Please confirm the current price with Ezy Keys.';
    areaRate.append(note);
  }
  areaLink.textContent = rate ? 'View ' + rate.zoneName.toLowerCase() + ' pricing' : 'Compare lesson prices';
  areaLink.href = rate ? '#' + rate.card.id : '#pricing';
  $('#zoneChoice span').textContent = rate ? value + ' · Change suburb' : 'Check your lesson zone';
  syncPlan();
}
function choose(card) {
  editEnquiry();
  selected = card ? {zone: card.dataset.zone, label: $('[data-plan]', card).dataset.plan} : null;
  syncPlan();
}
picker.addEventListener('change', () => setSuburb(picker.value));
pins.forEach(pin => pin.addEventListener('click', () => setSuburb(pin.dataset.suburb)));
bookingArea.addEventListener('change', () => setSuburb(bookingArea.value));
bookingArea.setAttribute('aria-describedby','bookingStatus');
$('#clearPlan').addEventListener('click', () => {
  choose(null);
  bookingArea.focus({preventScroll:true});
});
$$('[data-plan]').forEach(button => {
  button.addEventListener('click', () => {
    choose(button.closest('.plan'));
    (mobile.matches ? $('#enquiry') : bookingSection).scrollIntoView({block:'start'});
    if (matchMedia('(pointer: fine)').matches) {
      (bookingArea.value && bookingArea.validity.valid ? nameInput : bookingArea).focus({preventScroll:true});
    }
  });
});
setSuburb(picker.value || bookingArea.value);
addEventListener('pageshow', event => {
  if (event.persisted || picker.value !== bookingArea.value) setSuburb(bookingArea.value || picker.value);
});

// All details stay in this page until the visitor explicitly opens WhatsApp.
nameInput.addEventListener('input', () => nameInput.setCustomValidity(''));
phoneInput.addEventListener('input', () => phoneInput.setCustomValidity(''));
form.addEventListener('submit', event => {
  event.preventDefault();
  const name = nameInput.value.trim();
  const phone = phoneInput.value.trim();
  const digits = phone.replace(/[\s().-]/g, '');
  nameInput.setCustomValidity(name ? '' : 'Please enter your name.');
  phoneInput.setCustomValidity(/^\+?\d{8,15}$/.test(digits) ? '' : 'Enter your mobile number, including the area or country code if needed.');
  if (!form.reportValidity()) return;
  const request = selected ? 'I’m interested in the ' + selected.label + '. Could you confirm the price and availability?' : 'Could you tell me your current lesson prices and availability?';
  message.textContent = 'Hi Ezy Keys, I’m ' + name + ' from ' + bookingArea.value + '. ' + request + ' My mobile number is ' + phone + '.';
  draft.href = recipient + '?text=' + encodeURIComponent(message.textContent);
  hide(form);
  show(confirmation);
  $('h3', confirmation).focus({preventScroll:true});
  $('#enquiry').scrollIntoView({block: mobile.matches ? 'start' : 'nearest'});
});
$('#resetBookingBtn').addEventListener('click', () => {
  editEnquiry();
  nameInput.focus({preventScroll:true});
  $('#enquiry').scrollIntoView({block: mobile.matches ? 'start' : 'nearest'});
});
