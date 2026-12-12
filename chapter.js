const numberFormat = new Intl.NumberFormat('ko-KR');
const ratingFormat = new Intl.NumberFormat('ko-KR', {
  minimumFractionDigits: 3,
  maximumFractionDigits: 3,
});

const calculate = {
  event: ([target, current, perPlay]) =>
    numberFormat.format(Math.ceil(Math.max(0, target - current) / perPlay)) + '판',
  rating: ([technical, platinum]) => ratingFormat.format(technical * 60 / 50 + platinum),
};

for (const tool of document.querySelectorAll('[data-calculation]')) {
  const inputs = [...tool.querySelectorAll('input')];
  const result = tool.querySelector('output strong');
  const formula = calculate[tool.dataset.calculation];

  function recalculate() {
    const valid = inputs.map(input => input.validity.valid);
    inputs.forEach((input, index) => input.setAttribute('aria-invalid', String(!valid[index])));
    result.textContent = valid.every(Boolean)
      ? formula(inputs.map(input => input.valueAsNumber))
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
