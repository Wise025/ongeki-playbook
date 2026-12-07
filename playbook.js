(() => {
  "use strict";

  const slides = Array.from(document.querySelectorAll(".slide"));
  const previous = document.querySelector("#previous");
  const next = document.querySelector("#next");
  const slideNumber = document.querySelector("#slide-number");
  const slideTotal = document.querySelector("#slide-total");
  const progress = document.querySelector("#progress-track");
  const contents = document.querySelector("#contents");
  const contentsList = document.querySelector("#contents-list");
  let active = -1;
  let lever = 0;
  let beat = 1;

  const colors = {
    red: "#ff839c",
    green: "#a0f3a0",
    blue: "#80c6ff",
    pink: "#ffa0d8",
    aqua: "#b5f8f1",
    yellow: "#ffda81",
    white: "#fff7ff",
    orange: "#ffb66c",
  };
  const beatDescriptions = [
    "오른쪽 벨을 받도록 레버를 움직입니다.",
    "캐릭터를 필드 안에 두고 초록 버튼을 누릅니다.",
    "왼쪽 SIDE와 파랑 버튼을 같은 박에 누릅니다.",
  ];

  function numberLabel(n) {
    return String(n).padStart(2, "0");
  }

  const contentsLinks = slides.map((slide, index) => {
    const item = document.createElement("li");
    const link = document.createElement("a");
    const number = document.createElement("span");
    link.href = "#" + slide.id;
    number.textContent = numberLabel(index + 1);
    link.append(number, document.createTextNode(slide.dataset.title));
    item.append(link);
    contentsList.append(item);
    return link;
  });

  function showSlide(index, moveFocus = true) {
    if (index === active || index < 0 || index >= slides.length) return;

    active = index;
    slides.forEach((slide, i) => {
      slide.hidden = i !== index;
      if (i === index) contentsLinks[i].setAttribute("aria-current", "location");
      else contentsLinks[i].removeAttribute("aria-current");
    });

    previous.disabled = index === 0;
    next.disabled = index === slides.length - 1;
    slideNumber.textContent = numberLabel(index + 1);
    progress.setAttribute("aria-valuenow", String(index + 1));
    progress.firstElementChild.style.width = ((index + 1) / slides.length) * 100 + "%";
    document.title = slides[index].dataset.title + " · 온게키 플레이북";
    if (moveFocus) {
      slides[index].querySelector("h1, h2").focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
    redrawVisible();
  }

  function indexFromHash(hash) {
    return slides.findIndex((slide) => "#" + slide.id === hash);
  }

  function navigate(index) {
    if (index === active || index < 0 || index >= slides.length) return;
    history.pushState(null, "", "#" + slides[index].id);
    showSlide(index);
  }

  function readLocation(moveFocus) {
    const index = indexFromHash(location.hash);
    if (index >= 0 || !location.hash) showSlide(Math.max(0, index), moveFocus);
  }

  previous.addEventListener("click", () => navigate(active - 1));
  next.addEventListener("click", () => navigate(active + 1));
  document.querySelector("#open-contents").addEventListener("click", () => {
    contents.showModal();
    contentsLinks[active].focus();
  });
  document.querySelector("#close-contents").addEventListener("click", () => contents.close());

  document.addEventListener("click", (event) => {
    const link = event.target.closest("a[href^='#']");
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const index = indexFromHash(link.getAttribute("href"));
    if (index < 0) return;
    event.preventDefault();
    if (contents.open) contents.close();
    navigate(index);
  });

  document.addEventListener("keydown", (event) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || contents.open) return;
    if (event.target.closest("input, textarea, select, [contenteditable], .segmented")) return;

    switch (event.key) {
      case "ArrowLeft":
        event.preventDefault();
        navigate(active - 1);
        break;
      case "ArrowRight":
        event.preventDefault();
        navigate(active + 1);
        break;
    }
  });

  window.addEventListener("popstate", () => readLocation(true));
  window.addEventListener("hashchange", () => readLocation(true));

  function bindChoices(attribute, select) {
    const buttons = document.querySelectorAll("[" + attribute + "]");
    for (const button of buttons) {
      button.addEventListener("click", () => {
        for (const choice of buttons) choice.setAttribute("aria-pressed", String(choice === button));
        select(Number(button.getAttribute(attribute)));
        redrawVisible();
      });
    }
  }

  bindChoices("data-lever", (value) => {
    lever = value;
    const direction = value < 0 ? "왼쪽" : "오른쪽";
    const label = value ? "캐릭터가 필드 " + direction + " 가장자리로 이동했습니다." : "캐릭터가 필드 안에 있습니다.";
    document.querySelector("#lever-status").textContent = label;
    document.querySelector("[data-scene='lever']").setAttribute("aria-label",
      "필드 경계 안에서 좌우로 움직이는 캐릭터 위치. " + label);
  });
  bindChoices("data-beat", (value) => {
    beat = value;
    const label = beatDescriptions[beat - 1];
    document.querySelector("#beat-status").textContent = label;
    document.querySelector("[data-scene='phrase']").setAttribute("aria-label", beat + "박. " + label);
  });

  // Use normalized coordinates so the same teaching diagrams work at every size.
  function drawScene(canvas) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * ratio);
    canvas.height = Math.round(rect.height * ratio);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const scene = canvas.dataset.scene;
    const w = rect.width;
    const h = rect.height;
    ctx.scale(ratio, ratio);

    function line(x1, y1, x2, y2, stroke, width = 1) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.lineWidth = width;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }

    function box(x, y, width, height, radius, fill, stroke) {
      ctx.beginPath();
      ctx.roundRect(x, y, width, height, radius);
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    function dot(x, y, radius, fill, stroke) {
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    function label(text, x, y, color = colors.white, align = "left", fontSize = Math.max(10, Math.min(15, w * .028))) {
      ctx.fillStyle = color;
      ctx.font = "700 " + fontSize + "px Pretendard, 'Noto Sans CJK KR', 'Noto Sans KR', sans-serif";
      ctx.textAlign = align;
      ctx.textBaseline = "middle";
      ctx.fillText(text, x, y);
    }

    const left = w * .20;
    const right = w * .685;
    const center = (left + right) * .5;
    const fieldWidth = right - left;
    const top = h * .115;
    const bottom = h * .928;
    const judgement = h * .705;
    const playerY = h * .823;
    const laneX = (position) => center + position * fieldWidth;
    const railGap = Math.max(5, w * .015);

    ctx.fillStyle = "#191427";
    ctx.fillRect(0, 0, w, h);
    for (let y = top; y < bottom; y += Math.max(18, h * .116)) {
      line(w * .075, y, w * .93, y, "#2c233b");
    }

    // This is a flattened teaching diagram. Lanes and the horizontal movement area
    // are separate guides so note position never looks like a lever position.
    box(left, top, fieldWidth, bottom - top, 7, "#110f20", "#554563");
    for (const side of [left - railGap * 2, right + railGap]) {
      box(side, top, railGap, judgement - top, 3, "#2f203a", "#664b72");
    }

    if (scene !== "lever") {
      const lanes = [[-.27, "red"], [0, "green"], [.27, "blue"]];
      for (const [position, color] of lanes) {
        const x = laneX(position);
        line(x, top + 8, x, judgement, colors[color] + "66", 1.6);
      }
    }

    ctx.fillStyle = "#27233d";
    ctx.fillRect(left + 1, judgement + 1, fieldWidth - 2, bottom - judgement - 8);
    line(left + 1, judgement, right - 1, judgement, colors.orange, 2.4);

    const examples = {
      intro: [
        [-.27, .255, "red", "R"], [0, .395, "green", "G"], [.27, .53, "blue", "B"],
        [-.5, .54, "pink", "L"], [.5, .355, "pink", "R"], [.23, .235, "yellow"],
      ],
      lever: [],
      side: [[-.5, .705, "pink", "L"], [0, .705, "green", "G"]],
      phrase: beat === 1 ? [[.27, .705, "yellow"]]
        : beat === 2 ? [[0, .705, "green", "G"]]
        : [[-.5, .705, "pink", "L"], [.27, .705, "blue", "B"]],
    };

    for (const [position, depth, color, letter] of examples[scene]) {
      const outer = color === "pink";
      const x = laneX(position) + (outer ? Math.sign(position) * railGap * 1.45 : 0);
      const y = h * depth;
      const highlight = colors[color];
      if (color === "yellow") {
        const radius = Math.max(9, Math.min(w, h) * .045);
        dot(x, y, radius, "#423527", highlight);
        label("♪", x, y, highlight, "center", radius * 1.33);
      } else {
        const width = Math.max(18, fieldWidth * (outer ? .15 : .20));
        const height = Math.max(13, Math.min(20, h * .063));
        box(x - width / 2, y - height / 2, width, height, 3, highlight, highlight);
        label(letter, x, y, "#201628", "center", Math.max(9, height * .7));
      }
    }

    const playerPosition = scene === "lever" ? lever * .36 : scene === "phrase" ? .27 : 0;
    const playerX = laneX(playerPosition);
    const marker = Math.max(8, Math.min(16, h * .039));
    line(left + fieldWidth * .14, playerY, right - fieldWidth * .14, playerY, "#857595", 1.2);
    if (scene === "lever") {
      for (const x of [laneX(-.36), center, laneX(.36)]) {
        line(x, playerY - 4, x, playerY + 4, "#b4a4bc", 1.25);
      }
    }
    line(playerX, judgement + 3, playerX, playerY - marker, "#ead8f3", 1);
    dot(playerX, playerY, marker, "#322440", colors.white);
    dot(playerX, playerY, marker * .33, colors.white);

    // Labels sit outside the field, at the same height as the marks they explain.
    const guides = [[judgement, "판정선", colors.orange], [playerY, "캐릭터", colors.white]];
    if (scene === "intro") guides.unshift([h * .355, "SIDE", colors.pink]);
    if (scene === "lever") guides.unshift([h * .31, "필드 경계", colors.aqua]);
    for (const [y, name, color] of guides) {
      const start = right + (name === "SIDE" ? railGap * 2.5 : railGap);
      const end = w * .757;
      line(start, y, end, y, color + "9a");
      label(name, end + Math.max(6, w * .013), y, color);
    }
    if (scene === "intro") {
      label("노트 진행", w * .074, h * .242, "#c9bbd3");
      const x = w * .112;
      const y = h * .49;
      line(x, h * .30, x, y, "#92859e", 1.2);
      line(x, y, x - 4, y - 5, "#92859e", 1.2);
      line(x, y, x + 4, y - 5, "#92859e", 1.2);
    }
    if (scene === "side" || (scene === "phrase" && beat === 3)) {
      const x = left - railGap * 1.45;
      const y = judgement - h * .105;
      label("왼쪽 SIDE", x, y, colors.pink, "center");
      line(x, y + 9, x, judgement - 10, colors.pink + "9a");
    }
  }

  function redrawVisible() {
    if (active < 0) return;
    for (const canvas of slides[active].querySelectorAll("canvas")) drawScene(canvas);
  }

  slideTotal.textContent = numberLabel(slides.length);
  progress.setAttribute("aria-valuemax", String(slides.length));
  document.documentElement.classList.add("enhanced");
  showSlide(Math.max(0, indexFromHash(location.hash)), false);
  window.addEventListener("resize", redrawVisible);
  window.addEventListener("beforeprint", () => {
    for (const canvas of document.querySelectorAll("canvas")) drawScene(canvas);
  });
  window.addEventListener("afterprint", redrawVisible);
})();
