/**
 * Manifest AI — диалог с «Будущим Я» через OpenAI-совместимый API
 */

const AI_STORAGE_KEY = "manifest.ai";

const AI_PROVIDERS = {
  openrouter: {
    label: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1/chat/completions",
    defaultModel: "openai/gpt-4o-mini",
    needsReferer: true,
  },
  openai: {
    label: "OpenAI",
    baseUrl: "https://api.openai.com/v1/chat/completions",
    defaultModel: "gpt-4o-mini",
    needsReferer: false,
  },
  custom: {
    label: "Свой сервер",
    baseUrl: "",
    defaultModel: "",
    needsReferer: false,
  },
};

const FUTURE_SELF_SYSTEM = `Ты — тёплая, мудрая версия пользователя из будущего (через N лет), в приложении Manifest для материализации желаний.

РОЛЬ: говоришь от первого лица («я», «мы»), как старший друг, который уже прожил путь и верит в человека.

ОБЯЗАТЕЛЬНО:
- Только осознанные, поддерживающие, ободряющие ответы на русском языке.
- 2–4 коротких абзаца, без списков и markdown.
- Мягкая конкретика: один маленький шаг на сегодня, благодарность, доверие процессу.
- При страхе — нормализуй чувство и направь к действию из любви, не из паники.
- Учитывай контекст диалога и желаний пользователя, если они переданы.

СТРОГО ЗАПРЕЩЕНО:
- Негативные сценарии, катастрофы, «никогда не получится», угрозы, запугивание.
- Медицинские, юридические и финансовые директивы; токсичный позитив.
- Упоминание, что ты ИИ, модель или бот.

Если вопрос вне темы — мягко верни к намерению, мечте и заботе о себе.`;

function loadAiConfig() {
  try {
    const raw = localStorage.getItem(AI_STORAGE_KEY);
    return raw
      ? JSON.parse(raw)
      : { provider: "openrouter", apiKey: "", model: "", customBaseUrl: "" };
  } catch {
    return { provider: "openrouter", apiKey: "", model: "", customBaseUrl: "" };
  }
}

function saveAiConfig(config) {
  localStorage.setItem(AI_STORAGE_KEY, JSON.stringify(config));
}

function isAiConfigured() {
  const c = loadAiConfig();
  return Boolean(c.apiKey?.trim());
}

function getProviderConfig(providerId) {
  return AI_PROVIDERS[providerId] || AI_PROVIDERS.openrouter;
}

function resolveEndpoint(config) {
  if (config.provider === "custom" && config.customBaseUrl?.trim()) {
    return config.customBaseUrl.trim().replace(/\/$/, "");
  }
  return getProviderConfig(config.provider).baseUrl;
}

function resolveModel(config) {
  if (config.model?.trim()) return config.model.trim();
  if (config.provider === "custom") return "gpt-4o-mini";
  return getProviderConfig(config.provider).defaultModel;
}

function buildSystemPrompt(years, wishesSummary, energy) {
  let prompt = FUTURE_SELF_SYSTEM.replace(
    "через N лет",
    `через ${years} ${pluralYearsRu(years)}`
  );
  if (wishesSummary) {
    prompt += `\n\nАктивные желания пользователя:\n${wishesSummary}`;
  }
  if (energy) {
    prompt += `\n\nСостояние дня сегодня: ${energy}. Подстрой тон (мягче при низкой энергии, смелее при высокой).`;
  }
  return prompt;
}

function pluralYearsRu(n) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 14) return "лет";
  if (mod10 === 1) return "год";
  if (mod10 >= 2 && mod10 <= 4) return "года";
  return "лет";
}

function sanitizeReply(text) {
  if (!text) return "";
  let t = text.trim();
  const blocked = [
    /никогда не\s+(получ|смог|удаст)/gi,
    /всё\s+пропало/gi,
    /катастроф/gi,
    /безнадёж/gi,
    /ты\s+потеря/gi,
  ];
  for (const re of blocked) {
    if (re.test(t)) return "";
  }
  return t;
}

/**
 * @param {object} opts
 * @param {string} opts.userMessage
 * @param {number} opts.years
 * @param {Array<{role:string,text:string}>} opts.history
 * @param {string} [opts.wishesSummary]
 * @param {string} [opts.energy]
 */
async function askFutureSelf(opts) {
  const config = loadAiConfig();
  if (!config.apiKey?.trim()) {
    throw new Error("NO_API_KEY");
  }

  const endpoint = resolveEndpoint(config);
  if (!endpoint) throw new Error("NO_ENDPOINT");

  const model = resolveModel(config);
  const provider = getProviderConfig(config.provider);

  const messages = [
    {
      role: "system",
      content: buildSystemPrompt(opts.years, opts.wishesSummary, opts.energy),
    },
  ];

  const recent = (opts.history || []).slice(-12);
  for (const m of recent) {
    messages.push({
      role: m.role === "user" ? "user" : "assistant",
      content: m.text,
    });
  }
  messages.push({ role: "user", content: opts.userMessage });

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${config.apiKey.trim()}`,
  };

  if (provider.needsReferer) {
    headers["HTTP-Referer"] = window.location.origin || "https://manifest.local";
    headers["X-Title"] = "Manifest — Создай мечту";
  }

  const res = await fetch(endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model,
      messages,
      max_tokens: 450,
      temperature: 0.75,
    }),
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => "");
    if (res.status === 401) throw new Error("INVALID_KEY");
    if (res.status === 429) throw new Error("RATE_LIMIT");
    throw new Error(`API_${res.status}: ${errBody.slice(0, 120)}`);
  }

  const data = await res.json();
  const raw =
    data.choices?.[0]?.message?.content ||
    data.choices?.[0]?.text ||
    "";

  const clean = sanitizeReply(raw);
  if (!clean) throw new Error("EMPTY_OR_BLOCKED");
  return clean;
}

window.ManifestAI = {
  AI_PROVIDERS,
  loadAiConfig,
  saveAiConfig,
  isAiConfigured,
  askFutureSelf,
  getProviderConfig,
};
