/**
 * Manifest — Создай мечту
 * Дневник желаний, состояние дня, Future Self Chat, визуализация
 */

const STORAGE = {
  wishes: "manifest.wishes",
  dayState: "manifest.dayState",
  chat: "manifest.chat",
  futureYears: "manifest.futureYears",
  practice: "manifest.practiceDates",
  theme: "manifest.theme",
};

const CATEGORY_LABELS = {
  abundance: "Изобилие",
  love: "Любовь",
  health: "Здоровье",
  career: "Реализация",
  inner: "Внутренний мир",
  freedom: "Свобода",
};

const HINTS = {
  low: [
    "Сегодня достаточно одного тихого шага. Будущее Я говорит: береги энергию — она накапливается.",
    "Мягкость — не слабость. Запиши одно желание от сердца, без спешки.",
    "Твоё тело знает ритм. Пять минут дыхания важнее часа суеты.",
  ],
  medium: [
    "Ровный фокус открывает двери. Выбери одно желание и сделай для него одно конкретное действие.",
    "Будущее Я уже благодарит тебя за сегодняшнюю последовательность.",
    "Состояние «достаточно» — идеальная почва для материализации.",
  ],
  high: [
    "Энергия на пике — направь её в смелый шаг к мечте. Одно «да» меняет траекторию.",
    "Будущее Я шепчет: действуй сейчас, пока внутренний огонь горит ярко.",
    "Запиши желание в настоящем времени и сделай первый шаг в течение часа.",
  ],
};

const RITUALS = {
  low: [
    "Зажги свечу или включи мягкий свет — создай уют.",
    "Три цикла медленного дыхания: 4–4–6.",
    "Прочитай одно желание вслух шёпотом.",
    "Поблагодари себя за то, что ты уже здесь.",
  ],
  medium: [
    "Запиши три вещи, за которые благодарен(на) сегодня.",
    "Выбери одно желание и представи его 2 минуты.",
    "Сделай одно маленькое действие в его сторону.",
    "Закрой глаза и скажи: «Это уже происходит».",
  ],
  high: [
    "Встань, расправь плечи — займи позу уверенности.",
    "Проговори главное желание вслух три раза.",
    "Сделай смелый шаг, который откладывал(а).",
    "Отметь в дневнике: «Сегодня я материализую».",
  ],
};

const AFFIRMATIONS = [
  "Я принимаю желаемое с благодарностью и спокойствием.",
  "Моя реальность уже содержит всё, что я выбираю.",
  "Каждый вдох приближает меня к мечте.",
  "Я достоин(на) изобилия, любви и радости.",
  "Будущее Я уже гордится мной за этот день.",
  "Вселенная отвечает на моё ясное намерение.",
  "Я отпускаю сомнения и доверяю процессу.",
  "Мои желания — семена, которые уже прорастают.",
];

const FUTURE_PERSONAS = {
  1: "Ты через год — ближе, чем кажется. Уже видишь первые ростки перемен.",
  3: "Ты через три года — мудрее, спокойнее, увереннее в своём пути.",
  5: "Ты через пять лет — архитектор жизни, которую сейчас проектируешь.",
  10: "Ты через десять лет — живое доказательство того, что мечты материализуются.",
};

// ——— Storage ———

function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function save(key, data) {
  localStorage.setItem(key, JSON.stringify(data));
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function touchPractice() {
  const dates = load(STORAGE.practice, []);
  const t = todayKey();
  if (!dates.includes(t)) {
    dates.push(t);
    save(STORAGE.practice, dates);
  }
  return dates.length;
}

// ——— Navigation ———

let currentPanel = "hero";

function showPanel(id) {
  currentPanel = id;
  document.querySelectorAll(".panel").forEach((p) => {
    p.classList.toggle("is-active", p.id === id);
  });
  document.querySelectorAll(".nav-link").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.nav === id);
  });
  document.querySelector(".main-nav")?.classList.remove("is-open");
  document.querySelector(".menu-toggle")?.setAttribute("aria-expanded", "false");
  if (id !== "hero") touchPractice();
  updateStats();
}

function initNav() {
  document.querySelectorAll("[data-nav]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      showPanel(el.dataset.nav);
    });
  });

  const menuToggle = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".main-nav");
  menuToggle?.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    menuToggle.setAttribute("aria-expanded", String(open));
  });
}

// ——— Wishes ———

let wishFilter = "all";

function getWishes() {
  return load(STORAGE.wishes, []);
}

function setWishes(list) {
  save(STORAGE.wishes, list);
  renderWishes();
  updateStats();
}

function renderWishes() {
  const list = document.getElementById("wish-list");
  const empty = document.getElementById("wish-empty");
  if (!list) return;

  let wishes = getWishes();
  if (wishFilter !== "all") {
    wishes = wishes.filter((w) => w.category === wishFilter);
  }
  wishes.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  list.innerHTML = "";
  wishes.forEach((w) => {
    const li = document.createElement("li");
    li.className = `wish-card${w.manifested ? " is-manifested" : ""}`;
    const dateStr = w.targetDate
      ? new Date(w.targetDate).toLocaleDateString("ru-RU", { day: "numeric", month: "short", year: "numeric" })
      : "";
    li.innerHTML = `
      <p class="wish-card__text">${escapeHtml(w.text)}</p>
      <div class="wish-card__meta">
        <span class="wish-tag wish-tag--${w.category}">${CATEGORY_LABELS[w.category] || w.category}</span>
        ${dateStr ? `<span>→ ${dateStr}</span>` : ""}
        <span>${formatDate(w.createdAt)}</span>
      </div>
      <div class="wish-actions">
        <button type="button" data-action="toggle" data-id="${w.id}" aria-label="Отметить материализованным">
          ${w.manifested ? "↩ Вернуть" : "✓ Сбылось"}
        </button>
        <button type="button" data-action="delete" data-id="${w.id}" aria-label="Удалить">Удалить</button>
      </div>
    `;
    list.appendChild(li);
  });

  const all = getWishes();
  if (empty) empty.hidden = all.length > 0;
}

function escapeHtml(str) {
  const d = document.createElement("div");
  d.textContent = str;
  return d.innerHTML;
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
}

function initWishes() {
  const form = document.getElementById("wish-form");
  form?.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = document.getElementById("wish-text").value.trim();
    const category = document.getElementById("wish-category").value;
    const targetDate = document.getElementById("wish-date").value || null;
    if (!text) return;

    const wishes = getWishes();
    wishes.push({
      id: crypto.randomUUID?.() || String(Date.now()),
      text,
      category,
      targetDate,
      manifested: false,
      createdAt: new Date().toISOString(),
    });
    setWishes(wishes);
    form.reset();
    touchPractice();
  });

  document.getElementById("wish-list")?.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;
    const id = btn.dataset.id;
    let wishes = getWishes();
    if (btn.dataset.action === "delete") {
      wishes = wishes.filter((w) => w.id !== id);
    } else if (btn.dataset.action === "toggle") {
      wishes = wishes.map((w) =>
        w.id === id ? { ...w, manifested: !w.manifested } : w
      );
    }
    setWishes(wishes);
  });

  document.querySelectorAll(".filter-bar .chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      document.querySelectorAll(".filter-bar .chip").forEach((c) => c.classList.remove("is-active"));
      chip.classList.add("is-active");
      wishFilter = chip.dataset.filter;
      renderWishes();
    });
  });

  renderWishes();
}

// ——— Day state ———

function applyDayState(energy) {
  const hints = HINTS[energy] || HINTS.medium;
  const rituals = RITUALS[energy] || RITUALS.medium;
  const hintEl = document.getElementById("state-hint-text");
  const ritualEl = document.getElementById("ritual-steps");
  const daySeed = todayKey().split("").reduce((a, c) => a + c.charCodeAt(0), 0);

  if (hintEl) {
    hintEl.textContent = hints[daySeed % hints.length];
  }
  if (ritualEl) {
    ritualEl.innerHTML = rituals.map((s) => `<li>${s}</li>`).join("");
  }

  document.querySelectorAll(".energy-card").forEach((card) => {
    const active = card.dataset.energy === energy;
    card.setAttribute("aria-pressed", String(active));
  });

  save(STORAGE.dayState, { energy, date: todayKey() });
  touchPractice();
}

function initDayState() {
  const saved = load(STORAGE.dayState, null);
  const energy =
    saved?.date === todayKey() && saved.energy ? saved.energy : null;

  document.querySelectorAll(".energy-card").forEach((card) => {
    card.addEventListener("click", () => applyDayState(card.dataset.energy));
  });

  if (energy) applyDayState(energy);
}

// ——— Future Self Chat ———

function getFutureYears() {
  return load(STORAGE.futureYears, 3);
}

function setFutureYears(n) {
  save(STORAGE.futureYears, n);
  updateFuturePersona(n);
}

function updateFuturePersona(years) {
  const el = document.getElementById("future-persona");
  const keys = Object.keys(FUTURE_PERSONAS).map(Number).sort((a, b) => a - b);
  const closest = keys.reduce((prev, k) =>
    Math.abs(k - years) < Math.abs(prev - years) ? k : prev
  );
  if (el) {
    el.textContent = FUTURE_PERSONAS[closest] || FUTURE_PERSONAS[3];
  }
}

function getChat() {
  return load(STORAGE.chat, []);
}

function saveChat(messages) {
  save(STORAGE.chat, messages);
}

function getWishesSummary() {
  const active = getWishes()
    .filter((w) => !w.manifested)
    .slice(0, 5);
  if (!active.length) return "";
  return active
    .map((w) => `• [${CATEGORY_LABELS[w.category] || w.category}] ${w.text}`)
    .join("\n");
}

function getTodayEnergy() {
  const saved = load(STORAGE.dayState, null);
  if (saved?.date !== todayKey()) return null;
  const labels = { low: "тихая", medium: "ровная", high: "яркая" };
  return labels[saved.energy] || saved.energy;
}

function showChatTyping() {
  const el = document.createElement("div");
  el.className = "msg msg--typing";
  el.id = "chat-typing";
  el.textContent = "Будущее Я размышляет…";
  return el;
}

function renderChat(extraNodes = []) {
  const box = document.getElementById("chat-messages");
  if (!box) return;
  const messages = getChat();
  box.innerHTML = "";
  const years = getFutureYears();

  if (messages.length === 0) {
    const welcome = document.createElement("div");
    welcome.className = "msg msg--future";
    welcome.innerHTML = `
      <span class="msg-sender">Будущее Я · +${years} ${pluralYears(years)}</span>
      Привет. Я — ты, который уже прошёл этот путь. Спроси о страхах, выборе или том, что важно сделать сегодня. Отвечу здесь, в твоём браузере — тепло и без лишних тревог.
    `;
    box.appendChild(welcome);
  } else {
    messages.forEach((m) => {
      const div = document.createElement("div");
      div.className = `msg msg--${m.role}`;
      if (m.role === "future") {
        div.innerHTML = `<span class="msg-sender">Будущее Я · +${years} ${pluralYears(years)}</span>${escapeHtml(m.text)}`;
      } else {
        div.textContent = m.text;
      }
      box.appendChild(div);
    });
  }

  extraNodes.forEach((n) => box.appendChild(n));
  box.scrollTop = box.scrollHeight;
}

function pluralYears(n) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 14) return "лет";
  if (mod10 === 1) return "год";
  if (mod10 >= 2 && mod10 <= 4) return "года";
  return "лет";
}

async function resolveFutureReply(userText, years, history) {
  if (!window.FutureSelf?.generateReply) {
    return "Я с тобой. Перезагрузи страницу — и мы продолжим разговор.";
  }
  return window.FutureSelf.generateReply({
    userMessage: userText,
    years,
    history,
    wishes: getWishes(),
    energy: getTodayEnergy(),
  });
}

function initChat() {

  const yearsInput = document.getElementById("future-years");
  const yearsOut = document.getElementById("future-years-out");
  const savedYears = getFutureYears();
  let chatBusy = false;

  if (yearsInput) {
    yearsInput.value = savedYears;
    yearsOut.textContent = `${savedYears} ${pluralYears(savedYears)}`;
    updateFuturePersona(Number(savedYears));

    yearsInput.addEventListener("input", () => {
      const n = Number(yearsInput.value);
      yearsOut.textContent = `${n} ${pluralYears(n)}`;
      setFutureYears(n);
      renderChat();
    });
  }

  document.querySelectorAll(".suggestion").forEach((btn) => {
    btn.addEventListener("click", () => {
      const input = document.getElementById("chat-input");
      if (input) {
        input.value = btn.dataset.prompt;
        input.focus();
      }
    });
  });

  const chatForm = document.getElementById("chat-form");
  chatForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (chatBusy) return;

    const input = document.getElementById("chat-input");
    const text = input?.value.trim();
    if (!text) return;

    const years = Number(document.getElementById("future-years")?.value || 3);
    const messages = getChat();
    messages.push({ role: "user", text, at: Date.now() });
    saveChat(messages);
    input.value = "";

    chatBusy = true;
    chatForm.classList.add("is-loading");
    const typing = showChatTyping();
    renderChat([typing]);

    const history = messages.filter((m) => m.role === "user" || m.role === "future");
    const reply = await resolveFutureReply(text, years, history.slice(0, -1));

    messages.push({ role: "future", text: reply, at: Date.now() });
    saveChat(messages);

    chatBusy = false;
    chatForm.classList.remove("is-loading");
    renderChat();
    touchPractice();
  });

  document.getElementById("clear-chat")?.addEventListener("click", () => {
    if (confirm("Очистить весь диалог с будущим собой?")) {
      saveChat([]);
      renderChat();
    }
  });

  renderChat();
}

// ——— Theme ———

function applyTheme(theme) {
  const next = theme === "sky" ? "sky" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  save(STORAGE.theme, next);

  const label = document.querySelector(".theme-neon__label");
  const btn = document.getElementById("theme-toggle");
  if (label) label.textContent = next === "sky" ? "ночь" : "небо";
  if (btn) {
    btn.setAttribute(
      "aria-label",
      next === "sky"
        ? "Переключить на тёмный фон"
        : "Переключить на небесно-голубой фон"
    );
  }
}

function initTheme() {
  const saved = load(STORAGE.theme, "dark");
  applyTheme(saved);

  document.getElementById("theme-toggle")?.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme");
    applyTheme(current === "sky" ? "dark" : "sky");
  });
}

// ——— Visualization ———

let breathTimer = null;
let breathPhaseTimer = null;
let affirmIndex = 0;

const BREATH_PHASES = [
  { name: "Вдох", class: "phase-inhale", duration: 4000 },
  { name: "Задержка", class: "phase-hold", duration: 4000 },
  { name: "Выдох", class: "phase-exhale", duration: 6000 },
];

function runBreathCycle() {
  const circle = document.getElementById("breath-circle");
  const label = document.getElementById("breath-label");
  if (!circle || !label) return;

  let phaseIndex = 0;

  function nextPhase() {
    if (!breathTimer) return;
    const phase = BREATH_PHASES[phaseIndex];
    circle.className = "breath-circle " + phase.class;
    label.textContent = phase.name;
    phaseIndex = (phaseIndex + 1) % BREATH_PHASES.length;
    breathPhaseTimer = setTimeout(nextPhase, phase.duration);
  }

  nextPhase();
}

function startBreathing() {
  if (breathTimer) return;
  breathTimer = true;
  document.getElementById("breath-start").hidden = true;
  document.getElementById("breath-stop").hidden = false;
  runBreathCycle();
  touchPractice();
}

function stopBreathing() {
  breathTimer = null;
  clearTimeout(breathPhaseTimer);
  const circle = document.getElementById("breath-circle");
  const label = document.getElementById("breath-label");
  if (circle) circle.className = "breath-circle";
  if (label) label.textContent = "Готов";
  document.getElementById("breath-start").hidden = false;
  document.getElementById("breath-stop").hidden = true;
}

function nextAffirmation() {
  affirmIndex = (affirmIndex + 1) % AFFIRMATIONS.length;
  const el = document.getElementById("affirmation");
  if (el) {
    el.style.opacity = "0";
    setTimeout(() => {
      el.textContent = AFFIRMATIONS[affirmIndex];
      el.style.opacity = "1";
    }, 200);
  }
}

function initViz() {
  document.getElementById("breath-start")?.addEventListener("click", startBreathing);
  document.getElementById("breath-stop")?.addEventListener("click", stopBreathing);
  document.getElementById("new-affirmation")?.addEventListener("click", nextAffirmation);

  const aff = document.getElementById("affirmation");
  if (aff) {
    aff.style.transition = "opacity 0.3s ease";
    aff.textContent = AFFIRMATIONS[0];
  }
}

// ——— Stats ———

function updateStats() {
  const wishes = getWishes();
  const active = wishes.filter((w) => !w.manifested).length;
  const streak = load(STORAGE.practice, []).length;

  const statW = document.getElementById("stat-wishes");
  const statS = document.getElementById("stat-streak");
  if (statW) statW.textContent = String(active);
  if (statS) statS.textContent = streak > 0 ? String(streak) : "—";
}

// ——— Init ———

document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  initNav();
  initWishes();
  initDayState();
  initChat();
  initViz();
  updateStats();
  showPanel("hero");
});
