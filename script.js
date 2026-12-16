(() => {
  "use strict";

  const STORE_KEY = "sugarcube-cake-studio-v1";
  const flavors = {
    vanilla: { label: "Vanilla", side: "#e9cda6", bottom: "#c89c72" },
    strawberry: { label: "Strawberry", side: "#ebc1c1", bottom: "#cf929b" },
    matcha: { label: "Pistachio", side: "#c3d0a8", bottom: "#91a47b" },
    chocolate: { label: "Chocolate", side: "#c69b84", bottom: "#97705f" }
  };
  const canvas = document.getElementById("cake-canvas");
  const ctx = canvas.getContext("2d");
  const editor = document.getElementById("editor");
  const shareDialog = document.getElementById("share-dialog");
  const status = document.getElementById("edit-status");
  const recipientActions = document.getElementById("recipient-actions");
  const candleAction = document.getElementById("candle-action");
  const undoButton = document.getElementById("undo");
  const redoButton = document.getElementById("redo");

  let state = {
    version: 1, shape: "round", flavor: "vanilla", frosting: "#f6e8d2", pipingWidth: 7,
    strokes: [], toppings: [], candleCount: 3, candlesLit: false, rotation: 0, name: "", message: ""
  };
  let undoStack = [];
  let redoStack = [];
  let recipientMode = false;
  let activeStroke = null;
  let confetti = [];
  let celebrationUntil = 0;
  let smokeUntil = 0;
  let smokePoints = [];

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function announce(message) {
    status.textContent = message;
  }

  function history() {
    undoStack.push(clone(state));
    if (undoStack.length > 40) undoStack.shift();
    redoStack = [];
    updateHistoryButtons();
  }

  function updateHistoryButtons() {
    undoButton.disabled = undoStack.length === 0;
    redoButton.disabled = redoStack.length === 0;
  }

  function cakeTopPath() {
    const path = new Path2D();
    if (state.shape === "round") {
      path.ellipse(480, 315, 230, 120, 0, 0, Math.PI * 2);
    } else {
      path.moveTo(480, 432);
      path.bezierCurveTo(450, 406, 260, 302, 260, 244);
      path.bezierCurveTo(260, 163, 365, 150, 480, 243);
      path.bezierCurveTo(595, 150, 700, 163, 700, 244);
      path.bezierCurveTo(700, 302, 510, 406, 480, 432);
      path.closePath();
    }
    return path;
  }

  function pointOnCake(x, y) {
    return ctx.isPointInPath(cakeTopPath(), x, y);
  }

  function pointCount() {
    return state.strokes.reduce((total, stroke) => total + stroke.points.length, 0) + (activeStroke ? activeStroke.points.length : 0);
  }

  function hexToRgb(hex) {
    const value = hex.replace("#", "");
    return [parseInt(value.slice(0, 2), 16), parseInt(value.slice(2, 4), 16), parseInt(value.slice(4, 6), 16)];
  }

  function shade(hex, amount) {
    const rgb = hexToRgb(hex).map((value) => Math.max(0, Math.min(255, value + amount)));
    return `rgb(${rgb[0]} ${rgb[1]} ${rgb[2]})`;
  }

  function drawCounter() {
    const gradient = ctx.createLinearGradient(0, 0, 0, 640);
    gradient.addColorStop(0, "#f5eadf");
    gradient.addColorStop(1, "#e9d8c6");
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, 960, 640);
    ctx.strokeStyle = "rgba(173,137,111,.11)"; ctx.lineWidth = 2;
    for (let y = 55; y < 640; y += 67) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.bezierCurveTo(230, y - 9, 650, y + 9, 960, y - 4); ctx.stroke();
    }
    ctx.fillStyle = "rgba(255,255,255,.3)";
    ctx.beginPath(); ctx.ellipse(480, 530, 363, 68, 0, 0, Math.PI * 2); ctx.fill();
    // Piping bag and tiny bowls are baked into the illustration rather than external assets.
    ctx.save(); ctx.translate(150, 365); ctx.rotate(-.64);
    ctx.fillStyle = "#f8f2e7"; ctx.strokeStyle = "#d7c5b2"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-26, -100); ctx.lineTo(26, -100); ctx.lineTo(17, 47); ctx.quadraticCurveTo(0, 63, -17, 47); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#e9b5b6"; ctx.fillRect(-21, -54, 42, 44);
    ctx.fillStyle = "#d0b59b"; ctx.beginPath(); ctx.moveTo(-7, 48); ctx.lineTo(7, 48); ctx.lineTo(3, 74); ctx.lineTo(-3, 74); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#f7f0e2"; ctx.strokeStyle = "#d6c6b3"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(810, 302, 51, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#c1d3b5"; ctx.beginPath(); ctx.ellipse(810, 298, 37, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#f7f0e2"; ctx.beginPath(); ctx.ellipse(826, 370, 43, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#efbfd0"; ctx.beginPath(); ctx.ellipse(826, 366, 31, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#c69d80"; ctx.font = "16px Gaegu, cursive"; ctx.textAlign = "center"; ctx.fillText("made with love", 480, 601);
  }

  function drawStand() {
    ctx.fillStyle = "rgba(97,75,60,.13)";
    ctx.beginPath(); ctx.ellipse(480, 493, 293, 51, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#e9d9c6"; ctx.strokeStyle = "#bda58e"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(480, 461, 287, 60, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#f9f2e8"; ctx.strokeStyle = "#d2bea8"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(480, 447, 266, 49, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#d9c3aa"; ctx.beginPath(); ctx.ellipse(480, 461, 236, 33, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#f3e7d5"; ctx.beginPath(); ctx.ellipse(480, 456, 221, 28, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#c7a98b";
    ctx.beginPath(); ctx.moveTo(425, 480); ctx.lineTo(535, 480); ctx.lineTo(557, 533); ctx.quadraticCurveTo(480, 558, 403, 533); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ead9c4"; ctx.beginPath(); ctx.ellipse(480, 531, 79, 24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#c7a98b"; ctx.lineWidth = 4; ctx.stroke();
  }

  function drawCakeSide() {
    const flavor = flavors[state.flavor] || flavors.vanilla;
    ctx.save();
    ctx.shadowColor = "rgba(99,73,53,.17)"; ctx.shadowBlur = 18; ctx.shadowOffsetY = 9;
    if (state.shape === "round") {
      ctx.fillStyle = flavor.bottom; ctx.beginPath(); ctx.ellipse(480, 372, 226, 120, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = flavor.side; ctx.fillRect(254, 314, 452, 60);
      ctx.beginPath(); ctx.ellipse(480, 314, 226, 120, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      const top = cakeTopPath();
      ctx.fillStyle = flavor.bottom;
      ctx.save(); ctx.translate(0, 64); ctx.fill(top); ctx.restore();
      ctx.fillStyle = flavor.side;
      ctx.beginPath();
      ctx.moveTo(480, 432); ctx.bezierCurveTo(450, 406, 260, 302, 260, 244); ctx.bezierCurveTo(260, 163, 365, 150, 480, 243);
      ctx.bezierCurveTo(595, 150, 700, 163, 700, 244); ctx.bezierCurveTo(700, 302, 510, 406, 480, 432); ctx.closePath(); ctx.fill();
      ctx.fillStyle = shade(state.frosting, -12);
      ctx.beginPath(); ctx.moveTo(480, 431); ctx.bezierCurveTo(449, 406, 262, 304, 262, 244); ctx.bezierCurveTo(262, 170, 367, 159, 480, 247);
      ctx.bezierCurveTo(593, 159, 698, 170, 698, 244); ctx.bezierCurveTo(698, 304, 511, 406, 480, 431); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    const top = cakeTopPath();
    ctx.fillStyle = state.frosting; ctx.fill(top);
    ctx.strokeStyle = "rgba(255,255,255,.65)"; ctx.lineWidth = 5; ctx.stroke(top);
    if (state.shape === "round") {
      ctx.strokeStyle = "rgba(255,255,255,.45)"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(480, 315, 205, 98, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }

  function drawIcing() {
    ctx.save();
    ctx.clip(cakeTopPath());
    for (const stroke of state.strokes) {
      if (!stroke.points || stroke.points.length < 2) continue;
      ctx.strokeStyle = stroke.color; ctx.lineWidth = stroke.width; ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.beginPath(); ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
      for (let i = 1; i < stroke.points.length; i++) ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
      ctx.stroke();
    }
    if (activeStroke && activeStroke.points.length > 1) {
      ctx.strokeStyle = activeStroke.color; ctx.lineWidth = activeStroke.width; ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.beginPath(); ctx.moveTo(activeStroke.points[0].x, activeStroke.points[0].y);
      for (let i = 1; i < activeStroke.points.length; i++) ctx.lineTo(activeStroke.points[i].x, activeStroke.points[i].y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawFruit(x, y, size, index) {
    const berryColors = ["#df7884", "#e7a05f", "#9ebd81", "#c79ab4"];
    const color = berryColors[index % berryColors.length];
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, size, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#6f8e63"; ctx.beginPath(); ctx.ellipse(x - 1, y - size + 2, size * .5, size * .25, -.45, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.beginPath(); ctx.arc(x - size * .3, y - size * .25, size * .18, 0, Math.PI * 2); ctx.fill();
  }

  function drawToppings() {
    ctx.save();
    ctx.clip(cakeTopPath());
    for (const topping of state.toppings) {
      if (topping.type === "berry") drawFruit(topping.x, topping.y, topping.size, topping.variant);
      if (topping.type === "sprinkle") {
        ctx.save(); ctx.translate(topping.x, topping.y); ctx.rotate(topping.rotation);
        ctx.strokeStyle = topping.color; ctx.lineWidth = 4; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(5, 0); ctx.stroke(); ctx.restore();
      }
    }
    ctx.restore();
  }

  function candlePositions() {
    const round = [
      [365, 300], [430, 272], [500, 300], [570, 272],
      [620, 309], [564, 347], [498, 350], [420, 356]
    ];
    const heart = [
      [390, 249], [480, 275], [570, 249], [438, 320],
      [520, 322], [480, 365], [353, 246], [610, 246]
    ];
    return (state.shape === "heart" ? heart : round).slice(0, state.candleCount);
  }

  function drawCandles(now) {
    const colors = ["#9fbea0", "#f0bfce", "#a9c5d8", "#efd180", "#c5abd3"];
    candlePositions().forEach(([x, y], index) => {
      ctx.fillStyle = "rgba(104,79,61,.12)"; ctx.fillRect(x - 7, y + 26, 15, 4);
      ctx.fillStyle = colors[index % colors.length]; ctx.fillRect(x - 5, y, 10, 28);
      ctx.fillStyle = "rgba(255,255,255,.5)"; ctx.fillRect(x - 3, y + 2, 2, 22);
      ctx.strokeStyle = "#6e625a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 6); ctx.stroke();
      if (state.candlesLit) {
        const flicker = Math.sin(now / 83 + index * 1.7) * 2;
        ctx.fillStyle = "#e8a65d"; ctx.beginPath(); ctx.ellipse(x, y - 12, 7 + flicker * .3, 12 + flicker, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fff1bd"; ctx.beginPath(); ctx.ellipse(x, y - 11, 3, 7, 0, 0, Math.PI * 2); ctx.fill();
      }
    });
  }

  function drawConfetti(now) {
    if (now < celebrationUntil) {
      ctx.save();
      for (const piece of confetti) {
        piece.y += piece.speed; piece.x += piece.drift; piece.rotation += .06;
        ctx.save(); ctx.translate(piece.x, piece.y); ctx.rotate(piece.rotation);
        ctx.fillStyle = piece.color; ctx.fillRect(-4, -7, 8, 14); ctx.restore();
      }
      confetti = confetti.filter((piece) => piece.y < 680);
      ctx.restore();
    }
    if (now < smokeUntil) {
      ctx.save(); ctx.fillStyle = "rgba(255,255,255,.58)";
      smokePoints.forEach((point, index) => {
        const rise = (now - (smokeUntil - 1700)) / 18 + index * 7;
        ctx.beginPath(); ctx.arc(point.x + Math.sin(now / 150 + index) * 4, point.y - rise, 3 + index % 3, 0, Math.PI * 2); ctx.fill();
      });
      ctx.restore();
    }
  }

  function drawNameAndMessage() {
    const name = state.name.trim();
    if (name) {
      ctx.fillStyle = "#fff8ef"; ctx.font = "25px Gaegu, cursive"; ctx.textAlign = "center";
      ctx.fillText(`for ${name}`, 480, 518, 270);
    }
    if (state.message.trim()) {
      ctx.fillStyle = "#84736c"; ctx.font = "16px Gaegu, cursive"; ctx.textAlign = "center";
      ctx.fillText(state.message.trim(), 480, 551, 360);
    }
  }

  function draw(now) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawCounter(); drawStand();
    ctx.save(); ctx.translate(480, 315); ctx.rotate(state.rotation * Math.PI / 4); ctx.translate(-480, -315);
    drawCakeSide(); drawIcing(); drawToppings(); drawCandles(now); drawNameAndMessage();
    ctx.restore(); drawConfetti(now);
    requestAnimationFrame(draw);
  }

  function renderReceipt() {
    document.getElementById("receipt-name").textContent = state.name.trim() || "someone sweet";
    document.getElementById("receipt-message").textContent = state.message.trim() || "a little wish, made with love";
    document.getElementById("receipt-flavor").textContent = flavors[state.flavor].label.toUpperCase();
    candleAction.textContent = state.candlesLit ? "Blow out the candles" : "Light the candles";
  }

  function setChoices(selector, valueAttribute, selectedValue) {
    document.querySelectorAll(selector).forEach((button) => {
      const selected = button.dataset[valueAttribute] === selectedValue;
      button.classList.toggle("active", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
  }

  document.querySelectorAll(".shape-choice").forEach((button) => {
    button.addEventListener("click", () => {
      history(); state.shape = button.dataset.shape; setChoices(".shape-choice", "shape", state.shape);
      announce(`${state.shape === "heart" ? "Heart" : "Round"} cake selected.`);
    });
  });
  document.querySelectorAll(".flavor-choice").forEach((button) => {
    button.addEventListener("click", () => {
      history(); state.flavor = button.dataset.flavor; setChoices(".flavor-choice", "flavor", state.flavor);
      announce(`${flavors[state.flavor].label} cake selected.`); renderReceipt();
    });
  });
  document.querySelectorAll(".swatch").forEach((button) => {
    button.addEventListener("click", () => {
      history(); state.frosting = button.dataset.frosting;
      document.querySelectorAll(".swatch").forEach((swatch) => { const selected = swatch === button; swatch.classList.toggle("active", selected); swatch.setAttribute("aria-pressed", String(selected)); });
      announce("Frosting color changed.");
    });
  });
  document.querySelectorAll(".piping-choice").forEach((button) => {
    button.addEventListener("click", () => {
      state.pipingWidth = Number(button.dataset.width);
      setChoices(".piping-choice", "width", button.dataset.width);
    });
  });

  const nameInput = document.getElementById("birthday-name");
  const messageInput = document.getElementById("birthday-message");
  nameInput.addEventListener("input", () => { state.name = nameInput.value.slice(0, 24); renderReceipt(); });
  messageInput.addEventListener("input", () => { state.message = messageInput.value.slice(0, 48); renderReceipt(); });

  document.querySelectorAll(".add-decoration").forEach((button) => {
    button.addEventListener("click", () => {
      if (state.toppings.length >= 50) { announce("The cake is full of little decorations — undo one to make room."); return; }
      history();
      const type = button.dataset.decoration;
      const safePoint = state.shape === "round"
        ? { x: 480 + (Math.random() * 2 - 1) * 155, y: 315 + (Math.random() * 2 - 1) * 62 }
        : { x: 480 + (Math.random() * 2 - 1) * 125, y: 295 + (Math.random() * 2 - 1) * 78 };
      state.toppings.push({
        type, x: safePoint.x, y: safePoint.y, size: type === "berry" ? 9 : 1,
        variant: Math.floor(Math.random() * 4), rotation: Math.random() * Math.PI,
        color: ["#df7884", "#e7a05f", "#9ebd81", "#c79ab4", "#e5c365"][Math.floor(Math.random() * 5)]
      });
      announce(type === "berry" ? "A little fruit on top." : "A handful of colorful sprinkles.");
    });
  });

  document.getElementById("add-candle").addEventListener("click", () => {
    if (state.candleCount >= 8) { announce("Eight candles is quite a celebration already."); return; }
    history(); state.candleCount += 1; announce("One more tiny candle added.");
  });

  document.getElementById("turn-cake").addEventListener("click", () => {
    history(); state.rotation = (state.rotation + 1) % 8;
    announce("The cake stand turns with a little flourish.");
  });

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width * canvas.width;
    const y = (event.clientY - rect.top) / rect.height * canvas.height;
    const angle = -state.rotation * Math.PI / 4;
    const dx = x - 480;
    const dy = y - 315;
    return {
      x: 480 + dx * Math.cos(angle) - dy * Math.sin(angle),
      y: 315 + dx * Math.sin(angle) + dy * Math.cos(angle)
    };
  }

  canvas.addEventListener("pointerdown", (event) => {
    if (recipientMode) {
      const point = canvasPoint(event);
      if (point.y < 400 && point.y > 220) toggleCandles();
      return;
    }
    const point = canvasPoint(event);
    if (!pointOnCake(point.x, point.y)) return;
    if (state.strokes.length >= 100 || pointCount() >= 700) {
      announce("This cake has plenty of icing already. Undo a stroke before adding more.");
      return;
    }
    history();
    activeStroke = { color: shade(state.frosting, -35), width: state.pipingWidth, points: [point] };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!activeStroke) return;
    const point = canvasPoint(event);
    if (pointOnCake(point.x, point.y)) {
      const previous = activeStroke.points[activeStroke.points.length - 1];
      if (previous && Math.hypot(previous.x - point.x, previous.y - point.y) >= 2.5) activeStroke.points.push(point);
      if (pointCount() >= 700) finishStroke();
    } else {
      const previous = activeStroke.points[activeStroke.points.length - 1];
      if (previous && Math.hypot(previous.x - point.x, previous.y - point.y) > 18) finishStroke();
    }
  });
  function finishStroke() {
    if (!activeStroke) return;
    if (activeStroke.points.length > 1) {
      state.strokes.push(activeStroke);
      announce("A little icing, exactly where you wanted it.");
    } else {
      undoStack.pop();
      updateHistoryButtons();
    }
    activeStroke = null;
  }
  canvas.addEventListener("pointerup", finishStroke);
  canvas.addEventListener("pointercancel", finishStroke);

  document.getElementById("undo").addEventListener("click", () => {
    if (!undoStack.length) return;
    redoStack.push(clone(state)); state = undoStack.pop(); renderReceipt();
    nameInput.value = state.name; messageInput.value = state.message;
    setChoices(".shape-choice", "shape", state.shape);
    setChoices(".flavor-choice", "flavor", state.flavor);
    document.querySelectorAll(".swatch").forEach((button) => { const selected = button.dataset.frosting === state.frosting; button.classList.toggle("active", selected); button.setAttribute("aria-pressed", String(selected)); });
    updateHistoryButtons(); announce("One little step undone.");
  });
  document.getElementById("redo").addEventListener("click", () => {
    if (!redoStack.length) return;
    undoStack.push(clone(state)); state = redoStack.pop(); renderReceipt();
    nameInput.value = state.name; messageInput.value = state.message;
    setChoices(".shape-choice", "shape", state.shape);
    setChoices(".flavor-choice", "flavor", state.flavor);
    document.querySelectorAll(".swatch").forEach((button) => { const selected = button.dataset.frosting === state.frosting; button.classList.toggle("active", selected); button.setAttribute("aria-pressed", String(selected)); });
    updateHistoryButtons(); announce("Icing step restored.");
  });

  function toggleCandles() {
    history();
    state.candlesLit = !state.candlesLit;
    if (state.candlesLit) {
      announce("The candle flames are glowing. Make a wish.");
      if (recipientMode) document.getElementById("recipient-note").textContent = "The little candles are glowing just for you.";
    } else {
      smokePoints = candlePositions().map(([x, y]) => ({ x, y: y - 16 }));
      smokeUntil = Date.now() + 1700;
      celebrationUntil = Date.now() + 2400;
      confetti = Array.from({ length: 42 }, () => ({
        x: 260 + Math.random() * 440, y: 180 + Math.random() * 190,
        speed: 1 + Math.random() * 3, drift: Math.random() * 2 - 1,
        rotation: Math.random() * Math.PI, color: ["#e8a5ae", "#b9cddd", "#b7cba8", "#f0d384"][Math.floor(Math.random() * 4)]
      }));
      announce("Wish made! May this year be sweet.");
      if (recipientMode) document.getElementById("recipient-note").textContent = "Wish made! May your year be lovely.";
    }
    renderReceipt();
  }

  candleAction.addEventListener("click", toggleCandles);

  function serialize() {
    return {
      version: 1, shape: state.shape, flavor: state.flavor, frosting: state.frosting,
      pipingWidth: state.pipingWidth, strokes: state.strokes, toppings: state.toppings,
      candleCount: state.candleCount, candlesLit: state.candlesLit, rotation: state.rotation,
      name: state.name, message: state.message
    };
  }

  function encodeShare() {
    const base64 = btoa(unescape(encodeURIComponent(JSON.stringify(serialize()))));
    const encoded = base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
    const url = new URL(location.href);
    url.hash = `cake=${encoded}`;
    return url.href;
  }

  function validateShared(data) {
    if (!data || data.version !== 1 || !["round", "heart"].includes(data.shape) || !flavors[data.flavor]) throw new Error("This cake link isn't recognized.");
    if (typeof data.frosting !== "string" || !/^#[\da-f]{6}$/i.test(data.frosting)) throw new Error("The frosting color is invalid.");
    if (!Array.isArray(data.strokes) || data.strokes.length > 100 || !Array.isArray(data.toppings) || data.toppings.length > 50) throw new Error("This cake has too many decorations to open.");
    const allPoints = data.strokes.reduce((total, stroke) => total + (Array.isArray(stroke && stroke.points) ? stroke.points.length : 0), 0);
    if (allPoints > 700) throw new Error("This cake has too many icing details to open.");
    const strokes = data.strokes.map((stroke) => {
      if (!stroke || !/^rgb\(\d{1,3} \d{1,3} \d{1,3}\)$/.test(stroke.color) || !Array.isArray(stroke.points) || stroke.points.length > 700 || !Number.isFinite(stroke.width)) throw new Error("A piping detail is invalid.");
      const points = stroke.points.map((point) => {
        if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y) || point.x < 0 || point.x > 960 || point.y < 0 || point.y > 640) throw new Error("A cake detail is out of place.");
        return { x: point.x, y: point.y };
      });
      return { color: stroke.color, width: Math.max(1, Math.min(30, stroke.width)), points };
    });
    const toppings = data.toppings.map((item) => {
      if (!item || !["berry", "sprinkle"].includes(item.type) || !Number.isFinite(item.x) || !Number.isFinite(item.y) || item.x < 0 || item.x > 960 || item.y < 0 || item.y > 640) throw new Error("A cake decoration is invalid.");
      return { type: item.type, x: item.x, y: item.y, size: Number.isFinite(item.size) ? Math.min(20, Math.max(1, item.size)) : 8, variant: Number.isInteger(item.variant) ? item.variant % 4 : 0, rotation: Number.isFinite(item.rotation) ? item.rotation : 0, color: typeof item.color === "string" && /^#[\da-f]{6}$/i.test(item.color) ? item.color : "#df7884" };
    });
    return {
      version: 1, shape: data.shape, flavor: data.flavor, frosting: data.frosting,
      pipingWidth: [7, 13, 21].includes(data.pipingWidth) ? data.pipingWidth : 7,
      strokes, toppings, candleCount: Number.isInteger(data.candleCount) ? Math.max(1, Math.min(8, data.candleCount)) : 3,
      candlesLit: Boolean(data.candlesLit), rotation: Number.isInteger(data.rotation) ? ((data.rotation % 8) + 8) % 8 : 0,
      name: typeof data.name === "string" ? data.name.slice(0, 24) : "",
      message: typeof data.message === "string" ? data.message.slice(0, 48) : ""
    };
  }

  document.getElementById("share-open").addEventListener("click", () => {
    document.getElementById("share-status").textContent = "";
    shareDialog.showModal();
  });
  document.getElementById("copy-share").addEventListener("click", async () => {
    const url = encodeShare();
    try { await navigator.clipboard.writeText(url); document.getElementById("share-status").textContent = "Cake link copied — send it with a little wish."; }
    catch (error) {
      const helper = document.createElement("textarea");
      helper.value = url; helper.setAttribute("readonly", ""); helper.style.position = "fixed"; helper.style.opacity = "0";
      document.body.append(helper); helper.select();
      const copied = document.execCommand("copy"); helper.remove();
      document.getElementById("share-status").textContent = copied ? "Cake link copied — send it with a little wish." : `Copy this link to share: ${url}`;
    }
  });
  document.getElementById("native-share").addEventListener("click", async () => {
    if (!navigator.share) { document.getElementById("share-status").textContent = "Your browser doesn't offer sharing here. Copy the cake link instead."; return; }
    try { await navigator.share({ title: "A little cake for you", text: "Someone made you a tiny birthday cake.", url: encodeShare() }); }
    catch (error) { if (error.name !== "AbortError") document.getElementById("share-status").textContent = "Sharing didn't finish. Copy the cake link instead."; }
  });

  document.getElementById("download").addEventListener("click", () => {
    const link = document.createElement("a");
    link.download = "a-little-birthday-cake.png";
    link.href = canvas.toDataURL("image/png"); link.click();
    announce("Your little cake picture is saved.");
  });

  function loadShare() {
    const match = location.hash.match(/(?:^#|&)cake=([^&]+)/);
    if (!match) return;
    try {
      const encoded = match[1].replace(/-/g, "+").replace(/_/g, "/");
      state = validateShared(JSON.parse(decodeURIComponent(escape(atob(encoded + "=".repeat((4 - encoded.length % 4) % 4))))));
      recipientMode = true;
      editor.hidden = true;
      recipientActions.hidden = false;
      document.body.classList.add("recipient-mode");
      document.getElementById("canvas-help").textContent = "Tap the candles to celebrate ✦";
      nameInput.value = state.name; messageInput.value = state.message;
      setChoices(".shape-choice", "shape", state.shape);
      setChoices(".flavor-choice", "flavor", state.flavor);
      document.getElementById("recipient-note").textContent = state.name ? `A little cake was made just for ${state.name}.` : "A little cake was made just for you.";
      announce("A little cake has arrived, just for you.");
    } catch (error) {
      announce("This cake link could not be opened. It may be incomplete or altered.");
    }
  }

  loadShare();
  renderReceipt(); updateHistoryButtons();
  document.querySelectorAll(".piping-choice").forEach((button) => button.setAttribute("aria-pressed", String(Number(button.dataset.width) === state.pipingWidth)));
  requestAnimationFrame(draw);
})();
