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
const sections = $$('a[href^="#"]:not(.mobile-link)', menu)
  .map(link => [link, document.getElementById(link.hash.slice(1))])
  .filter(([, section]) => section);
const mobileNav = matchMedia('(max-width: 56.25rem)');
const mobileActions = $('.mobile-actions');
const mainActions = $('.revised-hero');
const bookingSection = $('#book');
const pricingSection = $('#pricing');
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
  const priceBox = pricingSection.getBoundingClientRect();
  const pricingVisible = priceBox.top < innerHeight * .45 && priceBox.bottom > top + 60;
  const needsBar = !pricingVisible && mobile.matches && !menu.classList.contains('open') &&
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

const gallery = $('#proofGalleryGrid');
function trackSlider(track, prev, next, position, onSlideChange) {
  let previous = -1;
  const cards = Array.from(track.children);
  const offset = index => cards[index].offsetLeft - cards[0].offsetLeft;
  function current() {
    return cards.reduce((best, _, i) => Math.abs(offset(i) - track.scrollLeft) < Math.abs(offset(best) - track.scrollLeft) ? i : best, 0);
  }
  function move(direction) {
    const i = current();
    track.scrollTo({left:offset(Math.max(0, Math.min(cards.length - 1, i + direction)))});
  }
  function sync() {
    const end = track.scrollWidth - track.clientWidth;
    prev.disabled = track.scrollLeft <= 2;
    next.disabled = track.scrollLeft >= end - 2;
    if (position) {
      const selected = current();
      if (selected !== previous) {
        if (previous >= 0) onSlideChange?.(cards[previous]);
        previous = selected;
      }
      const first = selected + 1;
      const visible = Math.max(1, Math.round(track.clientWidth / cards[0].getBoundingClientRect().width));
      const last = Math.min(cards.length, first + visible - 1);
      position.textContent = (first === last ? first : first + '–' + last) + ' of ' + cards.length;
    }
    else prev.parentElement.hidden = end <= 2;
  }
  prev.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  track.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    move(event.key === 'ArrowLeft' ? -1 : 1);
  });
  track.addEventListener('scroll', sync, {passive:true});
  new ResizeObserver(sync).observe(track);
  sync();
}
trackSlider(gallery, $('#proof [data-action="prev"]'), $('#proof [data-action="next"]'));
const reviewTrack = $('#original-review-cards');
function setReviewExpanded(button, expanded) {
  button.setAttribute('aria-expanded', String(expanded));
  button.closest('figure').classList.toggle('review-expanded', expanded);
  button.firstChild.textContent = expanded ? 'Read less' : 'Read more';
}
for (const button of $$('.review-expand', reviewTrack)) {
  button.addEventListener('click', () => setReviewExpanded(button, button.getAttribute('aria-expanded') !== 'true'));
}
reviewTrack.classList.add('review-disclosure-ready');
trackSlider(reviewTrack, $('#reviewPrev'), $('#reviewNext'), $('#reviewPosition'), previous => {
  if (mobile.matches) setReviewExpanded($('.review-expand', previous), false);
});

// A modal keeps the full test checklist readable without stretching the pricing row.
const testDetails = $('#testDetails');
const showTestDetails = $('#showTestDetails');
showTestDetails.addEventListener('click', () => testDetails.showModal());
$('#closeTestDetails').addEventListener('click', () => testDetails.close());
testDetails.addEventListener('click', event => {
  if (event.target !== testDetails) return;
  const bounds = testDetails.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom) testDetails.close();
});
testDetails.addEventListener('close', () => showTestDetails.focus({preventScroll:true}));

// The enquiry suburb identifies the matching plan.
const bookingArea = $('#bookingSuburb');
const pricingArea = $('#pricingSuburb');
const suburbChips = $$('[data-hero-suburb]');
const finderRate = $('#finderRate');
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
const submitStatus = $('#submitStatus');
const submitButton = $('#submitEnquiry');
const emailEndpoint = form.dataset.enquiryEndpoint.trim();
const statusLine = $('#bookingStatus');
let selected = null;

function editEnquiry() {
  show(form);
  hide(confirmation);
  submitStatus.textContent = '';
}
function currentZone() {
  return bookingArea.selectedOptions[0]?.closest('optgroup')?.dataset.zone;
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
    statusLine.textContent = rate.zoneName + ' · ' + rate.duration + ' · ' + rate.price + (zone === 'extended' ? ' (90-minute lessons only)' : '');
  } else if (selected) {
    statusLine.textContent = 'Please confirm the current rate when you enquire.';
  }
}
function setSuburb(value) {
  if (!confirmation.hidden) editEnquiry();
  bookingArea.value = value;
  pricingArea.value = value;
  for (const chip of suburbChips) {
    chip.setAttribute('aria-pressed', String(chip.dataset.heroSuburb === value));
  }
  const zone = currentZone();
  const rate = zonePlans[zone];
  finderRate.textContent = rate ? rate.zoneName + ' · ' + rate.duration + ' · ' + rate.price + (zone === 'extended' ? ' (90-minute lessons only)' : '') : 'See which lesson applies in your area.';
  for (const [key, plan] of Object.entries(zonePlans)) {
    plan.card.classList.toggle('matched', key === zone);
    $('.plan-match', plan.card).hidden = key !== zone;
  }
  syncPlan();
}
function choose(card) {
  editEnquiry();
  selected = card ? {zone: card.dataset.zone, label: $('[data-plan]', card).dataset.plan} : null;
  syncPlan();
}
for (const chip of suburbChips) {
  chip.addEventListener('click', () => {
    setSuburb(chip.dataset.heroSuburb);
    pricingArea.focus({preventScroll:true});
    pricingSection.scrollIntoView({block:'start'});
  });
}
pricingArea.addEventListener('change', () => setSuburb(pricingArea.value));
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
setSuburb(bookingArea.value);
addEventListener('pageshow', event => {
  if (event.persisted) setSuburb(bookingArea.value);
});

// Send only after an email endpoint has been configured. Never claim success on a failed request.
nameInput.addEventListener('input', () => nameInput.setCustomValidity(''));
phoneInput.addEventListener('input', () => phoneInput.setCustomValidity(''));
let sending = false;
form.addEventListener('submit', async event => {
  event.preventDefault();
  const name = nameInput.value.trim();
  const phone = phoneInput.value.trim();
  const digits = phone.replace(/[\s().-]/g, '');
  nameInput.setCustomValidity(name ? '' : 'Please enter your name.');
  phoneInput.setCustomValidity(/^\+?\d{8,15}$/.test(digits) ? '' : 'Enter your mobile number, including the area or country code if needed.');
  if (!form.reportValidity() || sending) return;
  if (!emailEndpoint) {
    submitStatus.textContent = 'Email delivery isn’t connected in this preview. Nothing was sent.';
    return;
  }
  sending = true;
  submitButton.disabled = true;
  submitButton.textContent = 'Submitting…';
  submitStatus.textContent = 'Submitting your enquiry…';
  const fields = new FormData(form);
  fields.set('name', name);
  fields.set('phone', phone);
  fields.set('lesson', selected?.label || 'General lesson enquiry');
  try {
    const response = await fetch(emailEndpoint, {method:'POST', headers:{'Accept':'application/json'}, body:new URLSearchParams(fields), redirect:'error',signal:AbortSignal.timeout(12000)});
    const result = await response.json();
    if (!response.ok || result.ok !== true) throw new Error('Provider did not confirm acceptance');
    hide(form);
    show(confirmation);
    $('h3', confirmation).focus({preventScroll:true});
  } catch {
    submitStatus.textContent = 'The enquiry could not be confirmed. Try again or call 0417 545 545.';
  } finally {
    sending = false;
    submitButton.disabled = false;
    submitButton.textContent = 'Submit enquiry';
  }
});
$('#resetBookingBtn').addEventListener('click', () => {
  form.reset();
  choose(null);
  setSuburb(bookingArea.value);
  nameInput.focus({preventScroll:true});
});
