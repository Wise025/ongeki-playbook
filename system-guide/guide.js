const toc = document.querySelector('.guide-toc');
const toggle = toc.querySelector('.toc-toggle');
const currentLabel = toc.querySelector('.toc-position');
const compactLayout = window.matchMedia('(max-width: 760px)');
const topics = [...toc.querySelectorAll('a')].map(link => ({
  link,
  section: document.getElementById(link.hash.slice(1)),
}));

function setMenuOpen(open) {
  toggle.setAttribute('aria-expanded', String(open));
}

function syncMenuLayout() {
  setMenuOpen(!compactLayout.matches);
}

toggle.addEventListener('click', () => {
  setMenuOpen(toggle.getAttribute('aria-expanded') !== 'true');
});

toc.addEventListener('keydown', event => {
  if (event.key === 'Escape' && compactLayout.matches && toggle.getAttribute('aria-expanded') === 'true') {
    setMenuOpen(false);
    toggle.focus();
  }
});

document.addEventListener('click', event => {
  if (compactLayout.matches && !toc.contains(event.target)) setMenuOpen(false);
});

for (const { link } of topics) {
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (compactLayout.matches) setMenuOpen(false);
  });
}

let frame;
let currentTopic;
function updateCurrentTopic() {
  frame = undefined;
  const readingLine = compactLayout.matches ? 88 : 70;
  const page = document.scrollingElement;
  const atBottom = page.scrollTop > 0 && page.scrollTop + page.clientHeight >= page.scrollHeight - 2;
  const nextTopic = atBottom
    ? topics.at(-1)
    : topics.findLast(({ section }) => section.getBoundingClientRect().top <= readingLine);

  if (currentTopic === nextTopic) return;
  currentTopic?.link.removeAttribute('aria-current');
  nextTopic?.link.setAttribute('aria-current', 'location');
  currentLabel.textContent = nextTopic?.link.textContent ?? '';
  currentTopic = nextTopic;
}

function scheduleTopicUpdate() {
  frame ??= requestAnimationFrame(updateCurrentTopic);
}

compactLayout.addEventListener('change', syncMenuLayout);
window.addEventListener('scroll', scheduleTopicUpdate, { passive: true });
window.addEventListener('resize', scheduleTopicUpdate);
window.addEventListener('pageshow', scheduleTopicUpdate);
syncMenuLayout();
toggle.hidden = false;
scheduleTopicUpdate();

const calculator = document.querySelector('.bell-calculator');
if (calculator) {
  const totalBells = calculator.querySelector('#bell-total');
  const missedBells = calculator.querySelector('#bell-missed');
  const bellLoss = calculator.querySelector('#bell-loss');
  const technicalScore = calculator.querySelector('#bell-score');
  const threshold = calculator.querySelector('#bell-threshold');
  const numberFormat = new Intl.NumberFormat('ko-KR');
  const bellBudget = 60000;
  const maximumScore = 1010000;
  const sssPlus = 1007500;

  function updateBellScore() {
    const validTotal = totalBells.validity.valid;
    missedBells.max = validTotal ? totalBells.value : '';
    const validMissed = missedBells.validity.valid;
    totalBells.setAttribute('aria-invalid', String(!validTotal));
    missedBells.setAttribute('aria-invalid', String(!validMissed));

    if (!validTotal || !validMissed) {
      bellLoss.textContent = '—';
      technicalScore.textContent = '—';
      threshold.dataset.reached = 'false';
      threshold.textContent = validTotal
        ? '놓친 벨은 0개 이상, 전체 벨 이하로 입력하세요.'
        : '전체 벨은 1~9,999개의 정수로 입력하세요.';
      return;
    }

    const loss = Math.round(bellBudget * missedBells.valueAsNumber / totalBells.valueAsNumber);
    const score = maximumScore - loss;
    bellLoss.textContent = numberFormat.format(loss) + '점';
    technicalScore.textContent = numberFormat.format(score) + '점';
    threshold.dataset.reached = String(score >= sssPlus);
    threshold.textContent = score >= sssPlus
      ? 'SSS+ 기준 충족'
      : 'SSS+까지 ' + numberFormat.format(sssPlus - score) + '점 부족';
  }

  calculator.addEventListener('input', updateBellScore);
  updateBellScore();
  calculator.hidden = false;
}
