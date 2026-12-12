const numberFormat = new Intl.NumberFormat('ko-KR');
const ratingFormat = new Intl.NumberFormat('ko-KR', {
  minimumFractionDigits: 3,
  maximumFractionDigits: 3,
});

function candidate([constant, score, clear, bell, stars, tsCut, pCut]) {
  const thresholds = [
    [1007500, 1.750, 10000, 0.3],
    [1000000, 1.250, 15000, 0.2],
    [990000, 0.750, 20000, 0.1],
    [970000, 0, 20000 / 0.75, 0],
  ];
  const [base, bonus, interval, rank] = thresholds.find(([min]) => score >= min);
  const marks = score === 1010000 ? 0.4 : clear + bell;
  const ts = constant + bonus + (score - base) / interval + rank + marks;
  const p = constant ** 2 * stars / 1000;
  const delta = (Math.max(0, ts - tsCut) + Math.max(0, p - pCut)) / 50;
  return `TS ${ts.toFixed(3)} · P ${p.toFixed(5)} · 전체 +${delta.toFixed(5)}`;
}

function rewards([battle, technical, finish, cards, boost]) {
  const bs = Math.floor(battle * 6 / 1000000);
  const ts = Math.floor(technical * 3 / 10000) - 270;
  const total = finish + cards + bs + ts;
  return `완주 ${finish} + 카드 ${cards} + BS ${bs} + TS ${ts} = ${total}pt × ${boost} → ${numberFormat.format(total * boost)}pt`;
}

const calculate = {
  candidate, rewards,
  event: ([target, current, perPlay]) =>
    numberFormat.format(Math.ceil(Math.max(0, target - current) / perPlay)) + '판',
  rating: ([technical, platinum]) => ratingFormat.format(technical * 60 / 50 + platinum),
};

for (const tool of document.querySelectorAll('[data-calculation]')) {
  const inputs = [...tool.querySelectorAll('input, select')];
  const result = tool.querySelector('output strong');
  const formula = calculate[tool.dataset.calculation];

  function recalculate() {
    const valid = inputs.map(input => input.validity.valid);
    inputs.forEach((input, index) => input.setAttribute('aria-invalid', String(!valid[index])));
    result.textContent = valid.every(Boolean)
      ? formula(inputs.map(input => Number(input.value)))
      : '입력값 확인';
  }

  tool.addEventListener('input', recalculate);
  recalculate();
  tool.hidden = false;
}

for (const demo of document.querySelectorAll('[data-hands]')) {
  const options = demo.querySelector('fieldset');
  const routes = demo.querySelectorAll('[data-hand]');

  function showHand() {
    const selected = options.querySelector('input:checked').value;
    for (const route of routes) route.hidden = route.dataset.hand !== selected;
  }

  options.addEventListener('change', showHand);
  showHand();
  options.hidden = false;
}
