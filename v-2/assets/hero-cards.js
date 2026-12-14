// Reuse the existing viewer and its swipe, arrow and focus handling.
// While the hero is open, follow the cards from left to right.
(() => {
  const cards = [...document.querySelectorAll('#heroTilesRow .hero-card')];
  const cardPhotos = cards.map(card => card.querySelector('img'));
  const galleryPhotos = photos.slice();
  function restoreGallery() {
    photos.splice(0, photos.length, ...galleryPhotos);
  }
  cards.forEach((card, index) => {
    card.addEventListener('click', () => {
      if (photoDialog.open) return;
      openDialog(photoDialog, card);
      photos.splice(0, photos.length, ...cardPhotos);
      photoDialog.addEventListener('close', restoreGallery, {once: true});
      showPhoto(index);
    });
  });
})();
