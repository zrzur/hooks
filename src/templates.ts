// Ready-made designs, in every language of the site. Each one builds a
// fresh message from the open language, so a person starts in their own
// words. Links point at example.com: they are there to be replaced, and the
// site says so when a template opens.

import type { Lang } from "./i18n/index.ts";
import type { IconName } from "./components/Icons.tsx";
import {
  emptyBlock,
  emptyButton,
  emptyEmbed,
  emptyField,
  emptyMessage,
  type DraftBlock,
  type DraftButton,
  type DraftMessage,
} from "./model.ts";

type L = Record<Lang, string>;

export interface Template {
  id: string;
  icon: IconName;
  name: L;
  about: L;
  build: (lang: Lang) => DraftMessage;
}

const text = (content: string): DraftBlock => ({ ...emptyBlock("text"), text: content });
const line = (large = false): DraftBlock => ({ ...emptyBlock("separator"), large });
const card = (accent: string, children: DraftBlock[]): DraftBlock => ({ ...emptyBlock("card"), accent, children });
const button = (label: string, url: string, emoji = ""): DraftButton => ({ ...emptyButton(), label, url, emoji });
const buttons = (...list: DraftButton[]): DraftBlock => ({ ...emptyBlock("buttons"), buttons: list });
const section = (paragraphs: string[], beside?: DraftButton): DraftBlock => ({
  ...emptyBlock("section"),
  paragraphs,
  ...(beside ? { accessory: "button" as const, button: beside } : {}),
});

/** The next given weekday (0 = Sunday) at a full hour, local time, in Unix seconds */
export function next(day: number, hour: number, from = new Date()): number {
  const d = new Date(from);
  d.setHours(hour, 0, 0, 0);
  let add = (day - d.getDay() + 7) % 7;
  if (add === 0 && d.getTime() <= from.getTime()) add = 7;
  d.setDate(d.getDate() + add);
  return Math.floor(d.getTime() / 1000);
}

/** A time every reader sees in their own zone, and how far away it is */
const stamp = (seconds: number): string => `<t:${seconds}:F> · <t:${seconds}:R>`;

// --- welcome and rules ----------------------------------------------------------

const WELCOME = {
  title: {
    en: "## Welcome to the server! 👋",
    ar: "## أهلًا بك في الخادم! 👋",
    de: "## Willkommen auf dem Server! 👋",
    fr: "## Bienvenue sur le serveur ! 👋",
    es: "## ¡Bienvenido al servidor! 👋",
    ru: "## Добро пожаловать на сервер! 👋",
    "zh-Hans": "## 欢迎来到本服务器！👋",
  },
  intro: {
    en: "We're glad you're here. Take a minute to read the rules, then come and say hi.",
    ar: "يسعدنا وجودك هنا. خذ دقيقة لقراءة القواعد، ثم تعال وألقِ التحية.",
    de: "Schön, dass du da bist. Nimm dir kurz Zeit für die Regeln und sag dann Hallo.",
    fr: "Ravis de vous voir ici. Prenez une minute pour lire les règles, puis venez dire bonjour.",
    es: "Nos alegra que estés aquí. Tómate un minuto para leer las normas y luego ven a saludar.",
    ru: "Рады, что вы здесь. Прочитайте правила и приходите поздороваться.",
    "zh-Hans": "很高兴你的到来。请花一分钟阅读规则，然后来打个招呼吧。",
  },
  rules: {
    en: "### Rules\n1. **Be kind.** No insults, hate or harassment.\n2. **Stay on topic.** Each channel has its subject.\n3. **No spam or ads.** Ask the team first.\n4. **Keep it safe.** Nothing adult or shocking.\n5. **Listen to the team.** They keep this place nice.",
    ar: "### القواعد\n1. **كن لطيفًا.** لا إهانات ولا كراهية ولا تحرّش.\n2. **التزم بالموضوع.** لكل قناة موضوعها.\n3. **لا رسائل مزعجة ولا إعلانات.** اسأل الفريق أولًا.\n4. **حافظ على الأمان.** لا محتوى للبالغين ولا محتوى صادمًا.\n5. **استمع إلى الفريق.** فهم يحافظون على هذا المكان.",
    de: "### Regeln\n1. **Sei freundlich.** Keine Beleidigungen, kein Hass, keine Belästigung.\n2. **Bleib beim Thema.** Jeder Kanal hat sein Thema.\n3. **Kein Spam, keine Werbung.** Frag zuerst das Team.\n4. **Bleib sicher.** Nichts für Erwachsene, nichts Schockierendes.\n5. **Hör auf das Team.** Es hält diesen Ort angenehm.",
    fr: "### Règles\n1. **Soyez bienveillant.** Pas d’insultes, de haine ni de harcèlement.\n2. **Restez dans le sujet.** Chaque salon a son thème.\n3. **Pas de spam ni de pub.** Demandez d’abord à l’équipe.\n4. **Restez prudent.** Rien pour adultes ni de choquant.\n5. **Écoutez l’équipe.** Elle garde cet endroit agréable.",
    es: "### Normas\n1. **Sé amable.** Nada de insultos, odio ni acoso.\n2. **Respeta el tema.** Cada canal tiene el suyo.\n3. **Nada de spam ni publicidad.** Pregunta antes al equipo.\n4. **Mantén la seguridad.** Nada para adultos ni impactante.\n5. **Escucha al equipo.** Mantiene este lugar agradable.",
    ru: "### Правила\n1. **Будьте вежливы.** Без оскорблений, ненависти и травли.\n2. **Держитесь темы.** У каждого канала своя.\n3. **Без спама и рекламы.** Сначала спросите команду.\n4. **Безопасность.** Ничего для взрослых и шокирующего.\n5. **Слушайте команду.** Она поддерживает порядок.",
    "zh-Hans": "### 规则\n1. **友善待人。** 禁止辱骂、仇恨言论和骚扰。\n2. **紧扣主题。** 每个频道都有自己的主题。\n3. **禁止刷屏和广告。** 请先询问管理团队。\n4. **注意安全。** 禁止成人或令人不适的内容。\n5. **听从管理团队。** 他们维护着这里的良好氛围。",
  },
  thanks: {
    en: "Have fun! 💜",
    ar: "استمتع بوقتك! 💜",
    de: "Viel Spaß! 💜",
    fr: "Amusez-vous bien ! 💜",
    es: "¡Diviértete! 💜",
    ru: "Приятного общения! 💜",
    "zh-Hans": "玩得开心！💜",
  },
};

// --- announcement -----------------------------------------------------------------

const NEWS = {
  title: { en: "📢 Big news", ar: "📢 خبر مهم", de: "📢 Neuigkeiten", fr: "📢 Grande nouvelle", es: "📢 Gran noticia", ru: "📢 Важная новость", "zh-Hans": "📢 重要消息" },
  body: {
    en: "Write what's new here, in a few short sentences.\n\n**Why it matters:** say what changes for everyone.",
    ar: "اكتب الجديد هنا في جمل قليلة قصيرة.\n\n**لماذا يهم:** قل ما الذي يتغيّر للجميع.",
    de: "Schreib hier in ein paar kurzen Sätzen, was neu ist.\n\n**Warum es wichtig ist:** Sag, was sich für alle ändert.",
    fr: "Écrivez ici ce qui est nouveau, en quelques phrases courtes.\n\n**Pourquoi c’est important :** dites ce qui change pour tout le monde.",
    es: "Escribe aquí la novedad en pocas frases cortas.\n\n**Por qué importa:** di qué cambia para todos.",
    ru: "Коротко напишите здесь, что нового.\n\n**Почему это важно:** что меняется для всех.",
    "zh-Hans": "在这里用几句简短的话写下新消息。\n\n**为什么重要：** 说明对大家有什么变化。",
  },
  footer: { en: "The team", ar: "الفريق", de: "Das Team", fr: "L’équipe", es: "El equipo", ru: "Команда", "zh-Hans": "管理团队" },
  more: { en: "Read more", ar: "اقرأ المزيد", de: "Mehr lesen", fr: "En savoir plus", es: "Leer más", ru: "Подробнее", "zh-Hans": "阅读更多" },
};

// --- event ------------------------------------------------------------------------

const EVENT = {
  title: { en: "## 🎮 Game night", ar: "## 🎮 ليلة الألعاب", de: "## 🎮 Spieleabend", fr: "## 🎮 Soirée jeux", es: "## 🎮 Noche de juegos", ru: "## 🎮 Игровой вечер", "zh-Hans": "## 🎮 游戏之夜" },
  when: { en: "**When:**", ar: "**متى:**", de: "**Wann:**", fr: "**Quand :**", es: "**Cuándo:**", ru: "**Когда:**", "zh-Hans": "**时间：**" },
  where: { en: "**Where:** the voice channel", ar: "**أين:** القناة الصوتية", de: "**Wo:** im Sprachkanal", fr: "**Où :** le salon vocal", es: "**Dónde:** el canal de voz", ru: "**Где:** голосовой канал", "zh-Hans": "**地点：** 语音频道" },
  what: { en: "**What:** bring your friends and your best game!", ar: "**ماذا:** أحضر أصدقاءك وأفضل لعبة لديك!", de: "**Was:** Bring deine Freunde und dein bestes Spiel mit!", fr: "**Quoi :** venez avec vos amis et votre meilleur jeu !", es: "**Qué:** ¡trae a tus amigos y tu mejor juego!", ru: "**Что:** зовите друзей и берите любимую игру!", "zh-Hans": "**内容：** 带上朋友和你最拿手的游戏！" },
  vote: {
    en: "React below: ✅ I'm in · 🤔 Maybe · ❌ Can't make it",
    ar: "تفاعل في الأسفل: ✅ سأحضر · 🤔 ربما · ❌ لن أستطيع",
    de: "Reagiere unten: ✅ Bin dabei · 🤔 Vielleicht · ❌ Kann nicht",
    fr: "Réagissez ci-dessous : ✅ Je viens · 🤔 Peut-être · ❌ Je ne peux pas",
    es: "Reacciona abajo: ✅ Voy · 🤔 Quizá · ❌ No puedo",
    ru: "Отметьтесь ниже: ✅ Буду · 🤔 Может быть · ❌ Не смогу",
    "zh-Hans": "请在下方回应：✅ 参加 · 🤔 也许 · ❌ 来不了",
  },
};

// --- poll ---------------------------------------------------------------------------

const POLL = {
  body: {
    en: "## 📊 Poll: what should we play next?\n1️⃣ First choice\n2️⃣ Second choice\n3️⃣ Third choice\n\n*Vote with the reactions below. One vote each, please.*",
    ar: "## 📊 تصويت: ماذا نلعب بعد ذلك؟\n1️⃣ الخيار الأول\n2️⃣ الخيار الثاني\n3️⃣ الخيار الثالث\n\n*صوّت بالتفاعلات في الأسفل. صوت واحد لكل شخص من فضلك.*",
    de: "## 📊 Umfrage: Was spielen wir als Nächstes?\n1️⃣ Erste Wahl\n2️⃣ Zweite Wahl\n3️⃣ Dritte Wahl\n\n*Stimme mit den Reaktionen unten ab. Bitte nur eine Stimme pro Person.*",
    fr: "## 📊 Sondage : à quoi jouons-nous ensuite ?\n1️⃣ Premier choix\n2️⃣ Deuxième choix\n3️⃣ Troisième choix\n\n*Votez avec les réactions ci-dessous. Un vote par personne, merci.*",
    es: "## 📊 Encuesta: ¿a qué jugamos ahora?\n1️⃣ Primera opción\n2️⃣ Segunda opción\n3️⃣ Tercera opción\n\n*Vota con las reacciones de abajo. Un voto por persona, por favor.*",
    ru: "## 📊 Опрос: во что играем дальше?\n1️⃣ Первый вариант\n2️⃣ Второй вариант\n3️⃣ Третий вариант\n\n*Голосуйте реакциями ниже. Один голос на человека.*",
    "zh-Hans": "## 📊 投票：接下来玩什么？\n1️⃣ 第一个选项\n2️⃣ 第二个选项\n3️⃣ 第三个选项\n\n*请用下方的回应投票，每人一票。*",
  },
};

// --- update / changelog -------------------------------------------------------------------

const UPDATE = {
  title: { en: "## 🛠️ Update 1.2", ar: "## 🛠️ التحديث 1.2", de: "## 🛠️ Update 1.2", fr: "## 🛠️ Mise à jour 1.2", es: "## 🛠️ Actualización 1.2", ru: "## 🛠️ Обновление 1.2", "zh-Hans": "## 🛠️ 1.2 版更新" },
  added: {
    en: "### ✨ New\n- The first new thing\n- The second new thing",
    ar: "### ✨ الجديد\n- الميزة الجديدة الأولى\n- الميزة الجديدة الثانية",
    de: "### ✨ Neu\n- Die erste Neuerung\n- Die zweite Neuerung",
    fr: "### ✨ Nouveau\n- La première nouveauté\n- La deuxième nouveauté",
    es: "### ✨ Novedades\n- La primera novedad\n- La segunda novedad",
    ru: "### ✨ Новое\n- Первое нововведение\n- Второе нововведение",
    "zh-Hans": "### ✨ 新增\n- 第一项新内容\n- 第二项新内容",
  },
  fixed: {
    en: "### 🐛 Fixed\n- A problem that is gone now",
    ar: "### 🐛 الإصلاحات\n- مشكلة لم تعد موجودة",
    de: "### 🐛 Behoben\n- Ein Problem, das jetzt weg ist",
    fr: "### 🐛 Corrigé\n- Un problème qui a disparu",
    es: "### 🐛 Corregido\n- Un problema que ya no existe",
    ru: "### 🐛 Исправлено\n- Проблема, которой больше нет",
    "zh-Hans": "### 🐛 修复\n- 一个已解决的问题",
  },
  thanks: {
    en: "Thanks for your reports and ideas!",
    ar: "شكرًا على بلاغاتكم وأفكاركم!",
    de: "Danke für eure Meldungen und Ideen!",
    fr: "Merci pour vos signalements et vos idées !",
    es: "¡Gracias por vuestros avisos e ideas!",
    ru: "Спасибо за ваши отчёты и идеи!",
    "zh-Hans": "感谢大家的反馈和建议！",
  },
  notes: { en: "Full notes", ar: "الملاحظات كاملة", de: "Alle Details", fr: "Notes complètes", es: "Notas completas", ru: "Все изменения", "zh-Hans": "完整说明" },
};

// --- giveaway ---------------------------------------------------------------------------

const GIVEAWAY = {
  title: { en: "🎁 Giveaway!", ar: "🎁 مسابقة وجوائز!", de: "🎁 Gewinnspiel!", fr: "🎁 Concours !", es: "🎁 ¡Sorteo!", ru: "🎁 Розыгрыш!", "zh-Hans": "🎁 抽奖活动！" },
  body: {
    en: "**Prize:** write the prize here\n**Ends:** {ends}\n\nReact with 🎉 to enter. Good luck!",
    ar: "**الجائزة:** اكتب الجائزة هنا\n**ينتهي:** {ends}\n\nتفاعل بـ 🎉 للمشاركة. بالتوفيق!",
    de: "**Preis:** Schreib den Preis hierhin\n**Ende:** {ends}\n\nReagiere mit 🎉, um mitzumachen. Viel Glück!",
    fr: "**Lot :** écrivez le lot ici\n**Fin :** {ends}\n\nRéagissez avec 🎉 pour participer. Bonne chance !",
    es: "**Premio:** escribe aquí el premio\n**Termina:** {ends}\n\nReacciona con 🎉 para participar. ¡Suerte!",
    ru: "**Приз:** напишите приз здесь\n**Итоги:** {ends}\n\nПоставьте 🎉, чтобы участвовать. Удачи!",
    "zh-Hans": "**奖品：** 在这里写下奖品\n**截止：** 周日 18:00\n\n回应 🎉 即可参加，祝你好运！",
  },
  footer: {
    en: "One winner, chosen at random",
    ar: "فائز واحد يُختار عشوائيًا",
    de: "Ein Gewinner, zufällig gezogen",
    fr: "Un gagnant, tiré au sort",
    es: "Un ganador, elegido al azar",
    ru: "Один победитель, выбранный случайно",
    "zh-Hans": "随机抽取一名获奖者",
  },
};

// --- live stream ----------------------------------------------------------------------------

const LIVE = {
  content: { en: "🔴 **We're live!**", ar: "🔴 **البث مباشر الآن!**", de: "🔴 **Wir sind live!**", fr: "🔴 **On est en direct !**", es: "🔴 **¡Estamos en directo!**", ru: "🔴 **Мы в эфире!**", "zh-Hans": "🔴 **直播开始啦！**" },
  title: { en: "### Streaming now", ar: "### نبث الآن", de: "### Jetzt im Stream", fr: "### En direct maintenant", es: "### Emitiendo ahora", ru: "### Сейчас в эфире", "zh-Hans": "### 正在直播" },
  body: {
    en: "Come and hang out, ask questions and play along.",
    ar: "تعال وشاركنا، اطرح أسئلتك والعب معنا.",
    de: "Komm vorbei, stell Fragen und spiel mit.",
    fr: "Venez discuter, poser vos questions et jouer avec nous.",
    es: "Ven a pasar el rato, pregunta y juega con nosotros.",
    ru: "Заходите пообщаться, задать вопросы и поиграть вместе.",
    "zh-Hans": "快来一起聊天、提问、一起玩吧。",
  },
  watch: { en: "Watch", ar: "شاهد", de: "Ansehen", fr: "Regarder", es: "Ver", ru: "Смотреть", "zh-Hans": "观看" },
};

// --- maintenance ------------------------------------------------------------------------------

const MAINTENANCE = {
  title: { en: "🔧 Planned maintenance", ar: "🔧 صيانة مجدولة", de: "🔧 Geplante Wartung", fr: "🔧 Maintenance prévue", es: "🔧 Mantenimiento programado", ru: "🔧 Плановые работы", "zh-Hans": "🔧 计划维护" },
  body: {
    en: "Our services will be offline for a short time. Thank you for your patience.",
    ar: "ستتوقف خدماتنا لوقت قصير. شكرًا على صبركم.",
    de: "Unsere Dienste sind kurz nicht erreichbar. Danke für eure Geduld.",
    fr: "Nos services seront indisponibles pendant un court moment. Merci de votre patience.",
    es: "Nuestros servicios estarán fuera de línea un rato. Gracias por tu paciencia.",
    ru: "Наши сервисы ненадолго будут недоступны. Спасибо за терпение.",
    "zh-Hans": "我们的服务将短暂停止，感谢大家的耐心。",
  },
  starts: { en: "Starts", ar: "البداية", de: "Beginn", fr: "Début", es: "Empieza", ru: "Начало", "zh-Hans": "开始时间" },
  length: { en: "Duration", ar: "المدة", de: "Dauer", fr: "Durée", es: "Duración", ru: "Длительность", "zh-Hans": "持续时间" },
  lengthIs: { en: "About one hour", ar: "نحو ساعة", de: "Etwa eine Stunde", fr: "Environ une heure", es: "Una hora aprox.", ru: "Около часа", "zh-Hans": "约一小时" },
};

// --- links ---------------------------------------------------------------------------------------

const LINKS = {
  title: { en: "## 🔗 Useful links", ar: "## 🔗 روابط مفيدة", de: "## 🔗 Nützliche Links", fr: "## 🔗 Liens utiles", es: "## 🔗 Enlaces útiles", ru: "## 🔗 Полезные ссылки", "zh-Hans": "## 🔗 实用链接" },
  body: {
    en: "Everything you need, in one place.",
    ar: "كل ما تحتاجه في مكان واحد.",
    de: "Alles, was du brauchst, an einem Ort.",
    fr: "Tout ce qu’il vous faut, au même endroit.",
    es: "Todo lo que necesitas, en un solo lugar.",
    ru: "Всё нужное в одном месте.",
    "zh-Hans": "你需要的一切，都在这里。",
  },
  site: { en: "Website", ar: "الموقع", de: "Website", fr: "Site web", es: "Sitio web", ru: "Сайт", "zh-Hans": "网站" },
  rules: { en: "Rules", ar: "القواعد", de: "Regeln", fr: "Règles", es: "Normas", ru: "Правила", "zh-Hans": "规则" },
  help: { en: "Support", ar: "الدعم", de: "Hilfe", fr: "Assistance", es: "Ayuda", ru: "Поддержка", "zh-Hans": "帮助" },
};

// --- detailed rules -------------------------------------------------------------------

const RULES = {
  title: { en: "## 📜 Server rules", ar: "## 📜 قواعد الخادم", de: "## 📜 Serverregeln", fr: "## 📜 Règles du serveur", es: "## 📜 Normas del servidor", ru: "## 📜 Правила сервера", "zh-Hans": "## 📜 服务器规则" },
  intro: {
    en: "Please read these before you post. They apply in every channel, in voice, and in private messages with members.",
    ar: "يُرجى قراءتها قبل أن تكتب. تسري في كل القنوات، وفي المحادثات الصوتية، وفي الرسائل الخاصة مع الأعضاء.",
    de: "Bitte lies sie, bevor du schreibst. Sie gelten in jedem Kanal, im Sprachchat und in privaten Nachrichten mit Mitgliedern.",
    fr: "Merci de les lire avant d’écrire. Elles s’appliquent dans chaque salon, en vocal et dans les messages privés entre membres.",
    es: "Léelas antes de escribir. Se aplican en todos los canales, en voz y en los mensajes privados con miembros.",
    ru: "Прочитайте их, прежде чем писать. Они действуют во всех каналах, в голосовых и в личных сообщениях участникам.",
    "zh-Hans": "发言前请先阅读。这些规则适用于所有频道、语音聊天以及与成员的私信。",
  },
  list: {
    en: "1. **Respect everyone.** No insults, hate, threats or harassment.\n2. **Keep it safe.** Nothing adult, violent or illegal.\n3. **No spam.** No floods, chain messages or needless pings.\n4. **No advertising** without the team's OK, here or in private messages.\n5. **Protect privacy.** Never share someone's details or pictures without consent.\n6. **Use the right channel.** Read each channel's topic first.\n7. **One account each.** Don't dodge a mute or a ban.\n8. **Listen to the team.** Question a decision privately and calmly.",
    ar: "1. **احترم الجميع.** لا إهانات ولا كراهية ولا تهديد ولا تحرّش.\n2. **حافظ على الأمان.** لا محتوى للبالغين ولا عنف ولا ما يخالف القانون.\n3. **لا رسائل مزعجة.** لا إغراق ولا رسائل متسلسلة ولا إشارات بلا داعٍ.\n4. **لا إعلانات** دون موافقة الفريق، هنا أو في الرسائل الخاصة.\n5. **احمِ الخصوصية.** لا تنشر بيانات أحد أو صوره دون إذنه.\n6. **استخدم القناة المناسبة.** اقرأ موضوع كل قناة أولًا.\n7. **حساب واحد لكل شخص.** لا تتهرّب من كتم أو حظر.\n8. **استمع إلى الفريق.** ناقش أي قرار على انفراد وبهدوء.",
    de: "1. **Respektiere alle.** Keine Beleidigungen, kein Hass, keine Drohungen oder Belästigung.\n2. **Bleib sicher.** Nichts für Erwachsene, nichts Gewalttätiges oder Illegales.\n3. **Kein Spam.** Keine Fluten, Kettenbriefe oder unnötigen Pings.\n4. **Keine Werbung** ohne Erlaubnis des Teams, hier oder privat.\n5. **Schütze die Privatsphäre.** Teile keine Daten oder Bilder anderer ohne Zustimmung.\n6. **Nutze den richtigen Kanal.** Lies zuerst das Thema des Kanals.\n7. **Ein Konto pro Person.** Umgehe keine Stummschaltung oder Sperre.\n8. **Hör auf das Team.** Hinterfrage Entscheidungen privat und ruhig.",
    fr: "1. **Respectez tout le monde.** Pas d’insultes, de haine, de menaces ni de harcèlement.\n2. **Restez prudent.** Rien pour adultes, de violent ou d’illégal.\n3. **Pas de spam.** Pas de flood, de chaînes ni de mentions inutiles.\n4. **Pas de publicité** sans l’accord de l’équipe, ici ou en privé.\n5. **Protégez la vie privée.** Ne partagez jamais les infos ou photos de quelqu’un sans son accord.\n6. **Utilisez le bon salon.** Lisez d’abord le sujet de chaque salon.\n7. **Un compte par personne.** Ne contournez pas une sourdine ou un bannissement.\n8. **Écoutez l’équipe.** Contestez une décision en privé et calmement.",
    es: "1. **Respeta a todos.** Nada de insultos, odio, amenazas ni acoso.\n2. **Mantén la seguridad.** Nada para adultos, violento ni ilegal.\n3. **Nada de spam.** Sin inundar, cadenas ni menciones innecesarias.\n4. **Nada de publicidad** sin permiso del equipo, aquí o en privado.\n5. **Protege la privacidad.** No compartas datos ni fotos de nadie sin su permiso.\n6. **Usa el canal correcto.** Lee primero el tema de cada canal.\n7. **Una cuenta por persona.** No evites un silencio ni un baneo.\n8. **Escucha al equipo.** Cuestiona una decisión en privado y con calma.",
    ru: "1. **Уважайте всех.** Без оскорблений, ненависти, угроз и травли.\n2. **Безопасность.** Ничего для взрослых, жестокого или незаконного.\n3. **Без спама.** Без флуда, цепочек и лишних упоминаний.\n4. **Без рекламы** без согласия команды — ни здесь, ни в личных сообщениях.\n5. **Берегите личное.** Не публикуйте чужие данные и фото без согласия.\n6. **Пишите по теме канала.** Сначала прочитайте его описание.\n7. **Один аккаунт на человека.** Не обходите мут или бан.\n8. **Слушайте команду.** Решения обсуждайте лично и спокойно.",
    "zh-Hans": "1. **尊重他人。** 禁止辱骂、仇恨、威胁和骚扰。\n2. **注意安全。** 禁止成人、暴力或违法内容。\n3. **禁止刷屏。** 不要刷屏、发连锁信息或无故提及他人。\n4. **禁止广告。** 未经管理团队同意，不得在此或私信中打广告。\n5. **保护隐私。** 未经同意，不得分享他人的个人信息或照片。\n6. **在正确的频道发言。** 先阅读每个频道的主题。\n7. **每人一个账号。** 不得用小号逃避禁言或封禁。\n8. **听从管理团队。** 如对决定有异议，请私下冷静沟通。",
  },
  steps: {
    en: "### If a rule is broken\n⚠️ Warning → 🔇 Mute → ⛔ Ban\nSerious cases can go straight to a ban.",
    ar: "### عند مخالفة قاعدة\n⚠️ تنبيه ← 🔇 كتم ← ⛔ حظر\nالحالات الخطيرة قد تؤدي إلى الحظر مباشرة.",
    de: "### Wenn eine Regel gebrochen wird\n⚠️ Verwarnung → 🔇 Stummschaltung → ⛔ Sperre\nSchwere Fälle führen direkt zur Sperre.",
    fr: "### En cas d’infraction\n⚠️ Avertissement → 🔇 Sourdine → ⛔ Bannissement\nLes cas graves peuvent mener directement au bannissement.",
    es: "### Si se rompe una norma\n⚠️ Aviso → 🔇 Silencio → ⛔ Baneo\nLos casos graves pueden llevar directamente al baneo.",
    ru: "### За нарушения\n⚠️ Предупреждение → 🔇 Мут → ⛔ Бан\nЗа серьёзные нарушения — сразу бан.",
    "zh-Hans": "### 违反规则时\n⚠️ 警告 → 🔇 禁言 → ⛔ 封禁\n情节严重者可直接封禁。",
  },
  agree: {
    en: "React with ✅ to show you've read the rules.",
    ar: "تفاعل بـ ✅ لتُظهر أنك قرأت القواعد.",
    de: "Reagiere mit ✅, um zu zeigen, dass du die Regeln gelesen hast.",
    fr: "Réagissez avec ✅ pour montrer que vous avez lu les règles.",
    es: "Reacciona con ✅ para mostrar que has leído las normas.",
    ru: "Поставьте ✅, чтобы показать, что прочитали правила.",
    "zh-Hans": "回应 ✅ 表示你已阅读规则。",
  },
};

// --- frequently asked questions -----------------------------------------------------------

const FAQ = {
  title: { en: "## ❓ Frequently asked questions", ar: "## ❓ الأسئلة الشائعة", de: "## ❓ Häufige Fragen", fr: "## ❓ Questions fréquentes", es: "## ❓ Preguntas frecuentes", ru: "## ❓ Частые вопросы", "zh-Hans": "## ❓ 常见问题" },
  qa: [
    {
      en: "**How do I get a role?**\nFollow the steps in the roles channel, or ask a team member.",
      ar: "**كيف أحصل على دور؟**\nاتّبع الخطوات في قناة الأدوار، أو اسأل أحد أعضاء الفريق.",
      de: "**Wie bekomme ich eine Rolle?**\nFolge den Schritten im Rollen-Kanal oder frag jemanden aus dem Team.",
      fr: "**Comment obtenir un rôle ?**\nSuivez les étapes du salon des rôles, ou demandez à un membre de l’équipe.",
      es: "**¿Cómo consigo un rol?**\nSigue los pasos del canal de roles o pregunta a alguien del equipo.",
      ru: "**Как получить роль?**\nСледуйте шагам в канале ролей или спросите кого-то из команды.",
      "zh-Hans": "**如何获得身份组？**\n按照身份组频道中的步骤操作，或询问管理团队成员。",
    },
    {
      en: "**Where do I report a problem?**\nUse the Report option on the message, or write to the team privately.",
      ar: "**أين أبلّغ عن مشكلة؟**\nاستخدم خيار الإبلاغ في الرسالة، أو راسل الفريق على انفراد.",
      de: "**Wo melde ich ein Problem?**\nNutze „Melden“ an der Nachricht oder schreib dem Team privat.",
      fr: "**Où signaler un problème ?**\nUtilisez l’option Signaler sur le message, ou écrivez à l’équipe en privé.",
      es: "**¿Dónde informo de un problema?**\nUsa la opción Denunciar del mensaje o escribe al equipo en privado.",
      ru: "**Куда сообщить о проблеме?**\nНажмите «Пожаловаться» на сообщении или напишите команде лично.",
      "zh-Hans": "**在哪里报告问题？**\n使用消息上的“举报”选项，或私信管理团队。",
    },
    {
      en: "**Can I invite my friends?**\nOf course! Share the server's invite link. Everyone follows the same rules.",
      ar: "**هل يمكنني دعوة أصدقائي؟**\nبالتأكيد! شارك رابط دعوة الخادم. والجميع يلتزم بالقواعد نفسها.",
      de: "**Darf ich Freunde einladen?**\nNatürlich! Teile den Einladungslink. Für alle gelten dieselben Regeln.",
      fr: "**Puis-je inviter mes amis ?**\nBien sûr ! Partagez le lien d’invitation. Les mêmes règles valent pour tous.",
      es: "**¿Puedo invitar a mis amigos?**\n¡Claro! Comparte el enlace de invitación. Todos siguen las mismas normas.",
      ru: "**Можно позвать друзей?**\nКонечно! Поделитесь ссылкой-приглашением. Правила для всех одни.",
      "zh-Hans": "**可以邀请朋友吗？**\n当然！分享服务器的邀请链接即可，所有人都遵守同样的规则。",
    },
    {
      en: "**How can I help?**\nTake part, welcome new members and share ideas in the suggestions channel.",
      ar: "**كيف يمكنني المساعدة؟**\nشارك في النقاشات، ورحّب بالأعضاء الجدد، وشارك أفكارك في قناة الاقتراحات.",
      de: "**Wie kann ich helfen?**\nMach mit, begrüße neue Mitglieder und teile Ideen im Vorschlagskanal.",
      fr: "**Comment aider ?**\nParticipez, accueillez les nouveaux et partagez vos idées dans le salon des suggestions.",
      es: "**¿Cómo puedo ayudar?**\nParticipa, da la bienvenida a los nuevos y comparte ideas en el canal de sugerencias.",
      ru: "**Как помочь серверу?**\nУчаствуйте, встречайте новичков и делитесь идеями в канале предложений.",
      "zh-Hans": "**我能帮上什么忙？**\n积极参与、欢迎新成员，并在建议频道分享你的想法。",
    },
  ],
  more: {
    en: "Still have a question? The team is happy to help.",
    ar: "ما زال لديك سؤال؟ يسعد الفريق مساعدتك.",
    de: "Noch eine Frage? Das Team hilft gern.",
    fr: "Encore une question ? L’équipe est là pour vous aider.",
    es: "¿Te queda alguna duda? El equipo te ayuda con gusto.",
    ru: "Остались вопросы? Команда с радостью поможет.",
    "zh-Hans": "还有问题？管理团队很乐意帮忙。",
  },
  ask: { en: "Ask the team", ar: "اسأل الفريق", de: "Team fragen", fr: "Demander à l’équipe", es: "Preguntar al equipo", ru: "Спросить команду", "zh-Hans": "咨询管理团队" },
};

// --- roles guide --------------------------------------------------------------------------

const ROLES = {
  title: { en: "🏷️ Server roles", ar: "🏷️ أدوار الخادم", de: "🏷️ Rollen auf dem Server", fr: "🏷️ Les rôles du serveur", es: "🏷️ Roles del servidor", ru: "🏷️ Роли сервера", "zh-Hans": "🏷️ 服务器身份组" },
  intro: {
    en: "What each role means and how people get it.",
    ar: "ماذا يعني كل دور وكيف يحصل عليه الأعضاء.",
    de: "Was jede Rolle bedeutet und wie man sie bekommt.",
    fr: "Ce que signifie chaque rôle et comment l’obtenir.",
    es: "Qué significa cada rol y cómo se consigue.",
    ru: "Что означает каждая роль и как её получить.",
    "zh-Hans": "每个身份组的含义以及获得方式。",
  },
  list: [
    [
      { en: "👑 Owner", ar: "👑 المالك", de: "👑 Inhaber", fr: "👑 Propriétaire", es: "👑 Propietario", ru: "👑 Владелец", "zh-Hans": "👑 服主" },
      { en: "Runs the server and has the final word.", ar: "يدير الخادم وله الكلمة الأخيرة.", de: "Leitet den Server und hat das letzte Wort.", fr: "Gère le serveur et a le dernier mot.", es: "Dirige el servidor y tiene la última palabra.", ru: "Управляет сервером, последнее слово за ним.", "zh-Hans": "管理服务器，拥有最终决定权。" },
    ],
    [
      { en: "🛡️ Moderators", ar: "🛡️ المشرفون", de: "🛡️ Moderation", fr: "🛡️ Modérateurs", es: "🛡️ Moderadores", ru: "🛡️ Модераторы", "zh-Hans": "🛡️ 版主" },
      { en: "Keep the chat friendly and handle reports.", ar: "يحافظون على جو ودّي ويتابعون البلاغات.", de: "Halten den Chat freundlich und bearbeiten Meldungen.", fr: "Veillent à une ambiance amicale et traitent les signalements.", es: "Mantienen un ambiente amable y atienden las denuncias.", ru: "Следят за порядком и разбирают жалобы.", "zh-Hans": "维护友好的聊天氛围并处理举报。" },
    ],
    [
      { en: "🎉 Event team", ar: "🎉 فريق الفعاليات", de: "🎉 Event-Team", fr: "🎉 Équipe événements", es: "🎉 Equipo de eventos", ru: "🎉 Команда ивентов", "zh-Hans": "🎉 活动团队" },
      { en: "Plan game nights, tournaments and giveaways.", ar: "يخطّطون لليالي الألعاب والبطولات والمسابقات.", de: "Planen Spieleabende, Turniere und Gewinnspiele.", fr: "Organisent soirées jeux, tournois et concours.", es: "Organizan noches de juegos, torneos y sorteos.", ru: "Проводят игровые вечера, турниры и розыгрыши.", "zh-Hans": "策划游戏之夜、锦标赛和抽奖活动。" },
    ],
    [
      { en: "⭐ Active members", ar: "⭐ الأعضاء النشطون", de: "⭐ Aktive Mitglieder", fr: "⭐ Membres actifs", es: "⭐ Miembros activos", ru: "⭐ Активные участники", "zh-Hans": "⭐ 活跃成员" },
      { en: "Given by the team to people who take part a lot.", ar: "يمنحه الفريق لمن يشاركون كثيرًا.", de: "Vergibt das Team an Leute, die viel mitmachen.", fr: "Attribué par l’équipe aux membres très présents.", es: "Lo da el equipo a quienes participan mucho.", ru: "Команда выдаёт тем, кто активно участвует.", "zh-Hans": "由管理团队授予经常参与的成员。" },
    ],
    [
      { en: "🎮 Members", ar: "🎮 الأعضاء", de: "🎮 Mitglieder", fr: "🎮 Membres", es: "🎮 Miembros", ru: "🎮 Участники", "zh-Hans": "🎮 成员" },
      { en: "Everyone who joined. Welcome!", ar: "كل من انضم إلينا. أهلًا بك!", de: "Alle, die beigetreten sind. Willkommen!", fr: "Toutes les personnes qui nous ont rejoints. Bienvenue !", es: "Todos los que se han unido. ¡Bienvenidos!", ru: "Все, кто присоединился. Добро пожаловать!", "zh-Hans": "所有加入的人。欢迎！" },
    ],
  ],
  footer: {
    en: "Roles are given by the team. Please don't ask for one.",
    ar: "يمنح الفريق الأدوار. يُرجى عدم طلبها.",
    de: "Rollen vergibt das Team. Bitte nicht danach fragen.",
    fr: "Les rôles sont attribués par l’équipe. Merci de ne pas en demander.",
    es: "Los roles los da el equipo. Por favor, no los pidas.",
    ru: "Роли выдаёт команда. Пожалуйста, не просите их.",
    "zh-Hans": "身份组由管理团队授予，请勿索要。",
  },
};

// --- team recruitment ------------------------------------------------------------------------

const RECRUIT = {
  title: { en: "## 🙋 Join the team!", ar: "## 🙋 انضم إلى الفريق!", de: "## 🙋 Werde Teil des Teams!", fr: "## 🙋 Rejoignez l’équipe !", es: "## 🙋 ¡Únete al equipo!", ru: "## 🙋 Присоединяйтесь к команде!", "zh-Hans": "## 🙋 加入我们的团队！" },
  intro: {
    en: "Love this community and want to help shape it? We're looking for kind, active people.",
    ar: "تحب هذا المجتمع وتريد المساهمة في تطويره؟ نبحث عن أشخاص لطفاء ونشطين.",
    de: "Du magst diese Community und willst sie mitgestalten? Wir suchen freundliche, aktive Leute.",
    fr: "Vous aimez cette communauté et voulez l’aider à grandir ? Nous cherchons des personnes bienveillantes et actives.",
    es: "¿Te encanta esta comunidad y quieres ayudar a darle forma? Buscamos gente amable y activa.",
    ru: "Любите это сообщество и хотите помочь ему расти? Мы ищем доброжелательных и активных людей.",
    "zh-Hans": "喜欢这个社区并想帮助它成长？我们正在寻找友善、活跃的伙伴。",
  },
  open: {
    en: "**Open roles**\n🛡️ Moderators · 🎉 Event hosts · 🎨 Designers",
    ar: "**الأدوار المتاحة**\n🛡️ مشرفون · 🎉 منظّمو فعاليات · 🎨 مصمّمون",
    de: "**Offene Rollen**\n🛡️ Moderation · 🎉 Event-Leitung · 🎨 Design",
    fr: "**Postes ouverts**\n🛡️ Modération · 🎉 Animation · 🎨 Graphisme",
    es: "**Puestos abiertos**\n🛡️ Moderación · 🎉 Eventos · 🎨 Diseño",
    ru: "**Открытые роли**\n🛡️ Модераторы · 🎉 Ведущие ивентов · 🎨 Дизайнеры",
    "zh-Hans": "**开放职位**\n🛡️ 版主 · 🎉 活动主持 · 🎨 设计师",
  },
  needs: {
    en: "**What you need**\n- Active most days\n- Calm, fair and patient\n- You know the rules well",
    ar: "**ما نحتاجه منك**\n- أن تكون نشطًا معظم الأيام\n- أن تكون هادئًا وعادلًا وصبورًا\n- أن تعرف القواعد جيدًا",
    de: "**Was du mitbringst**\n- An den meisten Tagen aktiv\n- Ruhig, fair und geduldig\n- Du kennst die Regeln gut",
    fr: "**Ce qu’il faut**\n- Être actif la plupart des jours\n- Être calme, juste et patient\n- Bien connaître les règles",
    es: "**Qué necesitas**\n- Estar activo casi todos los días\n- Ser tranquilo, justo y paciente\n- Conocer bien las normas",
    ru: "**Что нужно**\n- Бывать онлайн почти каждый день\n- Спокойствие, справедливость и терпение\n- Хорошо знать правила",
    "zh-Hans": "**我们希望你**\n- 大多数日子都在线活跃\n- 冷静、公正、有耐心\n- 熟悉服务器规则",
  },
  how: {
    en: "**How to apply**\nPress Apply and fill in the short form. We answer every application.",
    ar: "**طريقة التقديم**\nاضغط «قدّم الآن» واملأ النموذج القصير. نردّ على كل طلب.",
    de: "**So bewirbst du dich**\nDrück auf „Bewerben“ und füll das kurze Formular aus. Wir antworten auf jede Bewerbung.",
    fr: "**Comment postuler**\nAppuyez sur Postuler et remplissez le court formulaire. Nous répondons à chaque candidature.",
    es: "**Cómo aplicar**\nPulsa Aplicar y rellena el breve formulario. Respondemos a todas las solicitudes.",
    ru: "**Как подать заявку**\nНажмите «Подать заявку» и заполните короткую форму. Мы отвечаем на каждую.",
    "zh-Hans": "**如何申请**\n点击“申请”并填写简短表单。每份申请我们都会回复。",
  },
  apply: { en: "Apply", ar: "قدّم الآن", de: "Bewerben", fr: "Postuler", es: "Aplicar", ru: "Подать заявку", "zh-Hans": "申请" },
};

// --- tournament ---------------------------------------------------------------------------------

const TOURNAMENT = {
  title: { en: "## 🏆 Tournament: game name", ar: "## 🏆 بطولة: اسم اللعبة", de: "## 🏆 Turnier: Name des Spiels", fr: "## 🏆 Tournoi : nom du jeu", es: "## 🏆 Torneo: nombre del juego", ru: "## 🏆 Турнир: название игры", "zh-Hans": "## 🏆 锦标赛：游戏名称" },
  starts: { en: "**Starts:**", ar: "**البداية:**", de: "**Start:**", fr: "**Début :**", es: "**Empieza:**", ru: "**Начало:**", "zh-Hans": "**开始：**" },
  format: {
    en: "**Format:** 5 vs 5, single elimination",
    ar: "**النظام:** 5 ضد 5، خروج المغلوب",
    de: "**Modus:** 5 gegen 5, K.-o.-System",
    fr: "**Format :** 5 contre 5, élimination directe",
    es: "**Formato:** 5 contra 5, eliminación directa",
    ru: "**Формат:** 5 на 5, на выбывание",
    "zh-Hans": "**赛制：** 5 对 5，单败淘汰",
  },
  prize: {
    en: "**Prize:** 🥇 write the prize for the winning team",
    ar: "**الجائزة:** 🥇 اكتب جائزة الفريق الفائز",
    de: "**Preis:** 🥇 Schreib den Preis für das Siegerteam",
    fr: "**Lot :** 🥇 écrivez le lot de l’équipe gagnante",
    es: "**Premio:** 🥇 escribe el premio del equipo ganador",
    ru: "**Приз:** 🥇 напишите приз для команды-победителя",
    "zh-Hans": "**奖品：** 🥇 写下冠军队伍的奖品",
  },
  join: {
    en: "### How to join\n1. Build a team of five.\n2. Press **Register** before the start.\n3. Be in the voice channel 15 minutes early.",
    ar: "### طريقة المشاركة\n1. كوّن فريقًا من خمسة لاعبين.\n2. اضغط **سجّل** قبل البداية.\n3. كن في القناة الصوتية قبل الموعد بـ 15 دقيقة.",
    de: "### So machst du mit\n1. Stell ein Team aus fünf Leuten zusammen.\n2. Drück vor dem Start auf **Anmelden**.\n3. Sei 15 Minuten vorher im Sprachkanal.",
    fr: "### Comment participer\n1. Formez une équipe de cinq.\n2. Appuyez sur **S’inscrire** avant le début.\n3. Soyez dans le salon vocal 15 minutes avant.",
    es: "### Cómo participar\n1. Forma un equipo de cinco.\n2. Pulsa **Inscribirse** antes del inicio.\n3. Entra al canal de voz 15 minutos antes.",
    ru: "### Как участвовать\n1. Соберите команду из пяти человек.\n2. Нажмите **Регистрация** до начала.\n3. Будьте в голосовом канале за 15 минут.",
    "zh-Hans": "### 如何参加\n1. 组建一支五人队伍。\n2. 在开始前点击**报名**。\n3. 提前 15 分钟进入语音频道。",
  },
  register: { en: "Register", ar: "سجّل", de: "Anmelden", fr: "S’inscrire", es: "Inscribirse", ru: "Регистрация", "zh-Hans": "报名" },
  rules: { en: "Tournament rules", ar: "قواعد البطولة", de: "Turnierregeln", fr: "Règlement du tournoi", es: "Reglas del torneo", ru: "Правила турнира", "zh-Hans": "比赛规则" },
};

// --- partners -------------------------------------------------------------------------------------

const PARTNERS = {
  title: { en: "## 🤝 Our partners", ar: "## 🤝 شركاؤنا", de: "## 🤝 Unsere Partner", fr: "## 🤝 Nos partenaires", es: "## 🤝 Nuestros socios", ru: "## 🤝 Наши партнёры", "zh-Hans": "## 🤝 合作伙伴" },
  intro: {
    en: "Communities we work with. Pay them a visit!",
    ar: "مجتمعات نتعاون معها. تفضّل بزيارتها!",
    de: "Communities, mit denen wir zusammenarbeiten. Schau mal vorbei!",
    fr: "Les communautés avec qui nous travaillons. Allez leur rendre visite !",
    es: "Comunidades con las que colaboramos. ¡Hazles una visita!",
    ru: "Сообщества, с которыми мы дружим. Загляните к ним!",
    "zh-Hans": "与我们合作的社区，欢迎前去看看！",
  },
  name: { en: "**Partner name**", ar: "**اسم الشريك**", de: "**Name des Partners**", fr: "**Nom du partenaire**", es: "**Nombre del socio**", ru: "**Название партнёра**", "zh-Hans": "**合作伙伴名称**" },
  about: {
    en: "One sentence about who they are and what they do.",
    ar: "جملة واحدة عن هويتهم وما يقدّمونه.",
    de: "Ein Satz dazu, wer sie sind und was sie machen.",
    fr: "Une phrase sur qui ils sont et ce qu’ils font.",
    es: "Una frase sobre quiénes son y qué hacen.",
    ru: "Одно предложение о том, кто они и чем занимаются.",
    "zh-Hans": "用一句话介绍他们是谁、做什么。",
  },
  visit: { en: "Visit", ar: "زيارة", de: "Besuchen", fr: "Visiter", es: "Visitar", ru: "Перейти", "zh-Hans": "访问" },
  ask: {
    en: "-# Want to partner with us? Write to the team.",
    ar: "-# تريد أن تصبح شريكًا لنا؟ راسل الفريق.",
    de: "-# Du willst Partner werden? Schreib dem Team.",
    fr: "-# Envie de devenir partenaire ? Écrivez à l’équipe.",
    es: "-# ¿Quieres ser nuestro socio? Escribe al equipo.",
    ru: "-# Хотите стать партнёром? Напишите команде.",
    "zh-Hans": "-# 想与我们合作？请联系管理团队。",
  },
};


export const TEMPLATES: readonly Template[] = [
  {
    id: "welcome",
    icon: "hand-wave",
    name: { en: "Welcome and rules", ar: "ترحيب وقواعد", de: "Willkommen und Regeln", fr: "Bienvenue et règles", es: "Bienvenida y normas", ru: "Приветствие и правила", "zh-Hans": "欢迎与规则" },
    about: {
      en: "A card that greets new members and lists the rules.",
      ar: "بطاقة ترحّب بالأعضاء الجدد وتعرض القواعد.",
      de: "Eine Karte, die neue Mitglieder begrüßt und die Regeln zeigt.",
      fr: "Une carte qui accueille les nouveaux et liste les règles.",
      es: "Una tarjeta que da la bienvenida y muestra las normas.",
      ru: "Карточка с приветствием и правилами.",
      "zh-Hans": "欢迎新成员并列出规则的卡片。",
    },
    build: (l) => {
      const m = emptyMessage();
      m.blocks = [card("#E0195F", [text(WELCOME.title[l]), text(WELCOME.intro[l]), line(), text(WELCOME.rules[l]), line(), text(WELCOME.thanks[l])])];
      m.reactions = ["👋"];
      return m;
    },
  },
  {
    id: "announcement",
    icon: "megaphone",
    name: { en: "Announcement", ar: "إعلان", de: "Ankündigung", fr: "Annonce", es: "Anuncio", ru: "Объявление", "zh-Hans": "公告" },
    about: {
      en: "News in a coloured embed, with a button to read more.",
      ar: "خبر في تضمين ملوّن مع زر لقراءة المزيد.",
      de: "Neuigkeiten in einem farbigen Embed, mit Knopf zum Weiterlesen.",
      fr: "Une nouvelle dans un embed coloré, avec un bouton pour en savoir plus.",
      es: "Una noticia en un embed de color, con botón para leer más.",
      ru: "Новость в цветной карточке с кнопкой «Подробнее».",
      "zh-Hans": "彩色嵌入中的消息，附带“阅读更多”按钮。",
    },
    build: (l) => {
      const m = emptyMessage();
      m.embeds = [
        { ...emptyEmbed(), colour: "#E0195F", title: NEWS.title[l], description: NEWS.body[l], footerText: NEWS.footer[l], timestamp: new Date().toISOString() },
      ];
      m.blocks = [buttons(button(NEWS.more[l], "https://example.com/news", "📰"))];
      return m;
    },
  },
  {
    id: "event",
    icon: "calendar",
    name: { en: "Event", ar: "فعالية", de: "Veranstaltung", fr: "Événement", es: "Evento", ru: "Событие", "zh-Hans": "活动" },
    about: {
      en: "When, where and what, with ✅ 🤔 ❌ to answer.",
      ar: "متى وأين وماذا، مع ✅ 🤔 ❌ للرد.",
      de: "Wann, wo und was, mit ✅ 🤔 ❌ zum Antworten.",
      fr: "Quand, où et quoi, avec ✅ 🤔 ❌ pour répondre.",
      es: "Cuándo, dónde y qué, con ✅ 🤔 ❌ para responder.",
      ru: "Когда, где и что — с ответами ✅ 🤔 ❌.",
      "zh-Hans": "时间、地点和内容，用 ✅ 🤔 ❌ 回应。",
    },
    build: (l) => {
      const m = emptyMessage();
      m.blocks = [card("#5865F2", [text(EVENT.title[l]), section([`${EVENT.when[l]} ${stamp(next(5, 20))}`, EVENT.where[l], EVENT.what[l]]), line(), text(EVENT.vote[l])])];
      m.reactions = ["✅", "🤔", "❌"];
      m.restrictReactions = true;
      return m;
    },
  },
  {
    id: "poll",
    icon: "poll",
    name: { en: "Reaction poll", ar: "تصويت بالتفاعلات", de: "Umfrage per Reaktion", fr: "Sondage par réactions", es: "Encuesta con reacciones", ru: "Опрос реакциями", "zh-Hans": "回应投票" },
    about: {
      en: "Three choices; only the poll's reactions can be added.",
      ar: "ثلاثة خيارات؛ لا يمكن إضافة سوى تفاعلات التصويت.",
      de: "Drei Optionen; nur die Reaktionen der Umfrage sind möglich.",
      fr: "Trois choix ; seules les réactions du sondage sont possibles.",
      es: "Tres opciones; solo se pueden añadir las reacciones de la encuesta.",
      ru: "Три варианта; можно ставить только реакции опроса.",
      "zh-Hans": "三个选项；只能添加投票所用的回应。",
    },
    build: (l) => {
      const m = emptyMessage();
      m.blocks = [card("#F5A623", [text(POLL.body[l])])];
      m.reactions = ["1️⃣", "2️⃣", "3️⃣"];
      m.restrictReactions = true;
      return m;
    },
  },
  {
    id: "update",
    icon: "wrench",
    name: { en: "Update notes", ar: "ملاحظات التحديث", de: "Update-Notizen", fr: "Notes de mise à jour", es: "Notas de la actualización", ru: "Список изменений", "zh-Hans": "更新说明" },
    about: {
      en: "What's new and what's fixed, in a green card.",
      ar: "الجديد والإصلاحات في بطاقة خضراء.",
      de: "Neues und Behobenes in einer grünen Karte.",
      fr: "Nouveautés et corrections dans une carte verte.",
      es: "Novedades y correcciones en una tarjeta verde.",
      ru: "Новое и исправленное в зелёной карточке.",
      "zh-Hans": "绿色卡片中列出新增与修复内容。",
    },
    build: (l) => {
      const m = emptyMessage();
      m.blocks = [
        card("#2ECC71", [text(UPDATE.title[l]), text(UPDATE.added[l]), text(UPDATE.fixed[l]), line(), text(UPDATE.thanks[l])]),
        buttons(button(UPDATE.notes[l], "https://example.com/changelog", "📄")),
      ];
      return m;
    },
  },
  {
    id: "giveaway",
    icon: "gift",
    name: { en: "Giveaway", ar: "مسابقة وجوائز", de: "Gewinnspiel", fr: "Concours", es: "Sorteo", ru: "Розыгрыш", "zh-Hans": "抽奖" },
    about: {
      en: "The prize and the end time; people enter with 🎉.",
      ar: "الجائزة وموعد الانتهاء؛ يشارك الناس بـ 🎉.",
      de: "Preis und Ende; man macht mit 🎉 mit.",
      fr: "Le lot et la date de fin ; on participe avec 🎉.",
      es: "El premio y el final; se participa con 🎉.",
      ru: "Приз и дата итогов; участвуют через 🎉.",
      "zh-Hans": "奖品和截止时间；回应 🎉 即可参加。",
    },
    build: (l) => {
      const m = emptyMessage();
      m.embeds = [{ ...emptyEmbed(), colour: "#F5A623", title: GIVEAWAY.title[l], description: GIVEAWAY.body[l].replace("{ends}", stamp(next(0, 18))), footerText: GIVEAWAY.footer[l] }];
      m.reactions = ["🎉"];
      m.restrictReactions = true;
      return m;
    },
  },
  {
    id: "live",
    icon: "live",
    name: { en: "Going live", ar: "بث مباشر", de: "Live-Stream", fr: "En direct", es: "En directo", ru: "Прямой эфир", "zh-Hans": "直播通知" },
    about: {
      en: "Tell everyone a stream started, with a Watch button.",
      ar: "أخبر الجميع ببدء البث، مع زر للمشاهدة.",
      de: "Sag allen, dass ein Stream läuft, mit Knopf zum Ansehen.",
      fr: "Prévenez que le direct a commencé, avec un bouton Regarder.",
      es: "Avisa de que empezó el directo, con un botón Ver.",
      ru: "Сообщите о начале эфира, с кнопкой «Смотреть».",
      "zh-Hans": "通知大家直播开始，附带“观看”按钮。",
    },
    build: (l) => {
      const m = emptyMessage();
      m.content = LIVE.content[l];
      m.blocks = [card("#D92D2D", [section([LIVE.title[l], LIVE.body[l]], button(LIVE.watch[l], "https://example.com/live", "📺"))])];
      return m;
    },
  },
  {
    id: "maintenance",
    icon: "alert",
    name: { en: "Maintenance notice", ar: "إشعار صيانة", de: "Wartungshinweis", fr: "Avis de maintenance", es: "Aviso de mantenimiento", ru: "Уведомление о работах", "zh-Hans": "维护通知" },
    about: {
      en: "When it starts and how long it takes, side by side.",
      ar: "موعد البداية والمدة جنبًا إلى جنب.",
      de: "Beginn und Dauer nebeneinander.",
      fr: "Le début et la durée, côte à côte.",
      es: "Inicio y duración, uno al lado del otro.",
      ru: "Начало и длительность рядом.",
      "zh-Hans": "并排显示开始时间与持续时间。",
    },
    build: (l) => {
      const m = emptyMessage();
      m.embeds = [
        {
          ...emptyEmbed(),
          colour: "#D92D2D",
          title: MAINTENANCE.title[l],
          description: MAINTENANCE.body[l],
          fields: [
            { ...emptyField(), name: MAINTENANCE.starts[l], value: stamp(next(6, 10)), inline: true },
            { ...emptyField(), name: MAINTENANCE.length[l], value: MAINTENANCE.lengthIs[l], inline: true },
          ],
        },
      ];
      return m;
    },
  },
  {
    id: "links",
    icon: "link",
    name: { en: "Links card", ar: "بطاقة روابط", de: "Link-Karte", fr: "Carte de liens", es: "Tarjeta de enlaces", ru: "Карточка ссылок", "zh-Hans": "链接卡片" },
    about: {
      en: "Your site, rules and support as buttons.",
      ar: "موقعك وقواعدك والدعم كأزرار.",
      de: "Website, Regeln und Hilfe als Knöpfe.",
      fr: "Votre site, les règles et l’assistance en boutons.",
      es: "Tu web, las normas y la ayuda como botones.",
      ru: "Сайт, правила и поддержка кнопками.",
      "zh-Hans": "以按钮形式展示网站、规则和帮助。",
    },
    build: (l) => {
      const m = emptyMessage();
      m.blocks = [
        card("#55DCC8", [
          text(LINKS.title[l]),
          text(LINKS.body[l]),
          buttons(
            button(LINKS.site[l], "https://example.com", "🌐"),
            button(LINKS.rules[l], "https://example.com/rules", "📜"),
            button(LINKS.help[l], "https://example.com/support", "💬"),
          ),
        ]),
      ];
      return m;
    },
  },
  {
    id: "rules",
    icon: "rules",
    name: { en: "Detailed rules", ar: "قواعد مفصّلة", de: "Ausführliche Regeln", fr: "Règlement détaillé", es: "Normas detalladas", ru: "Подробные правила", "zh-Hans": "详细规则" },
    about: {
      en: "Eight clear rules, what happens when one is broken, and ✅ to confirm.",
      ar: "ثماني قواعد واضحة، وما يحدث عند مخالفتها، و✅ للتأكيد.",
      de: "Acht klare Regeln, was bei Verstößen passiert, und ✅ zum Bestätigen.",
      fr: "Huit règles claires, les sanctions, et ✅ pour confirmer.",
      es: "Ocho normas claras, qué pasa si se rompen y ✅ para confirmar.",
      ru: "Восемь чётких правил, последствия нарушений и ✅ для подтверждения.",
      "zh-Hans": "八条清晰的规则、违规后果，以及用 ✅ 确认。",
    },
    build: (l) => {
      const m = emptyMessage();
      m.blocks = [card("#E0195F", [text(RULES.title[l]), text(RULES.intro[l]), line(), text(RULES.list[l]), line(), text(RULES.steps[l]), text(RULES.agree[l])])];
      m.reactions = ["✅"];
      m.restrictReactions = true;
      return m;
    },
  },
  {
    id: "faq",
    icon: "question",
    name: { en: "FAQ", ar: "الأسئلة الشائعة", de: "Häufige Fragen", fr: "Questions fréquentes", es: "Preguntas frecuentes", ru: "Частые вопросы", "zh-Hans": "常见问题" },
    about: {
      en: "Common questions with short answers, and a help button.",
      ar: "أسئلة شائعة بإجابات قصيرة، مع زر للمساعدة.",
      de: "Häufige Fragen mit kurzen Antworten und einem Hilfe-Knopf.",
      fr: "Les questions courantes, des réponses courtes et un bouton d’aide.",
      es: "Preguntas comunes con respuestas breves y un botón de ayuda.",
      ru: "Частые вопросы с короткими ответами и кнопкой помощи.",
      "zh-Hans": "常见问题与简短解答，附带帮助按钮。",
    },
    build: (l) => {
      const m = emptyMessage();
      m.blocks = [
        card("#5865F2", [
          text(FAQ.title[l]),
          ...FAQ.qa.map((x) => text(x[l])),
          line(),
          section([FAQ.more[l]], button(FAQ.ask[l], "https://example.com/support", "💬")),
        ]),
      ];
      return m;
    },
  },
  {
    id: "roles",
    icon: "badge",
    name: { en: "Roles guide", ar: "دليل الأدوار", de: "Rollenübersicht", fr: "Guide des rôles", es: "Guía de roles", ru: "Роли сервера", "zh-Hans": "身份组说明" },
    about: {
      en: "What each role means, in a clear list.",
      ar: "معنى كل دور في قائمة واضحة.",
      de: "Was jede Rolle bedeutet, übersichtlich aufgelistet.",
      fr: "Le sens de chaque rôle, dans une liste claire.",
      es: "Qué significa cada rol, en una lista clara.",
      ru: "Что значит каждая роль — понятным списком.",
      "zh-Hans": "以清晰的列表说明每个身份组的含义。",
    },
    build: (l) => {
      const m = emptyMessage();
      m.embeds = [
        {
          ...emptyEmbed(),
          colour: "#E67E22",
          title: ROLES.title[l],
          description: ROLES.intro[l],
          fields: ROLES.list.map(([name, value]) => ({ ...emptyField(), name: name![l], value: value![l] })),
          footerText: ROLES.footer[l],
        },
      ];
      return m;
    },
  },
  {
    id: "recruit",
    icon: "recruit",
    name: { en: "Join the team", ar: "انضم إلى الفريق", de: "Team gesucht", fr: "Recrutement", es: "Reclutamiento", ru: "Набор в команду", "zh-Hans": "招募团队成员" },
    about: {
      en: "Open roles, what you need and an Apply button.",
      ar: "الأدوار المتاحة والشروط وزر للتقديم.",
      de: "Offene Rollen, Voraussetzungen und ein Knopf zum Bewerben.",
      fr: "Les postes ouverts, les attentes et un bouton Postuler.",
      es: "Puestos abiertos, requisitos y un botón para aplicar.",
      ru: "Открытые роли, требования и кнопка заявки.",
      "zh-Hans": "开放职位、要求以及“申请”按钮。",
    },
    build: (l) => {
      const m = emptyMessage();
      m.blocks = [
        card("#9B59B6", [
          text(RECRUIT.title[l]),
          text(RECRUIT.intro[l]),
          line(),
          text(RECRUIT.open[l]),
          text(RECRUIT.needs[l]),
          line(),
          section([RECRUIT.how[l]], button(RECRUIT.apply[l], "https://example.com/apply", "📝")),
        ]),
      ];
      return m;
    },
  },
  {
    id: "tournament",
    icon: "game",
    name: { en: "Tournament", ar: "بطولة", de: "Turnier", fr: "Tournoi", es: "Torneo", ru: "Турнир", "zh-Hans": "锦标赛" },
    about: {
      en: "Start time in each reader's zone, format, prize and Register.",
      ar: "موعد البداية بتوقيت كل قارئ، والنظام، والجائزة، وزر التسجيل.",
      de: "Startzeit in der Zeitzone jedes Lesers, Modus, Preis und Anmeldung.",
      fr: "L’heure dans le fuseau de chacun, le format, le lot et l’inscription.",
      es: "Hora de inicio en la zona de cada lector, formato, premio e inscripción.",
      ru: "Время начала в поясе читателя, формат, приз и регистрация.",
      "zh-Hans": "按读者时区显示的开始时间、赛制、奖品和报名按钮。",
    },
    build: (l) => {
      const m = emptyMessage();
      m.blocks = [
        card("#F1C40F", [
          text(TOURNAMENT.title[l]),
          section([`${TOURNAMENT.starts[l]} ${stamp(next(6, 18))}`, TOURNAMENT.format[l], TOURNAMENT.prize[l]]),
          line(),
          text(TOURNAMENT.join[l]),
          buttons(
            button(TOURNAMENT.register[l], "https://example.com/register", "📝"),
            button(TOURNAMENT.rules[l], "https://example.com/tournament-rules", "📜"),
          ),
        ]),
      ];
      m.reactions = ["🔥"];
      return m;
    },
  },
  {
    id: "partners",
    icon: "partners",
    name: { en: "Partners", ar: "الشركاء", de: "Partner", fr: "Partenaires", es: "Socios", ru: "Партнёры", "zh-Hans": "合作伙伴" },
    about: {
      en: "Communities you work with, each with a Visit button.",
      ar: "المجتمعات التي تتعاون معها، لكل منها زر زيارة.",
      de: "Communities, mit denen ihr zusammenarbeitet, je mit Knopf.",
      fr: "Les communautés partenaires, chacune avec un bouton Visiter.",
      es: "Comunidades con las que colaboras, cada una con un botón.",
      ru: "Сообщества-партнёры, у каждого кнопка перехода.",
      "zh-Hans": "合作社区，每个都带有“访问”按钮。",
    },
    build: (l) => {
      const m = emptyMessage();
      m.blocks = [
        card("#3498DB", [
          text(PARTNERS.title[l]),
          text(PARTNERS.intro[l]),
          line(),
          ...[1, 2, 3].map((n) => section([PARTNERS.name[l], PARTNERS.about[l]], button(PARTNERS.visit[l], `https://example.com/partner-${n}`, "🔗"))),
          line(),
          text(PARTNERS.ask[l]),
        ]),
      ];
      return m;
    },
  },
];

/** Does the design still carry the template's example links? */
export function hasExampleLinks(message: DraftMessage): boolean {
  return /https:\/\/example\.com/.test(JSON.stringify(message));
}
