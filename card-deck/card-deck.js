const picker = document.querySelector('.deck-picker');
const controls = picker.querySelector('.deck-controls');
const combinations = picker.querySelectorAll('.deck-combination');

function showDeck() {
  const opponent = controls.querySelector('[name="opponent"]:checked').value;
  const purpose = controls.querySelector('[name="purpose"]:checked').value;
  for (const combination of combinations) {
    combination.hidden = combination.dataset.opponent !== opponent ||
      combination.dataset.purpose !== purpose;
  }
}

controls.addEventListener('change', showDeck);
document.querySelector('[data-open-od]').addEventListener('click', event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const choice = controls.querySelector('[name="purpose"][value="od"]');
  choice.checked = true;
  showDeck();
  picker.querySelector('h3').focus({ preventScroll: true });
});
showDeck();
controls.hidden = false;

const calculator = document.querySelector('.bp-calculator');
const score = calculator.querySelector('#battle-score');
const best = calculator.querySelector('#battle-best');
const points = calculator.querySelector('#bp-value');
const increase = calculator.querySelector('#bp-change');
const message = calculator.querySelector('#bp-message');
const format = new Intl.NumberFormat('ko-KR');

function readScore(input) {
  const text = input.value.trim();
  const digits = text.replaceAll(',', '');
  const valid = /^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(text) && Number.isSafeInteger(Number(digits));
  input.setAttribute('aria-invalid', String(!valid));
  return valid ? Number(digits) : undefined;
}

function updatePoints() {
  const currentScore = readScore(score);
  const previousBest = readScore(best);
  if (currentScore === undefined || previousBest === undefined) {
    points.textContent = '—';
    increase.textContent = '—';
    message.textContent = '점수를 0 이상의 정수로 입력하세요.';
    return;
  }
  const currentPoints = Math.floor(currentScore / 10000);
  const previousPoints = Math.floor(previousBest / 10000);
  const gain = Math.max(0, currentPoints - previousPoints);
  points.textContent = format.format(currentPoints) + ' BP';
  increase.textContent = format.format(gain) + ' BP';
  if (currentScore <= previousBest) {
    message.textContent = '기존 하이스코어가 유지됩니다.';
  } else if (gain === 0) {
    message.textContent = '하이스코어는 갱신되지만 정수로 환산한 BP는 같습니다.';
  } else {
    message.textContent = '이 곡이 베스트에 이미 포함돼 있다면 BS 기여도가 오릅니다.';
  }
}

calculator.addEventListener('input', updatePoints);
updatePoints();
calculator.hidden = false;
