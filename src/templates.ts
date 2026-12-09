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
  category: TemplateCategory;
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


// --- shared lines -------------------------------------------------------------------------

/** Now, in Unix seconds: for "posted on" lines that show in each reader's language */
const nowSeconds = (): number => Math.floor(Date.now() / 1000);

/** A small signature under a card */
const SIGN: L = {
  en: "Posted by the server team",
  ar: "من فريق الخادم",
  de: "Vom Serverteam",
  fr: "Publié par l’équipe du serveur",
  es: "Publicado por el equipo del servidor",
  ru: "От команды сервера",
  "zh-Hans": "由服务器管理团队发布",
};
const signature = (l: Lang): DraftBlock => text(`-# ${SIGN[l]} · <t:${nowSeconds()}:D>`);

const OPEN: L = { en: "Open", ar: "فتح", de: "Öffnen", fr: "Ouvrir", es: "Abrir", ru: "Открыть", "zh-Hans": "打开" };

// --- start here (welcome) -------------------------------------------------------------------

const START = {
  title: { en: "## 👋 Welcome to the server!", ar: "## 👋 أهلًا بك في الخادم!", de: "## 👋 Willkommen auf dem Server!", fr: "## 👋 Bienvenue sur le serveur !", es: "## 👋 ¡Bienvenido al servidor!", ru: "## 👋 Добро пожаловать на сервер!", "zh-Hans": "## 👋 欢迎来到本服务器！" },
  sub: {
    en: "-# Start here: three quick steps and you're in.",
    ar: "-# ابدأ من هنا: ثلاث خطوات سريعة وتصبح معنا.",
    de: "-# Starte hier: drei kurze Schritte und du bist dabei.",
    fr: "-# Commencez ici : trois étapes rapides et c’est parti.",
    es: "-# Empieza aquí: tres pasos rápidos y listo.",
    ru: "-# Начните здесь: три быстрых шага — и вы с нами.",
    "zh-Hans": "-# 从这里开始：三个简单步骤即可加入。",
  },
  steps: [
    {
      text: {
        en: "**1 · Read the rules**\nThey keep this place friendly for everyone.",
        ar: "**1 · اقرأ القواعد**\nتحافظ على هذا المكان ودّيًا للجميع.",
        de: "**1 · Lies die Regeln**\nSie halten diesen Ort für alle freundlich.",
        fr: "**1 · Lisez les règles**\nElles gardent cet endroit agréable pour tous.",
        es: "**1 · Lee las normas**\nMantienen este lugar agradable para todos.",
        ru: "**1 · Прочитайте правила**\nОни помогают сохранять дружелюбную атмосферу.",
        "zh-Hans": "**1 · 阅读规则**\n规则让这里对每个人都保持友好。",
      },
      label: { en: "Rules", ar: "القواعد", de: "Regeln", fr: "Règles", es: "Normas", ru: "Правила", "zh-Hans": "规则" },
      emoji: "📜",
      url: "https://example.com/rules",
    },
    {
      text: {
        en: "**2 · Pick your roles**\nChoose your games and interests to unlock channels.",
        ar: "**2 · اختر أدوارك**\nاختر ألعابك واهتماماتك لتظهر لك القنوات.",
        de: "**2 · Wähle deine Rollen**\nWähle Spiele und Interessen, um Kanäle freizuschalten.",
        fr: "**2 · Choisissez vos rôles**\nSélectionnez vos jeux et centres d’intérêt pour débloquer des salons.",
        es: "**2 · Elige tus roles**\nElige tus juegos e intereses para desbloquear canales.",
        ru: "**2 · Выберите роли**\nУкажите игры и интересы, чтобы открыть каналы.",
        "zh-Hans": "**2 · 选择身份组**\n选择你的游戏和兴趣，解锁更多频道。",
      },
      label: { en: "Roles", ar: "الأدوار", de: "Rollen", fr: "Rôles", es: "Roles", ru: "Роли", "zh-Hans": "身份组" },
      emoji: "🏷️",
      url: "https://example.com/roles",
    },
    {
      text: {
        en: "**3 · Say hello**\nIntroduce yourself — we'd love to meet you.",
        ar: "**3 · ألقِ التحية**\nعرّفنا بنفسك، يسعدنا التعرّف إليك.",
        de: "**3 · Sag Hallo**\nStell dich kurz vor, wir freuen uns auf dich.",
        fr: "**3 · Dites bonjour**\nPrésentez-vous, nous avons hâte de vous connaître.",
        es: "**3 · Saluda**\nPreséntate, nos encantará conocerte.",
        ru: "**3 · Поздоровайтесь**\nРасскажите о себе — мы рады знакомству.",
        "zh-Hans": "**3 · 打个招呼**\n介绍一下自己，我们很期待认识你。",
      },
      label: { en: "Introductions", ar: "التعارف", de: "Vorstellung", fr: "Présentations", es: "Presentaciones", ru: "Знакомство", "zh-Hans": "自我介绍" },
      emoji: "💬",
      url: "https://example.com/introductions",
    },
  ],
};

// --- announcement and updates -----------------------------------------------------------------

const KIND = {
  news: { en: "Announcement", ar: "إعلان", de: "Ankündigung", fr: "Annonce", es: "Anuncio", ru: "Объявление", "zh-Hans": "公告" },
  released: { en: "Released", ar: "صدر في", de: "Veröffentlicht am", fr: "Publiée le", es: "Publicada el", ru: "Выпущено", "zh-Hans": "发布于" },
};

const IMPROVED: L = {
  en: "### 🔧 Improved\n- Something that works better now",
  ar: "### 🔧 التحسينات\n- شيء صار يعمل بشكل أفضل",
  de: "### 🔧 Verbessert\n- Etwas, das jetzt besser funktioniert",
  fr: "### 🔧 Améliorations\n- Quelque chose qui fonctionne mieux",
  es: "### 🔧 Mejoras\n- Algo que ahora funciona mejor",
  ru: "### 🔧 Улучшено\n- То, что теперь работает лучше",
  "zh-Hans": "### 🔧 改进\n- 现在运行得更好的功能",
};

// --- event extras ------------------------------------------------------------------------------

const MARK: L = {
  en: "-# Mark your calendar — the time shows in your own time zone.",
  ar: "-# احفظ الموعد — يظهر الوقت بتوقيتك المحلي.",
  de: "-# Trag es dir ein — die Zeit erscheint in deiner Zeitzone.",
  fr: "-# Notez-le — l’heure s’affiche dans votre fuseau horaire.",
  es: "-# Apúntalo — la hora se muestra en tu zona horaria.",
  ru: "-# Запишите — время показано в вашем часовом поясе.",
  "zh-Hans": "-# 记下时间 — 时间按你所在的时区显示。",
};

const CLOSES: L = { en: "Voting closes ", ar: "ينتهي التصويت ", de: "Abstimmung endet ", fr: "Fin du vote ", es: "La votación cierra ", ru: "Голосование закроется ", "zh-Hans": "投票截止：" };
const APPS_CLOSE: L = { en: "Applications close ", ar: "يُغلق باب التقديم ", de: "Bewerbungsschluss ", fr: "Fin des candidatures ", es: "Las solicitudes cierran ", ru: "Приём заявок закроется ", "zh-Hans": "申请截止：" };
const STARTED_AT: L = { en: "Started at ", ar: "بدأ الساعة ", de: "Gestartet um ", fr: "Commencé à ", es: "Empezó a las ", ru: "Начало в ", "zh-Hans": "开始时间：" };

// --- links with a line each -------------------------------------------------------------------

const LINK_ABOUT = {
  site: { en: "News, guides and everything about us.", ar: "الأخبار والأدلة وكل ما يخصّنا.", de: "Neuigkeiten, Anleitungen und alles über uns.", fr: "Actualités, guides et tout sur nous.", es: "Noticias, guías y todo sobre nosotros.", ru: "Новости, гайды и всё о нас.", "zh-Hans": "新闻、指南以及关于我们的一切。" },
  rules: { en: "What's allowed here, in plain words.", ar: "ما المسموح به هنا، بكلمات واضحة.", de: "Was hier erlaubt ist, in klaren Worten.", fr: "Ce qui est permis ici, en mots simples.", es: "Qué está permitido aquí, en palabras claras.", ru: "Что здесь можно — простыми словами.", "zh-Hans": "用简单的话说明这里允许什么。" },
  help: { en: "Questions or problems? We're here to help.", ar: "لديك سؤال أو مشكلة؟ نحن هنا للمساعدة.", de: "Fragen oder Probleme? Wir helfen dir.", fr: "Une question ou un problème ? Nous sommes là.", es: "¿Dudas o problemas? Estamos para ayudarte.", ru: "Вопросы или проблемы? Мы поможем.", "zh-Hans": "有疑问或问题？我们随时帮忙。" },
};

// --- maintenance extras -------------------------------------------------------------------------

const AFFECTED = {
  name: { en: "Affected", ar: "ما يتأثر", de: "Betroffen", fr: "Concerné", es: "Afectado", ru: "Затронуто", "zh-Hans": "受影响" },
  value: { en: "Voice channels and file uploads", ar: "القنوات الصوتية ورفع الملفات", de: "Sprachkanäle und Datei-Uploads", fr: "Salons vocaux et envoi de fichiers", es: "Canales de voz y subida de archivos", ru: "Голосовые каналы и загрузка файлов", "zh-Hans": "语音频道和文件上传" },
};

// --- service status -----------------------------------------------------------------------------

const STATUS = {
  title: { en: "## 🟢 All systems operational", ar: "## 🟢 جميع الخدمات تعمل", de: "## 🟢 Alle Systeme laufen", fr: "## 🟢 Tous les services fonctionnent", es: "## 🟢 Todos los sistemas funcionan", ru: "## 🟢 Все системы работают", "zh-Hans": "## 🟢 所有服务运行正常" },
  updated: { en: "Last updated ", ar: "آخر تحديث ", de: "Zuletzt aktualisiert ", fr: "Dernière mise à jour ", es: "Última actualización ", ru: "Обновлено ", "zh-Hans": "最后更新：" },
  list: {
    en: "🟢 **Chat** — working normally\n🟢 **Voice** — working normally\n🟡 **File uploads** — slower than usual\n🟢 **Website** — working normally",
    ar: "🟢 **الدردشة** — تعمل بشكل طبيعي\n🟢 **الصوت** — يعمل بشكل طبيعي\n🟡 **رفع الملفات** — أبطأ من المعتاد\n🟢 **الموقع** — يعمل بشكل طبيعي",
    de: "🟢 **Chat** — läuft normal\n🟢 **Sprache** — läuft normal\n🟡 **Datei-Uploads** — langsamer als üblich\n🟢 **Website** — läuft normal",
    fr: "🟢 **Discussion** — fonctionne normalement\n🟢 **Vocal** — fonctionne normalement\n🟡 **Envoi de fichiers** — plus lent que d’habitude\n🟢 **Site web** — fonctionne normalement",
    es: "🟢 **Chat** — funciona con normalidad\n🟢 **Voz** — funciona con normalidad\n🟡 **Subida de archivos** — más lenta de lo habitual\n🟢 **Sitio web** — funciona con normalidad",
    ru: "🟢 **Чат** — работает нормально\n🟢 **Голос** — работает нормально\n🟡 **Загрузка файлов** — медленнее обычного\n🟢 **Сайт** — работает нормально",
    "zh-Hans": "🟢 **聊天** — 运行正常\n🟢 **语音** — 运行正常\n🟡 **文件上传** — 比平时慢\n🟢 **网站** — 运行正常",
  },
  legend: { en: "-# 🟢 Working · 🟡 Slow · 🔴 Down", ar: "-# 🟢 يعمل · 🟡 بطيء · 🔴 متوقف", de: "-# 🟢 Läuft · 🟡 Langsam · 🔴 Ausgefallen", fr: "-# 🟢 OK · 🟡 Lent · 🔴 En panne", es: "-# 🟢 Funciona · 🟡 Lento · 🔴 Caído", ru: "-# 🟢 Работает · 🟡 Медленно · 🔴 Не работает", "zh-Hans": "-# 🟢 正常 · 🟡 缓慢 · 🔴 中断" },
  page: { en: "Status page", ar: "صفحة الحالة", de: "Statusseite", fr: "Page d’état", es: "Página de estado", ru: "Страница статуса", "zh-Hans": "状态页面" },
};

// --- weekly schedule ----------------------------------------------------------------------------

const SCHEDULE = {
  title: { en: "## 📅 This week on the server", ar: "## 📅 هذا الأسبوع في الخادم", de: "## 📅 Diese Woche auf dem Server", fr: "## 📅 Cette semaine sur le serveur", es: "## 📅 Esta semana en el servidor", ru: "## 📅 На этой неделе на сервере", "zh-Hans": "## 📅 本周服务器活动" },
  sub: {
    en: "-# Every time shows in your own time zone.",
    ar: "-# تظهر كل المواعيد بتوقيتك المحلي.",
    de: "-# Alle Zeiten erscheinen in deiner Zeitzone.",
    fr: "-# Toutes les heures s’affichent dans votre fuseau horaire.",
    es: "-# Todas las horas se muestran en tu zona horaria.",
    ru: "-# Всё время показано в вашем часовом поясе.",
    "zh-Hans": "-# 所有时间均按你所在的时区显示。",
  },
  items: [
    { day: 1, hour: 20, name: { en: "🎮 **Game night**", ar: "🎮 **ليلة الألعاب**", de: "🎮 **Spieleabend**", fr: "🎮 **Soirée jeux**", es: "🎮 **Noche de juegos**", ru: "🎮 **Игровой вечер**", "zh-Hans": "🎮 **游戏之夜**" } },
    { day: 3, hour: 21, name: { en: "🎬 **Movie night**", ar: "🎬 **ليلة الأفلام**", de: "🎬 **Filmabend**", fr: "🎬 **Soirée cinéma**", es: "🎬 **Noche de cine**", ru: "🎬 **Киновечер**", "zh-Hans": "🎬 **电影之夜**" } },
    { day: 5, hour: 19, name: { en: "🏆 **Weekly tournament**", ar: "🏆 **البطولة الأسبوعية**", de: "🏆 **Wochenturnier**", fr: "🏆 **Tournoi hebdo**", es: "🏆 **Torneo semanal**", ru: "🏆 **Еженедельный турнир**", "zh-Hans": "🏆 **每周锦标赛**" } },
    { day: 0, hour: 18, name: { en: "🎙️ **Community talk**", ar: "🎙️ **جلسة المجتمع**", de: "🎙️ **Community-Talk**", fr: "🎙️ **Discussion communautaire**", es: "🎙️ **Charla de la comunidad**", ru: "🎙️ **Разговор с сообществом**", "zh-Hans": "🎙️ **社区闲聊**" } },
  ],
  tip: {
    en: "-# Join the voice channel a few minutes early.",
    ar: "-# انضم إلى القناة الصوتية قبل الموعد بدقائق.",
    de: "-# Komm ein paar Minuten früher in den Sprachkanal.",
    fr: "-# Rejoignez le salon vocal quelques minutes avant.",
    es: "-# Entra al canal de voz unos minutos antes.",
    ru: "-# Заходите в голосовой канал за пару минут.",
    "zh-Hans": "-# 请提前几分钟进入语音频道。",
  },
};

// --- winners ---------------------------------------------------------------------------------------

const WINNERS = {
  title: { en: "## 🏆 Congratulations to our winners!", ar: "## 🏆 تهانينا للفائزين!", de: "## 🏆 Glückwunsch an die Gewinner!", fr: "## 🏆 Félicitations aux gagnants !", es: "## 🏆 ¡Felicidades a los ganadores!", ru: "## 🏆 Поздравляем победителей!", "zh-Hans": "## 🏆 恭喜获奖者！" },
  results: { en: "Tournament results", ar: "نتائج البطولة", de: "Turnierergebnisse", fr: "Résultats du tournoi", es: "Resultados del torneo", ru: "Итоги турнира", "zh-Hans": "锦标赛结果" },
  podium: {
    en: "🥇 **First place** — team or player name\n🥈 **Second place** — team or player name\n🥉 **Third place** — team or player name",
    ar: "🥇 **المركز الأول** — اسم الفريق أو اللاعب\n🥈 **المركز الثاني** — اسم الفريق أو اللاعب\n🥉 **المركز الثالث** — اسم الفريق أو اللاعب",
    de: "🥇 **Platz 1** — Name des Teams oder Spielers\n🥈 **Platz 2** — Name des Teams oder Spielers\n🥉 **Platz 3** — Name des Teams oder Spielers",
    fr: "🥇 **1re place** — nom de l’équipe ou du joueur\n🥈 **2e place** — nom de l’équipe ou du joueur\n🥉 **3e place** — nom de l’équipe ou du joueur",
    es: "🥇 **Primer puesto** — nombre del equipo o jugador\n🥈 **Segundo puesto** — nombre del equipo o jugador\n🥉 **Tercer puesto** — nombre del equipo o jugador",
    ru: "🥇 **1 место** — название команды или игрока\n🥈 **2 место** — название команды или игрока\n🥉 **3 место** — название команды или игрока",
    "zh-Hans": "🥇 **第一名** — 队伍或玩家名称\n🥈 **第二名** — 队伍或玩家名称\n🥉 **第三名** — 队伍或玩家名称",
  },
  thanks: {
    en: "Thank you to everyone who played and cheered. See you at the next one!",
    ar: "شكرًا لكل من لعب وشجّع. نراكم في البطولة القادمة!",
    de: "Danke an alle, die gespielt und angefeuert haben. Bis zum nächsten Mal!",
    fr: "Merci à tous ceux qui ont joué et encouragé. À la prochaine !",
    es: "Gracias a todos los que jugaron y animaron. ¡Nos vemos en el próximo!",
    ru: "Спасибо всем, кто играл и болел. До встречи на следующем турнире!",
    "zh-Hans": "感谢所有参赛和加油的朋友，我们下次再见！",
  },
  note: {
    en: "-# Prizes are sent within 48 hours. Winners, check your messages.",
    ar: "-# تُرسَل الجوائز خلال 48 ساعة. أيها الفائزون، تفقّدوا رسائلكم.",
    de: "-# Preise werden innerhalb von 48 Stunden verschickt. Gewinner, schaut in eure Nachrichten.",
    fr: "-# Les lots sont envoyés sous 48 heures. Gagnants, vérifiez vos messages.",
    es: "-# Los premios se envían en 48 horas. Ganadores, revisad vuestros mensajes.",
    ru: "-# Призы отправим в течение 48 часов. Победители, проверьте сообщения.",
    "zh-Hans": "-# 奖品将在 48 小时内发放，获奖者请留意私信。",
  },
};

// --- categories for the gallery ------------------------------------------------------------------

export type TemplateCategory = "basics" | "news" | "events";
export const TEMPLATE_CATEGORIES: readonly TemplateCategory[] = ["basics", "news", "events"];


export const TEMPLATES: Template[] = [
  // ----- server basics -----
  {
    id: "welcome",
    category: "basics",
    icon: "hand-wave",
    name: { en: "Start here", ar: "ابدأ من هنا", de: "Starte hier", fr: "Commencez ici", es: "Empieza aquí", ru: "Начните здесь", "zh-Hans": "从这里开始" },
    about: {
      en: "A warm welcome with three clear first steps, each with its button.",
      ar: "ترحيب دافئ مع ثلاث خطوات أولى واضحة، لكل منها زر.",
      de: "Ein herzliches Willkommen mit drei klaren ersten Schritten, je mit Knopf.",
      fr: "Un accueil chaleureux en trois premières étapes, chacune avec son bouton.",
      es: "Una cálida bienvenida con tres primeros pasos claros, cada uno con su botón.",
      ru: "Тёплое приветствие и три понятных первых шага, у каждого своя кнопка.",
      "zh-Hans": "温馨的欢迎语和三个清晰的入门步骤，每步都有按钮。",
    },
    build: (l) => {
      const m = emptyMessage();
      m.blocks = [
        card("#E0195F", [
          text(START.title[l]),
          text(START.sub[l]),
          line(),
          ...START.steps.map((s) => section([s.text[l]], button(s.label[l], s.url, s.emoji))),
          line(),
          signature(l),
        ]),
      ];
      m.reactions = ["👋"];
      return m;
    },
  },
  {
    id: "rules",
    category: "basics",
    icon: "rules",
    name: { en: "Server rules", ar: "قواعد الخادم", de: "Serverregeln", fr: "Règles du serveur", es: "Normas del servidor", ru: "Правила сервера", "zh-Hans": "服务器规则" },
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
      m.blocks = [
        card("#E0195F", [text(RULES.title[l]), text(RULES.intro[l]), line(), text(RULES.list[l]), line(), text(RULES.steps[l]), line(), text(RULES.agree[l]), signature(l)]),
      ];
      m.reactions = ["✅"];
      m.restrictReactions = true;
      return m;
    },
  },
  {
    id: "faq",
    category: "basics",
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
      const qa = FAQ.qa.flatMap((x, i) => (i ? [line(), text(x[l])] : [text(x[l])]));
      m.blocks = [card("#5865F2", [text(FAQ.title[l]), line(true), ...qa, line(true), section([FAQ.more[l]], button(FAQ.ask[l], "https://example.com/support", "💬"))])];
      return m;
    },
  },
  {
    id: "roles",
    category: "basics",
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
    id: "links",
    category: "basics",
    icon: "link",
    name: { en: "Useful links", ar: "روابط مفيدة", de: "Nützliche Links", fr: "Liens utiles", es: "Enlaces útiles", ru: "Полезные ссылки", "zh-Hans": "实用链接" },
    about: {
      en: "Your site, rules and support, each on its own line with a button.",
      ar: "موقعك وقواعدك والدعم، كلٌّ في سطر مع زر.",
      de: "Website, Regeln und Hilfe, jeweils mit eigenem Knopf.",
      fr: "Votre site, les règles et l’aide, chacun avec son bouton.",
      es: "Tu web, las normas y la ayuda, cada una con su botón.",
      ru: "Сайт, правила и поддержка — у каждого своя кнопка.",
      "zh-Hans": "网站、规则和帮助，各占一行并配有按钮。",
    },
    build: (l) => {
      const m = emptyMessage();
      m.blocks = [
        card("#55DCC8", [
          text(LINKS.title[l]),
          text(`-# ${LINKS.body[l]}`),
          line(),
          section([`🌐 **${LINKS.site[l]}**`, LINK_ABOUT.site[l]], button(OPEN[l], "https://example.com", "")),
          section([`📜 **${LINKS.rules[l]}**`, LINK_ABOUT.rules[l]], button(OPEN[l], "https://example.com/rules", "")),
          section([`💬 **${LINKS.help[l]}**`, LINK_ABOUT.help[l]], button(OPEN[l], "https://example.com/support", "")),
        ]),
      ];
      return m;
    },
  },
  {
    id: "partners",
    category: "basics",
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
          text(`-# ${PARTNERS.intro[l]}`),
          line(),
          ...[1, 2, 3].map((n) => section([PARTNERS.name[l], PARTNERS.about[l]], button(PARTNERS.visit[l], `https://example.com/partner-${n}`, "🔗"))),
          line(),
          text(PARTNERS.ask[l]),
        ]),
      ];
      return m;
    },
  },
  {
    id: "recruit",
    category: "basics",
    icon: "recruit",
    name: { en: "Join the team", ar: "انضم إلى الفريق", de: "Team gesucht", fr: "Recrutement", es: "Reclutamiento", ru: "Набор в команду", "zh-Hans": "招募团队成员" },
    about: {
      en: "Open roles, what you need, a deadline and an Apply button.",
      ar: "الأدوار المتاحة والشروط وموعد الإغلاق وزر للتقديم.",
      de: "Offene Rollen, Voraussetzungen, Frist und ein Knopf zum Bewerben.",
      fr: "Les postes, les attentes, une date limite et un bouton Postuler.",
      es: "Puestos, requisitos, fecha límite y un botón para aplicar.",
      ru: "Открытые роли, требования, срок и кнопка заявки.",
      "zh-Hans": "开放职位、要求、截止时间以及“申请”按钮。",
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
          text(`-# ${APPS_CLOSE[l]}<t:${next(0, 23)}:R>`),
        ]),
      ];
      return m;
    },
  },

  // ----- news and updates -----
  {
    id: "announcement",
    category: "news",
    icon: "megaphone",
    name: { en: "Announcement", ar: "إعلان", de: "Ankündigung", fr: "Annonce", es: "Anuncio", ru: "Объявление", "zh-Hans": "公告" },
    about: {
      en: "Big news with today's date, why it matters, and a Read more button.",
      ar: "خبر مهم بتاريخ اليوم، ولماذا يهم، مع زر «اقرأ المزيد».",
      de: "Neuigkeiten mit Datum, warum sie wichtig sind, und „Mehr lesen“.",
      fr: "Une nouvelle datée, pourquoi elle compte, et un bouton En savoir plus.",
      es: "Una noticia con fecha, por qué importa y un botón Leer más.",
      ru: "Новость с датой, почему это важно, и кнопка «Подробнее».",
      "zh-Hans": "带日期的重要消息、为何重要，以及“阅读更多”按钮。",
    },
    build: (l) => {
      const m = emptyMessage();
      m.blocks = [
        card("#E0195F", [
          text(`## ${NEWS.title[l]}`),
          text(`-# ${KIND.news[l]} · <t:${nowSeconds()}:D>`),
          line(),
          text(NEWS.body[l]),
          line(),
          section([`-# ${SIGN[l]}`], button(NEWS.more[l], "https://example.com/news", "📰")),
        ]),
      ];
      return m;
    },
  },
  {
    id: "update",
    category: "news",
    icon: "wrench",
    name: { en: "Update notes", ar: "ملاحظات التحديث", de: "Update-Notizen", fr: "Notes de mise à jour", es: "Notas de la actualización", ru: "Список изменений", "zh-Hans": "更新说明" },
    about: {
      en: "New, improved and fixed, with the release date.",
      ar: "الجديد والتحسينات والإصلاحات مع تاريخ الإصدار.",
      de: "Neu, verbessert und behoben, mit Datum.",
      fr: "Nouveautés, améliorations et corrections, avec la date.",
      es: "Novedades, mejoras y correcciones, con la fecha.",
      ru: "Новое, улучшенное и исправленное, с датой выпуска.",
      "zh-Hans": "新增、改进和修复内容，附发布日期。",
    },
    build: (l) => {
      const m = emptyMessage();
      m.blocks = [
        card("#2ECC71", [
          text(UPDATE.title[l]),
          text(`-# ${KIND.released[l]} <t:${nowSeconds()}:D>`),
          line(),
          text(UPDATE.added[l]),
          text(IMPROVED[l]),
          text(UPDATE.fixed[l]),
          line(),
          section([UPDATE.thanks[l]], button(UPDATE.notes[l], "https://example.com/changelog", "📄")),
        ]),
      ];
      return m;
    },
  },
  {
    id: "maintenance",
    category: "news",
    icon: "alert",
    name: { en: "Maintenance notice", ar: "إشعار صيانة", de: "Wartungshinweis", fr: "Avis de maintenance", es: "Aviso de mantenimiento", ru: "Уведомление о работах", "zh-Hans": "维护通知" },
    about: {
      en: "When it starts, how long it takes and what is affected.",
      ar: "موعد البداية والمدة وما يتأثر.",
      de: "Beginn, Dauer und was betroffen ist.",
      fr: "Le début, la durée et ce qui est concerné.",
      es: "Inicio, duración y qué se ve afectado.",
      ru: "Начало, длительность и что затронуто.",
      "zh-Hans": "开始时间、持续时间和受影响的服务。",
    },
    build: (l) => {
      const m = emptyMessage();
      const at = next(6, 10);
      m.embeds = [
        {
          ...emptyEmbed(),
          colour: "#D92D2D",
          title: MAINTENANCE.title[l],
          description: MAINTENANCE.body[l],
          fields: [
            { ...emptyField(), name: MAINTENANCE.starts[l], value: `<t:${at}:F>\n<t:${at}:R>`, inline: true },
            { ...emptyField(), name: MAINTENANCE.length[l], value: MAINTENANCE.lengthIs[l], inline: true },
            { ...emptyField(), name: AFFECTED.name[l], value: AFFECTED.value[l], inline: false },
          ],
          footerText: SIGN[l],
        },
      ];
      return m;
    },
  },
  {
    id: "status",
    category: "news",
    icon: "check-circle",
    name: { en: "Service status", ar: "حالة الخدمات", de: "Dienststatus", fr: "État des services", es: "Estado del servicio", ru: "Статус сервисов", "zh-Hans": "服务状态" },
    about: {
      en: "What works and what doesn't, with coloured dots and a status page.",
      ar: "ما يعمل وما لا يعمل، بنقاط ملوّنة وصفحة للحالة.",
      de: "Was läuft und was nicht, mit farbigen Punkten und Statusseite.",
      fr: "Ce qui marche ou non, avec des pastilles de couleur et une page d’état.",
      es: "Qué funciona y qué no, con puntos de color y página de estado.",
      ru: "Что работает, а что нет — цветные точки и страница статуса.",
      "zh-Hans": "用彩色圆点显示各项服务是否正常，并附状态页面。",
    },
    build: (l) => {
      const m = emptyMessage();
      m.blocks = [
        card("#2ECC71", [
          text(STATUS.title[l]),
          text(`-# ${STATUS.updated[l]}<t:${nowSeconds()}:R>`),
          line(),
          text(STATUS.list[l]),
          line(),
          section([STATUS.legend[l]], button(STATUS.page[l], "https://example.com/status", "📈")),
        ]),
      ];
      return m;
    },
  },

  // ----- events and fun -----
  {
    id: "event",
    category: "events",
    icon: "calendar",
    name: { en: "Event", ar: "فعالية", de: "Event", fr: "Événement", es: "Evento", ru: "Событие", "zh-Hans": "活动" },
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
      m.blocks = [
        card("#5865F2", [
          text(EVENT.title[l]),
          text(MARK[l]),
          line(),
          section([`${EVENT.when[l]} ${stamp(next(5, 20))}`, EVENT.where[l], EVENT.what[l]]),
          line(),
          text(EVENT.vote[l]),
        ]),
      ];
      m.reactions = ["✅", "🤔", "❌"];
      m.restrictReactions = true;
      return m;
    },
  },
  {
    id: "schedule",
    category: "events",
    icon: "clock",
    name: { en: "Weekly schedule", ar: "جدول الأسبوع", de: "Wochenplan", fr: "Programme de la semaine", es: "Agenda semanal", ru: "План на неделю", "zh-Hans": "每周日程" },
    about: {
      en: "The week's events in order, each in the reader's own time zone.",
      ar: "فعاليات الأسبوع بالترتيب، كلٌّ بتوقيت القارئ.",
      de: "Die Events der Woche der Reihe nach, in der Zeitzone jedes Lesers.",
      fr: "Les événements de la semaine, dans le fuseau de chaque lecteur.",
      es: "Los eventos de la semana en orden, en la zona de cada lector.",
      ru: "События недели по порядку — в часовом поясе читателя.",
      "zh-Hans": "按顺序列出本周活动，按读者时区显示时间。",
    },
    build: (l) => {
      const m = emptyMessage();
      const items = SCHEDULE.items.map((x) => ({ at: next(x.day, x.hour), name: x.name[l] })).sort((a, b) => a.at - b.at);
      m.blocks = [
        card("#5865F2", [
          text(SCHEDULE.title[l]),
          text(SCHEDULE.sub[l]),
          line(),
          ...items.map((x) => text(`${x.name}\n<t:${x.at}:F> · <t:${x.at}:R>`)),
          line(),
          text(SCHEDULE.tip[l]),
        ]),
      ];
      return m;
    },
  },
  {
    id: "tournament",
    category: "events",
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
          text(MARK[l]),
          line(),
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
    id: "giveaway",
    category: "events",
    icon: "gift",
    name: { en: "Giveaway", ar: "مسابقة وجوائز", de: "Gewinnspiel", fr: "Concours", es: "Sorteo", ru: "Розыгрыш", "zh-Hans": "抽奖" },
    about: {
      en: "The prize and a live end time; people enter with 🎉.",
      ar: "الجائزة وموعد انتهاء حي؛ يشارك الناس بـ 🎉.",
      de: "Preis und Ende als Live-Zeit; man macht mit 🎉 mit.",
      fr: "Le lot et une fin en temps réel ; on participe avec 🎉.",
      es: "El premio y el final en vivo; se participa con 🎉.",
      ru: "Приз и живое время итогов; участвуют через 🎉.",
      "zh-Hans": "奖品和实时截止时间；回应 🎉 即可参加。",
    },
    build: (l) => {
      const m = emptyMessage();
      m.blocks = [
        card("#F5A623", [
          text(`## ${GIVEAWAY.title[l]}`),
          line(),
          text(GIVEAWAY.body[l].replace("{ends}", stamp(next(0, 18)))),
          line(),
          text(`-# ${GIVEAWAY.footer[l]}`),
        ]),
      ];
      m.reactions = ["🎉"];
      m.restrictReactions = true;
      return m;
    },
  },
  {
    id: "poll",
    category: "events",
    icon: "poll",
    name: { en: "Reaction poll", ar: "تصويت بالتفاعلات", de: "Umfrage per Reaktion", fr: "Sondage par réactions", es: "Encuesta con reacciones", ru: "Опрос реакциями", "zh-Hans": "回应投票" },
    about: {
      en: "Three choices and a closing time; only the poll's reactions can be added.",
      ar: "ثلاثة خيارات وموعد إغلاق؛ لا يمكن إضافة سوى تفاعلات التصويت.",
      de: "Drei Optionen und ein Ende; nur die Reaktionen der Umfrage sind möglich.",
      fr: "Trois choix et une heure de fin ; seules les réactions du sondage sont possibles.",
      es: "Tres opciones y hora de cierre; solo se pueden añadir las reacciones de la encuesta.",
      ru: "Три варианта и время окончания; можно ставить только реакции опроса.",
      "zh-Hans": "三个选项和截止时间；只能添加投票所用的回应。",
    },
    build: (l) => {
      const m = emptyMessage();
      m.blocks = [card("#55DCC8", [text(POLL.body[l]), line(), text(`-# ${CLOSES[l]}<t:${next(0, 20)}:R>`)])];
      m.reactions = ["1️⃣", "2️⃣", "3️⃣"];
      m.restrictReactions = true;
      return m;
    },
  },
  {
    id: "live",
    category: "events",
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
      m.blocks = [
        card("#D92D2D", [
          text(LIVE.content[l]),
          text(`-# ${STARTED_AT[l]}<t:${nowSeconds()}:t>`),
          line(),
          section([LIVE.title[l], LIVE.body[l]], button(LIVE.watch[l], "https://example.com/live", "📺")),
        ]),
      ];
      return m;
    },
  },
  {
    id: "winners",
    category: "events",
    icon: "confetti",
    name: { en: "Winners", ar: "الفائزون", de: "Gewinner", fr: "Gagnants", es: "Ganadores", ru: "Победители", "zh-Hans": "获奖名单" },
    about: {
      en: "A podium for first, second and third, with thanks and next steps.",
      ar: "منصة للمراكز الثلاثة الأولى، مع الشكر والخطوات التالية.",
      de: "Ein Podest für Platz 1 bis 3, mit Dank und nächsten Schritten.",
      fr: "Un podium pour les trois premiers, avec remerciements et suite.",
      es: "Un podio para los tres primeros, con agradecimientos y próximos pasos.",
      ru: "Пьедестал для трёх призёров, благодарность и что дальше.",
      "zh-Hans": "前三名领奖台，附感谢语和后续安排。",
    },
    build: (l) => {
      const m = emptyMessage();
      m.blocks = [
        card("#F1C40F", [
          text(WINNERS.title[l]),
          text(`-# ${WINNERS.results[l]} · <t:${nowSeconds()}:D>`),
          line(),
          text(WINNERS.podium[l]),
          line(),
          text(WINNERS.thanks[l]),
          text(WINNERS.note[l]),
        ]),
      ];
      m.reactions = ["🎉", "👏"];
      return m;
    },
  },
];

/** Does the design still carry the template's example links? */
export function hasExampleLinks(message: DraftMessage): boolean {
  return /https:\/\/example\.com/.test(JSON.stringify(message));
}
