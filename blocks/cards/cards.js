import { createOptimizedPicture } from '../../scripts/aem.js';

/**
 * Returns the card's link if the whole card should be clickable.
 * A card is clickable only when it contains exactly one link and that link is plain:
 * not a button, not formatted (strong/em), not wrapping an image,
 * not a fragment link and not inside a widget.
 * @param {HTMLLIElement} card The card element
 * @returns {HTMLAnchorElement|null} The plain link, or null
 */
function getCardLink(card) {
  const links = [...card.querySelectorAll('a[href]')];
  if (links.length !== 1) return null;
  const [link] = links;
  if (link.classList.contains('button')) return null;
  if (link.closest('strong, em, .widget')) return null;
  if (link.querySelector('img, picture')) return null;
  if (link.getAttribute('href').includes('/fragments/')) return null;
  return link;
}

/**
 * Opens the link target in a new tab without giving it access to this page.
 * @param {HTMLAnchorElement} link The card link
 */
function openInNewTab(link) {
  window.open(link.href, '_blank', 'noopener');
}

/**
 * Makes the whole card activate its link, while the link stays the only focusable element.
 * Clicks on the link itself are left to the browser.
 * @param {HTMLLIElement} card The card element
 * @param {HTMLAnchorElement} link The card link
 */
function makeCardClickable(card, link) {
  card.classList.add('cards-card-linked');

  card.addEventListener('click', (event) => {
    if (event.target.closest('a')) return;
    if (window.getSelection().toString()) return;
    if (event.ctrlKey || event.metaKey || event.shiftKey) {
      openInNewTab(link);
      return;
    }
    link.click();
  });

  card.addEventListener('auxclick', (event) => {
    if (event.button !== 1 || event.target.closest('a')) return;
    openInNewTab(link);
  });
}

export default function decorate(block) {
  /* change to ul, li */
  const ul = document.createElement('ul');
  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    while (row.firstElementChild) li.append(row.firstElementChild);
    [...li.children].forEach((div) => {
      if (div.children.length === 1 && div.querySelector('picture')) div.className = 'cards-card-image';
      else div.className = 'cards-card-body';
    });
    const link = getCardLink(li);
    if (link) makeCardClickable(li, link);
    ul.append(li);
  });
  ul.querySelectorAll('picture > img').forEach((img) => img.closest('picture').replaceWith(createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }])));
  block.replaceChildren(ul);
}
