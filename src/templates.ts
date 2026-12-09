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
  when: { en: "**When:** Friday, 20:00", ar: "**متى:** الجمعة، الساعة 20:00", de: "**Wann:** Freitag, 20:00 Uhr", fr: "**Quand :** vendredi, 20 h", es: "**Cuándo:** viernes, 20:00", ru: "**Когда:** пятница, 20:00", "zh-Hans": "**时间：** 周五 20:00" },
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
    en: "**Prize:** write the prize here\n**Ends:** Sunday, 18:00\n\nReact with 🎉 to enter. Good luck!",
    ar: "**الجائزة:** اكتب الجائزة هنا\n**ينتهي:** الأحد، الساعة 18:00\n\nتفاعل بـ 🎉 للمشاركة. بالتوفيق!",
    de: "**Preis:** Schreib den Preis hierhin\n**Ende:** Sonntag, 18:00 Uhr\n\nReagiere mit 🎉, um mitzumachen. Viel Glück!",
    fr: "**Lot :** écrivez le lot ici\n**Fin :** dimanche, 18 h\n\nRéagissez avec 🎉 pour participer. Bonne chance !",
    es: "**Premio:** escribe aquí el premio\n**Termina:** domingo, 18:00\n\nReacciona con 🎉 para participar. ¡Suerte!",
    ru: "**Приз:** напишите приз здесь\n**Итоги:** воскресенье, 18:00\n\nПоставьте 🎉, чтобы участвовать. Удачи!",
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
  startsAt: { en: "Saturday, 10:00 UTC", ar: "السبت، 10:00 بالتوقيت العالمي", de: "Samstag, 10:00 UTC", fr: "Samedi, 10 h UTC", es: "Sábado, 10:00 UTC", ru: "Суббота, 10:00 UTC", "zh-Hans": "周六 10:00（UTC）" },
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
      m.blocks = [card("#5865F2", [text(EVENT.title[l]), section([EVENT.when[l], EVENT.where[l], EVENT.what[l]]), line(), text(EVENT.vote[l])])];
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
      m.embeds = [{ ...emptyEmbed(), colour: "#F5A623", title: GIVEAWAY.title[l], description: GIVEAWAY.body[l], footerText: GIVEAWAY.footer[l] }];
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
            { ...emptyField(), name: MAINTENANCE.starts[l], value: MAINTENANCE.startsAt[l], inline: true },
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
];

/** Does the design still carry the template's example links? */
export function hasExampleLinks(message: DraftMessage): boolean {
  return /https:\/\/example\.com/.test(JSON.stringify(message));
}
