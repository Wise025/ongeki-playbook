const panel = document.querySelector('#comparison');
const summary = document.querySelector('#summary');
const rows = [...document.querySelectorAll('.song-row')];
const fields = [...panel.querySelectorAll('input, select')];

// Re:Fresh Act.2. Combine score and rank bonuses before adding clear marks.
function scoreBonus(score) {
  if (score >= 1007500) return 1.750 + (score - 1007500) / 10000 + 0.300;
  return 1.250 + (score - 1000000) / 15000 + 0.200;
}

function compare() {
  const valid = fields.every(field => field.validity.valid);
  for (const field of fields) {
    field.setAttribute('aria-invalid', String(!field.validity.valid));
  }
  const {tsCut, pCut, score, mark, stars} = Object.fromEntries(
    fields.map(field => [field.name, Number(field.value)])
  );
  let tsCount = 0;
  let pCount = 0;
  for (const row of rows) {
    const constant = Number(row.dataset.constant);
    const ts = constant + scoreBonus(score) + mark;
    const p = constant ** 2 * stars / 1000;
    const [tsLabel, pLabel] = row.querySelectorAll('.song-values b');
    tsLabel.textContent = ts.toFixed(3);
    pLabel.textContent = p.toFixed(3);
    const gain = row.querySelector('.song-gain');
    gain.hidden = !valid;
    if (!valid) continue;

    // Compare before rounding for display. Equal cutoffs must not count as gains.
    const tsDiff = Math.max(0, ts - tsCut);
    const pDiff = Math.max(0, p - pCut);
    const earnsTS = tsDiff > 1e-9;
    const earnsP = pDiff > 1e-9;
    if (earnsTS) tsCount++;
    if (earnsP) pCount++;
    const source = [earnsTS && 'TS', earnsP && 'P'].filter(Boolean).join(' + ');
    const delta = (tsDiff + pDiff) / 50;
    const display = delta < 0.000005 ? '0.00001 미만' : delta.toFixed(5);
    gain.textContent = source ? source + '  +' + display : '상승 없음';
    gain.classList.toggle('positive', Boolean(source));
  }
  summary.textContent = valid
    ? '베스트 상승 ' + tsCount + '곡 · P 상승 ' + pCount + '곡'
    : '두 컷에 유효한 숫자를 입력해 주세요.';
}

panel.addEventListener('input', compare);
panel.querySelector('#restore').addEventListener('click', () => {
  for (const field of fields) {
    if (field.tagName === 'SELECT') {
      field.selectedIndex = Math.max(0, [...field.options].findIndex(option => option.defaultSelected));
    } else {
      field.value = field.defaultValue;
    }
  }
  compare();
});
compare();
panel.hidden = false;
