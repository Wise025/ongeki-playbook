const directory = document.querySelector('#cast-index');
const search = document.querySelector('.cast-search');
const query = document.querySelector('#cast-query');
const clearQuery = document.querySelector('#clear-query');
const searchStatus = document.querySelector('#search-status');

function normalize(value) {
  return value.normalize('NFKC').toLocaleLowerCase('ko').replace(/[^\p{L}\p{N}]/gu, '');
}

const groups = [...directory.children].map(group => ({
  group,
  members: [...group.querySelectorAll('[data-search]')].map(item => ({
    item,
    searchable: normalize(item.dataset.search),
  })),
}));

function filterCast() {
  const terms = query.value.split(/\s+/u).map(normalize).filter(Boolean);
  let count = 0;

  for (const { group, members } of groups) {
    let matches = 0;
    for (const { item, searchable } of members) {
      item.hidden = !terms.every(term => searchable.includes(term));
      if (!item.hidden) matches++;
    }
    group.hidden = matches === 0;
    count += matches;
  }

  clearQuery.hidden = query.value.length === 0;
  searchStatus.textContent = count ? '캐릭터 ' + count + '명' : '검색 결과가 없어요.';
}

query.addEventListener('input', filterCast);
query.addEventListener('search', filterCast);
clearQuery.addEventListener('click', () => {
  query.value = '';
  filterCast();
  query.focus();
});
filterCast();
search.hidden = false;

const contents = document.querySelector('.book-nav details');
const compact = matchMedia('(max-width: 760px)');
const topics = [...contents.querySelectorAll('a')].map(link => ({
  link,
  section: document.getElementById(link.hash.slice(1)),
}));
const summary = contents.querySelector('summary');
contents.dataset.enhanced = '';

function syncContents() {
  contents.open = !compact.matches;
}

compact.addEventListener('change', syncContents);
syncContents();
contents.addEventListener('click', event => {
  if (compact.matches && event.target.closest('a') && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
    contents.open = false;
  }
});
contents.addEventListener('keydown', event => {
  if (compact.matches && event.key === 'Escape' && contents.open) {
    contents.open = false;
    summary.focus();
  }
});

let animationFrame;
let active;
function updateLocation() {
  animationFrame = undefined;
  const line = compact.matches ? 100 : 85;
  const scrolling = document.scrollingElement;
  const atEnd = scrolling.scrollTop > 0 && scrolling.scrollTop + scrolling.clientHeight >= scrolling.scrollHeight - 2;
  const next = atEnd ? topics.at(-1) : topics.findLast(({ section }) => section.getBoundingClientRect().top <= line);

  if (next !== active) {
    active?.link.removeAttribute('aria-current');
    next?.link.setAttribute('aria-current', 'location');
    active = next;
  }
  const label = compact.matches && next ? '목차 · ' + next.link.textContent.trim() : '목차';
  if (summary.textContent !== label) summary.textContent = label;
}

function scheduleLocation() {
  animationFrame ??= requestAnimationFrame(updateLocation);
}

window.addEventListener('scroll', scheduleLocation, { passive: true });
window.addEventListener('resize', scheduleLocation);
window.addEventListener('pageshow', scheduleLocation);
window.addEventListener('hashchange', scheduleLocation);
query.addEventListener('input', scheduleLocation);
clearQuery.addEventListener('click', scheduleLocation);
scheduleLocation();

const viewer = document.querySelector('.art-viewer');
const viewerTitle = viewer.querySelector('h2');
const viewerImage = viewer.querySelector('img');
const viewerSource = viewer.querySelector('.art-viewer-source');
const viewerMissing = viewer.querySelector('.art-viewer-missing');
let activeArt;

document.addEventListener('click', event => {
  const link = event.target.closest('.art-link');
  if (!link || typeof viewer.showModal !== 'function' || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

  event.preventDefault();
  activeArt = link;
  viewerTitle.textContent = link.dataset.caption;
  viewerSource.href = link.dataset.source;
  viewerImage.alt = link.querySelector('img').alt;
  viewerImage.hidden = false;
  viewerMissing.hidden = true;
  viewerImage.src = link.href;
  viewer.showModal();
});

viewerImage.addEventListener('error', () => {
  if (!viewer.open) return;
  viewerImage.hidden = true;
  viewerMissing.hidden = false;
});

viewer.addEventListener('close', () => {
  viewerImage.removeAttribute('src');
  activeArt?.focus({ preventScroll: true });
  activeArt = undefined;
});
