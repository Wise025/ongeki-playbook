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
      "어두운 바깥 영역 사이에 밝은 필드가 있습니다. " + label);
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

    function polygon(points, fill, stroke, lineWidth = 1) {
      ctx.beginPath();
      for (const [i, point] of points.entries()) {
        if (i === 0) ctx.moveTo(point[0], point[1]);
        else ctx.lineTo(point[0], point[1]);
      }
      ctx.closePath();
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      if (stroke) {
        ctx.lineWidth = lineWidth;
        ctx.strokeStyle = stroke;
        ctx.stroke();
      }
    }

    function line(x1, y1, x2, y2, stroke, lineWidth = 1) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.lineWidth = lineWidth;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }

    const sky = ctx.createRadialGradient(w * .49, h * .18, 0, w * .49, h * .45, w * .67);
    sky.addColorStop(0, "#44245a");
    sky.addColorStop(.56, "#221730");
    sky.addColorStop(1, "#120e1d");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Perspective grid, field edges, and the colored lanes.
    const horizon = h * .105;
    const bottom = h * 1.05;
    const judgement = h * (scene === "intro" ? .79 : .76);
    const center = w * .5;
    const fieldWidth = (y) => w * (.125 + .64 * (y - horizon) / (bottom - horizon));
    const laneX = (position, y) => center + position * fieldWidth(y);
    const laneTop = [.09, .27, .5, .73, .91];
    const floor = ctx.createLinearGradient(0, horizon, 0, bottom);
    floor.addColorStop(0, "#34244c");
    floor.addColorStop(1, "#211c39");
    polygon([[laneX(-.5, horizon), horizon], [laneX(.5, horizon), horizon],
      [laneX(.5, bottom), bottom], [laneX(-.5, bottom), bottom]], floor, "#c17bc195");

    if (scene === "intro") {
      for (let i = 0; i < laneTop.length - 1; i++) {
        const start = laneTop[i] - .5;
        const end = laneTop[i + 1] - .5;
        const tint = ["#6e27465c", "#4f884348", "#3b609778", "#6c3d805e"][i];
        polygon([[laneX(start, horizon), horizon], [laneX(end, horizon), horizon],
          [laneX(end, bottom), bottom], [laneX(start, bottom), bottom]], tint);
      }
    }

    for (let i = -8; i <= 8; i++) {
      line(center + i * w * .022, horizon, center + i * w * .117, bottom, "#9576ae35");
    }
    for (const step of [.03, .09, .18, .3, .44, .6, .78, .98]) {
      const y = horizon + step * (bottom - horizon);
      line(0, y, w, y, "#ba8fc025");
    }

    line(laneX(-.5, horizon), horizon, laneX(-.5, bottom), bottom, "#e47fc1a0", 1.4);
    line(laneX(.5, horizon), horizon, laneX(.5, bottom), bottom, "#e47fc1a0", 1.4);
    ctx.save();
    ctx.shadowColor = colors.aqua;
    ctx.shadowBlur = 12;
    line(laneX(-.5, judgement), judgement, laneX(.5, judgement), judgement, colors.aqua, 2.1);
    ctx.restore();

    const notes = {
      intro: [
        [-.22, .27, "red"], [.19, .34, "blue"], [-.01, .43, "green"],
        [-.21, .55, "red"], [.19, .64, "blue"], [-.02, .73, "green"],
        [.48, .62, "pink"], [-.48, .47, "pink"], [.3, .49, "yellow"],
      ],
      lever: [],
      side: [[-.48, .76, "pink", "L"], [-.04, .76, "green", "G"]],
      phrase: beat === 1 ? [[.28, .76, "yellow"]]
        : beat === 2 ? [[-.11, .76, "green", "G"]]
        : [[-.48, .76, "pink", "L"], [.14, .76, "blue", "B"]],
    };

    for (const [position, depth, color, label] of notes[scene]) {
      const y = h * depth;
      const x = laneX(position, y);
      const highlight = colors[color];
      const width = fieldWidth(y) * (color === "pink" ? .19 : .21);
      const height = Math.max(6, depth * h * .048);
      ctx.save();
      ctx.shadowColor = highlight;
      ctx.shadowBlur = Math.max(5, depth * 21);

      if (color === "yellow") {
        const radius = Math.max(7, Math.min(w, h) * depth * .055);
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fillStyle = "#b68346";
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = highlight;
        ctx.stroke();
        ctx.fillStyle = colors.white;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = "800 " + radius * 1.35 + "px sans-serif";
        ctx.fillText("♪", x, y);
      } else {
        const shift = height * .53;
        const noteGradient = ctx.createLinearGradient(0, y - height, 0, y + height);
        noteGradient.addColorStop(0, highlight);
        noteGradient.addColorStop(.5, highlight + "aa");
        noteGradient.addColorStop(1, highlight + "41");
        polygon([[x - width / 2 + shift, y - height / 2], [x + width / 2, y - height / 2],
          [x + width / 2 - shift, y + height / 2], [x - width / 2, y + height / 2]],
        noteGradient, highlight, 1.1);
        if (label) {
          ctx.shadowBlur = 0;
          ctx.fillStyle = "#241735";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.font = "800 " + Math.max(9, height * .82) + "px monospace";
          ctx.fillText(label, x, y);
        }
      }
      ctx.restore();
    }

    const playerY = judgement + h * .094;
    const playerPosition = scene === "lever" ? lever * .36 : scene === "phrase" ? .28 : .01;
    const playerX = laneX(playerPosition, playerY);
    const marker = Math.max(8, Math.min(w, h) * .036);

    if (scene === "lever") {
      const start = laneX(-.36, playerY);
      const end = laneX(.36, playerY);
      ctx.setLineDash([4, 5]);
      line(start, playerY, end, playerY, "#dca8e787", 1.2);
      ctx.setLineDash([]);
      for (const x of [start, end]) line(x, playerY - 4, x, playerY + 4, "#dca8e7", 1.6);
    }

    ctx.save();
    ctx.shadowColor = colors.aqua;
    ctx.shadowBlur = 15;
    polygon([[playerX, playerY - marker], [playerX + marker, playerY],
      [playerX, playerY + marker], [playerX - marker, playerY]],
    colors.white, colors.aqua, 1.4);
    ctx.restore();
    polygon([[playerX, playerY - marker * .46], [playerX + marker * .48, playerY + marker * .25],
      [playerX, playerY + marker * .08], [playerX - marker * .48, playerY + marker * .25]], "#7d477d");

    const fade = ctx.createLinearGradient(0, 0, 0, h * .32);
    fade.addColorStop(0, "#171121");
    fade.addColorStop(1, "#17112100");
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, w, h * .32);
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
