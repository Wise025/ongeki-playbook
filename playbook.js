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
  let flowFrame = 0;
  let flowOffset = 0;
  const flowButton = document.querySelector("#show-note-flow");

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

    if (flowFrame) stopFlow();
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

  function stopFlow() {
    cancelAnimationFrame(flowFrame);
    flowFrame = 0;
    flowOffset = 0;
    flowButton.setAttribute("aria-pressed", "false");
    flowButton.textContent = "노트 흐름 보기";
  }

  flowButton.addEventListener("click", () => {
    if (flowFrame) {
      stopFlow();
      redrawVisible();
      return;
    }
    const started = performance.now();
    flowButton.setAttribute("aria-pressed", "true");
    flowButton.textContent = "노트 흐름 멈추기";
    function frame(now) {
      flowOffset = (now - started) / 3400;
      redrawVisible();
      flowFrame = requestAnimationFrame(frame);
    }
    flowFrame = requestAnimationFrame(frame);
  });

  // The sample lanes share a depth coordinate with their notes and with the hit line.
  function drawScene(canvas) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(rect.width * ratio);
    const height = Math.round(rect.height * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const scene = canvas.dataset.scene;
    const w = rect.width;
    const h = rect.height;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    function trace(points) {
      ctx.beginPath();
      ctx.moveTo(...points[0]);
      for (const point of points.slice(1)) ctx.lineTo(...point);
    }

    function path(points, stroke, width = 1) {
      trace(points);
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.lineJoin = "round";
      ctx.stroke();
    }

    function shape(points, fill, stroke) {
      trace(points);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1.2;
        ctx.lineJoin = "round";
        ctx.stroke();
      }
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

    function ellipse(x, y, rx, ry, fill, stroke) {
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    function label(text, x, y, color = colors.white, align = "left", size = Math.max(10, Math.min(15, w * .028))) {
      ctx.fillStyle = color;
      ctx.font = "700 " + size + "px Pretendard, 'Noto Sans CJK KR', 'Noto Sans KR', sans-serif";
      ctx.textAlign = align;
      ctx.textBaseline = "middle";
      ctx.fillText(text, x, y);
    }

    const horizon = h * .105;
    const judgement = h * .712;
    const playerY = h * .937;
    const stageBottom = h * .905;
    const lanes = [
      { color: "red", offset: -.29, edge: "#ffd3dd", face: "#bc3155" },
      { color: "green", offset: 0, edge: "#ddffd4", face: "#3b9d68" },
      { color: "blue", offset: .29, edge: "#b7ecff", face: "#307bd1" },
    ];
    const bend = scene === "intro" ? -.075 : 0;
    const trackDepths = [0, .30, .53, .77, 1];
    const trackY = (depth) => horizon + (judgement - horizon) * depth;
    const trackWidth = (depth) => w * (.16 + depth * .46);
    const trackCenter = (depth) => {
      const turn = depth < .30 ? depth / .30 : depth > .77 ? (1 - depth) / .23 : 1;
      return w * (.46 + bend * turn);
    };
    const trackX = (offset, depth) => trackCenter(depth) + offset * trackWidth(depth);
    const rail = (offset) => trackDepths.map((depth) => [trackX(offset, depth), trackY(depth)]);
    const strip = (from, to) => [...rail(from), ...rail(to).reverse()];

    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#201833");
    sky.addColorStop(.7, "#161a32");
    sky.addColorStop(1, "#111329");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width / ratio, height / ratio);

    shape(strip(-.67, -.50), "#22334d");
    shape(strip(.50, .67), "#22334d");
    shape(strip(-.50, .50), "#101328", "#697ba1");
    path(rail(-.62), "#4c82a8", 1.4);
    path(rail(.62), "#4c82a8", 1.4);
    path(rail(-.51), "#9ce7fa", 1.8);
    path(rail(.51), "#9ce7fa", 1.8);

    for (const depth of [.20, .35, .52, .72, .90]) {
      path([[trackX(-.50, depth), trackY(depth)], [trackX(.50, depth), trackY(depth)]], "#283453");
    }
    for (const lane of lanes) {
      path(rail(lane.offset), colors[lane.color] + "b8", Math.max(1.3, w * .003));
    }

    const lowerLeft = w * .108;
    const lowerRight = w * .81;
    shape([[trackX(-.50, 1), judgement], [trackX(.50, 1), judgement],
      [lowerRight, stageBottom], [lowerLeft, stageBottom]], "#253a59", "#536f99");
    path([[trackX(-.50, 1), judgement], [lowerLeft, stageBottom], [lowerRight, stageBottom],
      [trackX(.50, 1), judgement]], "#80c6ed", 1.4);
    const lineLeft = trackX(-.5, 1);
    const lineRight = trackX(.5, 1);
    path([[lineLeft, judgement], [lineRight, judgement]], "#682d45", 5);
    path([[lineLeft, judgement], [lineRight, judgement]], colors.orange, 2.5);

    const examples = {
      intro: [
        ["red", .28], ["blue", .39], ["green", .55], ["red", .68], ["blue", .84],
        ["side-left", .58], ["side-right", .42], ["bell", .17],
      ],
      lever: [],
      side: [["side-left", 1], ["green", 1]],
      phrase: beat === 1 ? [["bell", 1]] : beat === 2 ? [["green", 1]] : [["side-left", 1], ["blue", 1]],
    };

    for (const [kind, at] of examples[scene]) {
      const depth = scene === "intro" && flowFrame ? (at + flowOffset) % 1 : at;
      const y = trackY(depth);
      const scale = trackWidth(depth);
      const lane = lanes.find((entry) => entry.color === kind);
      if (lane) {
        const x = trackX(lane.offset, depth);
        const noteWidth = Math.max(16, scale * .204);
        const noteHeight = Math.max(7, Math.min(17, scale * .068));
        box(x - noteWidth / 2, y - noteHeight / 2, noteWidth, noteHeight, 2.8, lane.face, lane.edge);
        path([[x - noteWidth * .36, y], [x + noteWidth * .36, y]], lane.edge, Math.max(1, noteHeight * .13));
      } else if (kind === "bell") {
        const x = trackX(.31, depth);
        const radius = Math.max(7, Math.min(16, scale * .065));
        ellipse(x, y, radius, radius, "#543723", colors.yellow);
        label("♪", x, y, colors.yellow, "center", radius * 1.36);
      } else {
        const side = kind === "side-right" ? 1 : -1;
        const x = trackX(side * .59, depth);
        const tip = Math.max(5, scale * .043);
        const rise = Math.max(7, scale * .062);
        shape([[x + side * tip, y - rise], [x - side * tip * .18, y - rise * .75],
          [x - side * tip * 1.35, y], [x - side * tip * .18, y + rise * .75],
          [x + side * tip, y + rise]], "#a94e9d", "#ffd2f1");
        path([[x + side * tip * .35, y - rise * .44], [x - side * tip * .47, y],
          [x + side * tip * .35, y + rise * .44]], "#fff2fa", 1.65);
      }
    }

    const offset = scene === "lever" ? lever * .36 : scene === "phrase" ? .27 : .015;
    const playerX = trackX(offset, 1);
    const playerScale = Math.min(w / 495, h / 302);
    if (scene === "lever") {
      path([[trackX(-.36, 1), h * .843], [trackX(.36, 1), h * .843]], "#95aeca", 1.4);
      for (const spot of [-.36, 0, .36]) {
        const x = trackX(spot, 1);
        path([[x, h * .831], [x, h * .855]], "#ceeaff", 1.2);
      }
    }
    path([[playerX, judgement + 4], [playerX, playerY - 52 * playerScale]], "#ffe397a0", 1.4);
    drawPlayer(playerX, playerY, playerScale);

    function drawPlayer(x, y, scale) {
      // A small original silhouette seen from behind, with a readable head, hands and feet.
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      ellipse(0, -2, 26, 6, "#0b1023b8");
      path([[-6, -19], [-10, -6], [-15, -3]], "#e8daf8", 5);
      path([[6, -19], [11, -7], [16, -5]], "#f7e9fc", 5);
      path([[-12, -28], [-19, -21], [-24, -21]], "#f3c5af", 5.5);
      path([[12, -28], [21, -21], [26, -24]], "#f3c5af", 5.5);
      shape([[-10, -30], [-4, -34], [7, -34], [13, -28], [9, -22], [18, -12],
        [6, -13], [0, -10], [-9, -13], [-18, -11], [-10, -23]], "#69c9c1", "#b3fff3");
      shape([[-7, -24], [0, -19], [7, -24], [10, -21], [0, -15], [-10, -21]], "#295d77");
      ellipse(0, -41, 13, 13, "#dbd2fa", "#faf3ff");
      shape([[-13, -42], [-9, -51], [1, -55], [10, -50], [13, -42],
        [12, -34], [6, -29], [-2, -33], [-8, -30], [-13, -36]], "#ada2eb", "#e8e2ff");
      shape([[7, -44], [16, -44], [20, -40], [20, -30], [23, -25], [15, -28], [12, -34], [10, -39]],
        "#9286dc", "#e8e2ff");
      path([[10, -43], [15, -43]], "#f6aede", 2.5);
      path([[-9, -45], [-3, -50], [4, -50]], "#ede5ff", 2.2);
      ctx.restore();
    }

    const labelX = w * .81;
    path([[lineRight + 4, judgement], [labelX - 6, judgement]], "#e4b47a9a");
    label("판정선", labelX, judgement, colors.orange);
    if (scene === "intro" && !flowFrame) {
      const depth = .42;
      const x = trackX(.59, depth) + 9;
      const y = trackY(depth);
      path([[x, y], [labelX - 6, y]], "#f49ed29a");
      label("SIDE", labelX, y, colors.pink);
    }
    if (scene === "lever") {
      const depth = .68;
      const y = trackY(depth);
      path([[trackX(.5, depth) + 3, y], [labelX - 6, y]], "#a0eee69a");
      label("필드 경계", labelX, y, colors.aqua);
    }
    if (scene === "side" || (scene === "phrase" && beat === 3)) {
      const x = trackX(-.59, 1);
      const y = judgement - h * .129;
      label("왼쪽 SIDE", Math.max(x + 8, w * .13), y, colors.pink, "center");
      path([[x, y + 9], [x, judgement - Math.max(9, trackWidth(1) * .063)]], "#ffb2dc9a");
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
