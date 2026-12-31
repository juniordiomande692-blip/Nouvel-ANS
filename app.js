(() => {
"use strict";

const $ = selector => document.querySelector(selector);
const screens = [$("#welcome"), $("#message"), $("#spectacle"), $("#finale")];
const canvas = $("#sky");
const ctx = canvas.getContext("2d");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const audio = $("#ambience");
const musicToggle = $("#music-toggle");
const musicLabel = $("#music-label");
const spectacleDuration = 30000;

let visitorName = "";
let visitInProgress = false;
let typeTimer = 0;
let showComplete = false;
let running = false;
let spectacleStart = 0;
let spectacleFrame = 0;
let lastLaunch = 0;
let frame = 0;
let lastAmbient = 0;
let w = innerWidth;
let h = innerHeight;
let dpr = Math.min(devicePixelRatio || 1, 2);
let rockets = [];
let sparks = [];
let ending = false;
let musicEnabled = false;
let musicStarting = false;
let musicAutoAttempted = false;
let audioFadeFrame = 0;
let audioPauseTimer = 0;

const messageParagraphs = [
"Avant que cette nouvelle année commence, je voulais prendre un instant pour te souhaiter quelque chose de spécial.",
"Une nouvelle année, c'est une nouvelle page, de nouvelles possibilités et de nouvelles occasions de devenir une meilleure version de soi-même.",
"Je te souhaite beaucoup de bonheur, une excellente santé, de la réussite dans tes projets, de la force dans les moments difficiles et surtout de nombreuses raisons de sourire.",
"Que 2027 soit une année remplie de belles surprises, de rencontres inoubliables et de rêves qui deviennent réalité.",
"Merci de faire partie de ces personnes qui rendent la vie plus belle.",
"Ces quelques mots sont pour toi."
];

function screen(target) {
  screens.forEach(item => {
    item.hidden = item !== target;
    item.classList.toggle("active", item === target);
  });
  window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
}

function stamp() {
  return new Date().toISOString();
}

function demo() {
  const endpoint = window.VOEUX_CONFIG?.formspreeEndpoint;
  return !endpoint || endpoint.includes("REMPLACER_PAR_ID");
}

async function send(data) {
  if (demo()) return "demo";
  const form = new FormData();
  Object.entries(data).forEach(([key, value]) => form.append(key, String(value)));
  const response = await fetch(window.VOEUX_CONFIG.formspreeEndpoint, {
    method: "POST",
    body: form,
    headers: { Accept: "application/json" }
  });
  if (!response.ok) throw new Error("L'enregistrement a échoué. Vérifie ta connexion et réessaie.");
  return "sent";
}

function getSavedName() {
  try { return sessionStorage.getItem("voeux2027_name") || ""; }
  catch (_) { return ""; }
}

function saveName(value) {
  visitorName = value;
  try { sessionStorage.setItem("voeux2027_name", value); } catch (_) {}
}

$("#entry").addEventListener("submit", async event => {
  event.preventDefault();
  if (visitInProgress) return;
  const value = $("#name").value.trim().replace(/\s+/g, " ");
  if (!value) return;
  if (!$("#consent").checked) {
    $("#entry-status").textContent = "Merci d'accepter l'information sur l'enregistrement.";
    return;
  }

  visitInProgress = true;
  saveName(value.slice(0, 40));
  $("#message-name").textContent = visitorName;
  $("#final-name").textContent = visitorName;
  activateMusicOnInteraction();
  screen($("#message"));
  startTyping();

  const button = $("#entry button");
  button.disabled = true;
  $("#visit-status").textContent = "Enregistrement de ta visite…";
  const visitKey = "voeux2027_visit_sent";
  let alreadySent = false;
  try { alreadySent = sessionStorage.getItem(visitKey) === "1"; } catch (_) {}

  if (alreadySent) {
    $("#visit-status").textContent = "Ta visite est déjà enregistrée pour cette session.";
    visitInProgress = false;
    button.disabled = false;
    return;
  }

  try {
    const visitedAt = stamp();
    try { sessionStorage.setItem("voeux2027_visited_at", visitedAt); } catch (_) {}
    const state = await send({
      event: "VISITE",
      _subject: `Visite de ${visitorName} — Vœux 2027`,
      name: visitorName,
      visited_at: visitedAt,
      page: "voeux-2027"
    });
    try { sessionStorage.setItem(visitKey, "1"); } catch (_) {}
    $("#visit-status").textContent = state === "demo"
      ? "Mode aperçu : aucune donnée n'est envoyée. Configure Formspree pour enregistrer les visites."
      : "Ta visite a bien été enregistrée.";
  } catch (error) {
    $("#visit-status").textContent = "La surprise continue, mais l'enregistrement a échoué : " + error.message;
  } finally {
    visitInProgress = false;
    button.disabled = false;
  }
});

$("#reply").addEventListener("submit", async event => {
  event.preventDefault();
  const reply = $("#reply-text").value.trim();
  if (!reply) {
    $("#reply-status").textContent = "Écris un mot ou passe cette étape.";
    return;
  }

  const button = $("#reply button");
  let alreadySent = false;
  try { alreadySent = sessionStorage.getItem("voeux2027_reply_sent") === "1"; } catch (_) {}
  if (alreadySent) {
    $("#reply-status").textContent = "Ton mot a déjà été envoyé pour cette session.";
    button.disabled = true;
    button.textContent = "Mot déjà envoyé";
    return;
  }

  button.disabled = true;
  button.textContent = "Envoi…";
  let replySent = false;
  try {
    let visitedAt = "";
    try { visitedAt = sessionStorage.getItem("voeux2027_visited_at") || ""; } catch (_) {}
    const state = await send({
      event: "MESSAGE_EN_RETOUR",
      _subject: `Mot en retour de ${visitorName || getSavedName()} — Vœux 2027`,
      name: visitorName || getSavedName(),
      visited_at: visitedAt,
      page: "voeux-2027",
      reply,
      reply_at: stamp()
    });
    if (state === "sent") {
      try { sessionStorage.setItem("voeux2027_reply_sent", "1"); } catch (_) {}
      replySent = true;
      button.textContent = "Mot envoyé ✓";
      button.disabled = true;
    }
    $("#reply-status").textContent = state === "demo"
      ? "Mode aperçu : ton mot n'est pas envoyé."
      : "Ton petit mot a bien été envoyé. Merci !";
    $("#reply-text").value = "";
  } catch (error) {
    $("#reply-status").textContent = error.message;
  } finally {
    if (!replySent) {
      button.disabled = false;
      button.textContent = "Envoyer mon mot ↗";
    }
  }
});

$("#name").addEventListener("input", () => {
  if (!musicAutoAttempted && $("#name").value.trim()) {
    musicAutoAttempted = true;
    activateMusicOnInteraction();
  }
});

function startTyping() {
  clearTimeout(typeTimer);
  showComplete = false;
  const container = $("#typed-message");
  const cursor = $(".typing-cursor");
  cursor.classList.remove("done");
  container.replaceChildren();
  const launch = $("#launch");
  launch.disabled = true;
  if (reduced) {
    completeTyping();
    return;
  }

  let paragraphIndex = 0;
  let characterIndex = 0;
  let paragraphElement = null;

  function typeNextCharacter() {
    if (paragraphIndex >= messageParagraphs.length) {
      completeTyping();
      return;
    }
    if (!paragraphElement) {
      paragraphElement = document.createElement("p");
      container.appendChild(paragraphElement);
    }
    const text = messageParagraphs[paragraphIndex];
    if (characterIndex < text.length) {
      const character = text[characterIndex];
      paragraphElement.textContent += character;
      characterIndex++;

      let delay = 85;
      if (character === ",") delay = 170;
      else if (character === "." || character === "!" || character === "?") delay = 350;
      else if (character === ";" || character === ":") delay = 220;
      typeTimer = setTimeout(typeNextCharacter, delay);
    } else {
      paragraphIndex++;
      characterIndex = 0;
      paragraphElement = null;
      typeTimer = setTimeout(typeNextCharacter, paragraphIndex < messageParagraphs.length ? 600 : 0);
    }
  }

  typeNextCharacter();
}

function completeTyping() {
  clearTimeout(typeTimer);
  showComplete = true;
  const container = $("#typed-message");
  container.replaceChildren();
  messageParagraphs.forEach(text => {
    const paragraph = document.createElement("p");
    paragraph.textContent = text;
    container.appendChild(paragraph);
  });
  $(".typing-cursor").classList.add("done");
  $("#skip-type").textContent = "Message affiché";
  $("#skip-type").disabled = true;
  $("#launch").disabled = false;
}

$("#skip-type").addEventListener("click", completeTyping);

async function activateMusicOnInteraction() {
  if (musicEnabled || musicStarting || !audio.src) return;
  musicStarting = true;
  clearTimeout(audioPauseTimer);
  try {
    audio.volume = 0;
    await audio.play();
    musicEnabled = true;
    musicToggle.setAttribute("aria-pressed", "true");
    musicToggle.setAttribute("aria-label", "Couper la musique");
    musicLabel.textContent = "Musique";
    fadeAudio(0.32, 1800);
  } catch (_) {
    musicEnabled = false;
    musicToggle.setAttribute("aria-pressed", "false");
    musicToggle.setAttribute("aria-label", audio.error ? "Audio indisponible" : "Activer la musique");
    musicLabel.textContent = audio.error ? "Audio indisponible" : "Activer la musique";
  } finally {
    musicStarting = false;
  }
}

function fadeAudio(target, duration) {
  cancelAnimationFrame(audioFadeFrame);
  const startVolume = audio.volume;
  const start = performance.now();
  function step(now) {
    const progress = Math.min((now - start) / duration, 1);
    audio.volume = startVolume + (target - startVolume) * progress;
    if (progress < 1) audioFadeFrame = requestAnimationFrame(step);
  }
  audioFadeFrame = requestAnimationFrame(step);
}

musicToggle.addEventListener("click", async () => {
  if (musicEnabled) {
    fadeAudio(0, 500);
    musicEnabled = false;
    clearTimeout(audioPauseTimer);
    audioPauseTimer = setTimeout(() => audio.pause(), 520);
    musicToggle.setAttribute("aria-pressed", "false");
    musicToggle.setAttribute("aria-label", "Activer la musique");
    musicLabel.textContent = "Activer la musique";
  } else {
    await activateMusicOnInteraction();
  }
});

function resize() {
  w = innerWidth;
  h = innerHeight;
  dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener("resize", resize);
resize();

const rand = (a, b) => Math.random() * (b - a) + a;
const hues = [42, 195, 205, 215, 28, 350];

function rocket(targetType = null) {
  rockets.push({
    x: rand(w * 0.12, w * 0.88),
    y: h + 8,
    target: rand(h * 0.15, h * 0.54),
    vx: rand(-0.55, 0.55),
    vy: rand(-11.5, -14),
    hue: hues[Math.floor(Math.random() * hues.length)],
    trail: [],
    type: targetType
  });
}

function addSpark(x, y, hue, vx, vy, options = {}) {
  sparks.push({
    x, y,
    vx,
    vy,
    alpha: options.alpha || 1,
    decay: options.decay || rand(0.008, 0.018),
    r: options.r || rand(1, 2.4),
    hue: hue + rand(-14, 14),
    gravity: options.gravity ?? rand(0.035, 0.075),
    drag: options.drag || 0.985,
    twinkle: options.twinkle ?? Math.random() > 0.68
  });
}

function circularBurst(x, y, hue) {
  const count = reduced ? 24 : Math.floor(rand(70, 110));
  for (let i = 0; i < count; i++) {
    const angle = Math.PI * 2 * i / count + rand(-0.04, 0.04);
    const velocity = rand(1.5, 5);
    addSpark(x, y, hue, Math.cos(angle) * velocity, Math.sin(angle) * velocity);
  }
}

function ringBurst(x, y, hue) {
  const count = reduced ? 30 : 80;
  for (let i = 0; i < count; i++) {
    const angle = Math.PI * 2 * i / count;
    const velocity = rand(2.8, 3.5);
    addSpark(x, y, hue, Math.cos(angle) * velocity, Math.sin(angle) * velocity, { r: 1.7, decay: 0.012 });
  }
}

function heartBurst(x, y, hue) {
  const count = reduced ? 70 : 150;
  const scale = Math.min(w, h) * (w < 600 ? 0.010 : 0.012);
  for (let i = 0; i < count; i++) {
    const t = Math.PI * 2 * i / count;
    const px = 16 * Math.pow(Math.sin(t), 3);
    const py = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    const vx = px * scale * rand(0.035, 0.055);
    const vy = -py * scale * rand(0.035, 0.055);
    addSpark(x, y, (i % 3 === 0) ? 350 : hue, vx, vy, { r: rand(1.3, 2.4), decay: rand(0.006, 0.012), gravity: 0.018, drag: 0.992 });
  }
}

function spiralBurst(x, y, hue) {
  const count = reduced ? 50 : 130;
  for (let i = 0; i < count; i++) {
    const progress = i / count;
    const angle = progress * Math.PI * 5;
    const velocity = 0.5 + progress * 4.2;
    addSpark(x, y, hue + i % 30, Math.cos(angle) * velocity, Math.sin(angle) * velocity, { r: 1.5, decay: rand(0.009, 0.016), gravity: 0.025 });
  }
}

function starBurst(x, y, hue) {
  const points = 5;
  const count = reduced ? 40 : 100;
  for (let i = 0; i < count; i++) {
    const arm = i % points;
    const angle = -Math.PI / 2 + arm * Math.PI * 2 / points;
    const velocity = rand(3.2, 4.8);
    addSpark(x, y, hue, Math.cos(angle) * velocity, Math.sin(angle) * velocity, { r: 1.8, decay: 0.011 });
  }
}

function number2027Burst(x, y, hue) {
  const offscreen = document.createElement("canvas");
  offscreen.width = 360;
  offscreen.height = 150;
  const textCtx = offscreen.getContext("2d");
  textCtx.clearRect(0, 0, offscreen.width, offscreen.height);
  textCtx.fillStyle = "#fff";
  textCtx.font = "900 112px Arial";
  textCtx.textAlign = "center";
  textCtx.textBaseline = "middle";
  textCtx.fillText("2027", offscreen.width / 2, offscreen.height / 2);
  const data = textCtx.getImageData(0, 0, offscreen.width, offscreen.height).data;
  const scale = w < 600 ? 0.62 : 0.92;
  for (let py = 0; py < offscreen.height; py += 5) {
    for (let px = 0; px < offscreen.width; px += 5) {
      if (data[(py * offscreen.width + px) * 4 + 3] > 128) {
        const dx = (px - offscreen.width / 2) * scale;
        const dy = (py - offscreen.height / 2) * scale;
        addSpark(x + dx * 0.18, y + dy * 0.18, hue + (px % 30), dx * 0.018, dy * 0.018, {
          r: rand(1.1, 2),
          decay: rand(0.008, 0.014),
          gravity: 0.012,
          drag: 0.991
        });
      }
    }
  }
}

function burst(type, x, y, hue) {
  if (type === "heart") heartBurst(x, y, hue);
  else if (type === "2027") number2027Burst(x, y, hue);
  else if (type === "ring") ringBurst(x, y, hue);
  else if (type === "spiral") spiralBurst(x, y, hue);
  else if (type === "star") starBurst(x, y, hue);
  else circularBurst(x, y, hue);
}

function spectacleTick(now) {
  if (!running) return;
  const elapsed = now - spectacleStart;
  const remaining = Math.max(0, spectacleDuration - elapsed);
  const progress = Math.min(elapsed / spectacleDuration, 1);
  $("#spectacle-progress").style.width = (progress * 100).toFixed(2) + "%";
  const seconds = Math.ceil(remaining / 1000);
  $("#spectacle-time").textContent = Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");

  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "rgba(5,13,27,.18)";
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = "lighter";

  if (!ending && elapsed > 0 && now - lastLaunch > (reduced ? 1500 : rand(380, 760))) {
    const sequence = Math.floor(elapsed / 9000) % 6;
    const types = ["classic", "heart", "ring", "2027", "spiral", "star"];
    rocket(types[sequence]);
    if (!reduced && Math.random() > 0.68) rocket(types[(sequence + 2) % types.length]);
    lastLaunch = now;
  }

  rockets = rockets.filter(rocketItem => {
    rocketItem.trail.push({ x: rocketItem.x, y: rocketItem.y });
    if (rocketItem.trail.length > 7) rocketItem.trail.shift();
    rocketItem.x += rocketItem.vx;
    rocketItem.y += rocketItem.vy;
    rocketItem.vy += 0.055;
    ctx.beginPath();
    rocketItem.trail.forEach((point, index) => index ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y));
    ctx.strokeStyle = `hsla(${rocketItem.hue},95%,75%,.65)`;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rocketItem.x, rocketItem.y, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = `hsl(${rocketItem.hue},100%,82%)`;
    ctx.fill();
    if (rocketItem.y <= rocketItem.target || rocketItem.vy >= -1) {
      burst(rocketItem.type, rocketItem.x, rocketItem.y, rocketItem.hue);
      return false;
    }
    return true;
  });

  sparks = sparks.filter(particle => {
    particle.vx *= particle.drag;
    particle.vy = particle.vy * particle.drag + particle.gravity;
    particle.x += particle.vx;
    particle.y += particle.vy;
    particle.alpha -= particle.decay;
    if (particle.alpha <= 0) return false;
    ctx.globalAlpha = particle.alpha;
    ctx.fillStyle = `hsl(${particle.hue},100%,${particle.twinkle ? 80 : 65}%)`;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.r, 0, Math.PI * 2);
    ctx.fill();
    if (particle.twinkle && Math.random() > 0.86) ctx.fillRect(particle.x - 2, particle.y - 2, 4, 4);
    return true;
  });
  ctx.globalAlpha = 1;

  if (elapsed >= spectacleDuration && !ending) {
    ending = true;
    rockets = [];
  }
  if (ending && sparks.length === 0) {
    setTimeout(openFinale, reduced ? 0 : 700);
    ending = false;
  }
  spectacleFrame = requestAnimationFrame(spectacleTick);
}

function startSpectacle() {
  clearInterval(typeTimer);
  stopAmbient();
  stopCanvas();
  ending = false;
  screen($("#spectacle"));
  document.body.classList.add("fireworks");
  running = true;
  spectacleStart = performance.now();
  lastLaunch = 0;
  ctx.clearRect(0, 0, w, h);
  rocket("classic");
  spectacleFrame = requestAnimationFrame(spectacleTick);
}

function stopCanvas() {
  running = false;
  cancelAnimationFrame(spectacleFrame);
  cancelAnimationFrame(frame);
  rockets = [];
  sparks = [];
  ctx.clearRect(0, 0, w, h);
}

function ambientTick(now) {
  if (document.hidden) {
    frame = requestAnimationFrame(ambientTick);
    return;
  }
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "rgba(5,13,27,.12)";
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = "lighter";
  if (now - lastAmbient > 520) {
    const x = rand(w * 0.08, w * 0.92);
    const y = rand(h * 0.12, h * 0.72);
    for (let i = 0; i < (reduced ? 8 : 18); i++) {
      const angle = Math.PI * 2 * i / 18;
      addSpark(x, y, i % 2 ? 42 : 195, Math.cos(angle) * rand(0.4, 1.1), Math.sin(angle) * rand(0.4, 1.1), { decay: 0.012, gravity: 0.004, r: 1.2 });
    }
    lastAmbient = now;
  }
  sparks = sparks.filter(particle => {
    particle.vx *= particle.drag;
    particle.vy = particle.vy * particle.drag + particle.gravity;
    particle.x += particle.vx;
    particle.y += particle.vy;
    particle.alpha -= particle.decay;
    if (particle.alpha <= 0) return false;
    ctx.globalAlpha = particle.alpha;
    ctx.fillStyle = `hsl(${particle.hue},100%,72%)`;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.r, 0, Math.PI * 2);
    ctx.fill();
    return true;
  });
  ctx.globalAlpha = 1;
  frame = requestAnimationFrame(ambientTick);
}

function stopAmbient() {
  cancelAnimationFrame(frame);
  sparks = [];
}

function openFinale() {
  if ($("#finale").hidden === false) return;
  cancelAnimationFrame(spectacleFrame);
  running = false;
  document.body.classList.add("fireworks");
  screen($("#finale"));
  fadeAudio(0, 2800);
  if (musicEnabled) {
    musicEnabled = false;
    musicToggle.setAttribute("aria-pressed", "false");
    musicToggle.setAttribute("aria-label", "Activer la musique");
    musicLabel.textContent = "Activer la musique";
    clearTimeout(audioPauseTimer);
    audioPauseTimer = setTimeout(() => audio.pause(), 2900);
  }
  sparks = [];
  ctx.clearRect(0, 0, w, h);
  $(".finale h2").classList.add("reveal");
  $("#final-wish").classList.add("reveal");
  frame = requestAnimationFrame(ambientTick);
}

$("#launch").addEventListener("click", () => {
  activateMusicOnInteraction();
  startSpectacle();
});
$("#skip").addEventListener("click", () => {
  activateMusicOnInteraction();
  startSpectacle();
});
$("#replay").addEventListener("click", () => {
  activateMusicOnInteraction();
  startSpectacle();
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden && running) {
    cancelAnimationFrame(spectacleFrame);
  } else if (!document.hidden && running) {
    spectacleFrame = requestAnimationFrame(spectacleTick);
  }
});

const savedName = getSavedName();
if (savedName) {
  visitorName = savedName;
  $("#name").value = savedName;
  $("#message-name").textContent = savedName;
  $("#final-name").textContent = savedName;
}
})();
