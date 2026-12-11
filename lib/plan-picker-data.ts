/**
 * "Which plan do I need?" picker data (wave 4, 2026-12-11). One entry per pricing post (EN + twins).
 *
 * Rules (run folder geotoolbox-main/WIDGETS-IN-ARTICLES-2026-12-10/wave4/PLAN.md):
 * - The options are the post's OWN ladder ("Which <X> plan should you actually pay for?"), one per rung,
 *   in the post's language. No advice the post does not give.
 * - `price` and `detail` are copied VERBATIM from the host post (plan table or ladder). The render path
 *   (lib/article-widgets.ts) refuses to place a picker whose strings are missing from its post, so a
 *   price edit in the article hides the picker instead of leaving two prices on the page.
 * - Every price shown was seen on a vendor page captured at most PLAN_PICKER_MAX_AGE_DAYS ago
 *   (`checkedAt`, the OLDEST capture behind the page's prices). Past that window the picker disappears,
 *   at build time and in the browser. A rung whose price could not be checked has no `price` (the plan
 *   is still named; the reader follows the post's table).
 * - Captures: run folder `wave4/snap/` (CAPTURE-LOG.md). Derived figures (net from a VAT-inclusive
 *   capture) are stated in `source`.
 */
// Same value and formula as lib/plan-picker-fresh.ts (the frame's copy, which must not bundle this file).
// No import between the two: Node's type stripping (scripts/) needs ".ts" paths, tsc refuses them.
// scripts/test-plan-picker.mjs asserts the two agree.
export const PLAN_PICKER_MAX_AGE_DAYS = 30

export type PlanPickerRung = {
  /** First person, from the post's own condition for this rung. */
  label: string
  /** Plan name as shown in the result (vendor + plan, as the post names it). */
  plan: string
  /** Verbatim from the post; omitted when no capture in the window shows it. */
  price?: string
  /** Second price, verbatim from the post's table (e.g. EUR next to USD, or Premium seats). */
  price2?: string
  /** Label shown before `price2` (e.g. "Premium seats:"); none = a second currency of the same price. */
  price2Label?: string
  /** One sentence the post itself says about this choice (a caveat or where to look), in its language. */
  note?: string
  /** Verbatim from the post's plan table ("What it is"). */
  detail?: string
  /** Text that identifies the post line holding `price` (default: `detail`, i.e. the same table row).
   *  The gate requires price and anchor on ONE line, so a price repeated in prose elsewhere ("$100/mo
   *  API credit") cannot keep an edited row looking unchanged. */
  anchor?: string
  /** Same for `price2` (default: `anchor ?? detail`). */
  anchor2?: string
  /** When `price` comes from a ladder sentence (`anchor`), the plan table's own price cell for the same
   *  plan, which must ALSO still be there unchanged (on the `detail` row): a table edit that misses the
   *  ladder then hides the picker instead of leaving it under a different table price (r2). */
  tableCell?: string
  /** No plan price by nature: "api" = billed per token; "keep" = stay on your current plan; "note" = the
   *  answer is the `note` (e.g. a school's Education plan). */
  kind?: "api" | "keep" | "note"
}

export type PlanPickerPage = {
  vendor: "claude" | "chatgpt" | "gemini" | "grok"
  /** YYYY-MM-DD, oldest capture behind the prices on this page. */
  checkedAt: string
  /** Footnote under the result, in the post's language: where and when the prices were checked. */
  source: string
  rungs: PlanPickerRung[]
  /** The post's own "why this price matters for your brand" H2 (exact text; the anchor is derived). */
  brandHeading: string
}

/** Key: `<locale>/<slug>`. de/chatgpt-kosten quotes Apple's DE App Store (22,99 €, 102,99 €); chatgpt.com
 *  seen from Germany on 2026-12-11 shows 23 € / from 103 € (snap/de-chatgpt.json). One cent apart: the
 *  picker shows the article's figures and its footnote gives the web prices (operator 2026-12-11). */
export const PLAN_PICKER_PAGES: Record<string, PlanPickerPage> = {
  "en/claude-pricing": {
    vendor: "claude",
    checkedAt: "2026-12-07",
    source: "Prices checked on claude.com/pricing (its default dollar page) on December 7, 2026.",
    brandHeading: "Why Claude's Price Matters for Your Brand",
    rungs: [
      { label: "I use Claude now and then, and I don't code with it", plan: "Claude Free", price: "$0/mo", detail: "Full chat, code generation, web search, tight usage limits" },
      { label: "I use Claude for real work most days", plan: "Claude Pro", price: "$20/mo ($17/mo annual)", detail: "~5x Free usage, adds Claude Code and hand-off tasks" },
      { label: "I keep running out of Pro", plan: "Claude Max", price: "$100/mo", detail: "5x Pro usage every 5 hours and every week, priority access, $100/mo API credit" },
      { label: "I run out of even Max: heavy daily coding or agent runs, or the 5-hour limit keeps cutting me off", plan: "Claude Ultra", price: "$200/mo", detail: "10x Pro usage every week, no 5-hour limit for verified accounts, $200/mo API credit" },
      { label: "More than one person needs shared billing, admin controls, or data kept out of training", plan: "Claude Team", price: "$25/seat (annual $20)", price2Label: "Premium seats (per month), for whoever needs the most usage:", price2: "$125/seat (annual $100)", anchor2: "Team Premium", detail: "Full features incl. Claude Code, 1.25x Pro usage" },
      { label: "Compliance and data residency, not budget, drive the decision", plan: "Claude Enterprise", price: "$20/seat + usage", detail: "Usage billed at API rates, compliance controls, 20-seat minimum on self-serve, billed annually" },
      { label: "I'm building software", plan: "Claude API", price: "Pay per token", detail: "Programmatic access to the models, no chat app" },
      { label: "I'm a student", plan: "Claude for Education", kind: "note", note: "Check whether your school has an institutional Education plan before paying out of pocket." },
    ],
  },
  "fr/prix-claude": {
    vendor: "claude",
    checkedAt: "2026-12-07",
    source: "Prix en euros relevés le 11 décembre 2026 sur claude.com/pricing vu depuis la France (TVA de 20 % incluse ; HT = TTC divisé par 1,2). Team et Enterprise : prix en dollars relevés le 7 décembre 2026 (page par défaut, en dollars).",
    brandHeading: "Ce que le prix de Claude change pour votre marque",
    rungs: [
      { label: "J'utilise Claude de temps en temps, et je ne code pas avec", plan: "Claude Free", price: "0 €", detail: "Chat complet, génération de code, recherche web, limites d'usage serrées" },
      { label: "J'utilise Claude pour du vrai travail la plupart des jours", plan: "Claude Pro", price: "18 € HT/mois (21,60 € TTC) ; annuel : 15 € HT/mois, soit 180 € HT/an (216 € TTC)", detail: "Environ 5 fois l'usage de Free, avec Claude Code et les tâches déléguées" },
      { label: "J'épuise Pro de façon régulière", plan: "Claude Max", price: "90 € HT/mois (108 € TTC)", detail: "5 fois l'usage de Pro toutes les 5 heures et chaque semaine, accès prioritaire, 100 $/mois de crédit API" },
      { label: "Je sature même Max : codage lourd ou agents au quotidien, ou la limite de cinq heures me coupe sans cesse", plan: "Claude Ultra", price: "180 € HT/mois (216 € TTC)", detail: "10 fois l'usage de Pro chaque semaine, pas de limite de 5 heures pour les comptes vérifiés, 200 $/mois de crédit API" },
      { label: "Plusieurs personnes ont besoin d'une facturation commune, de contrôles d'administration ou de garanties sur l'entraînement", plan: "Claude Team", price: "25 $/siège (20 $ en annuel)", price2Label: "Sièges Premium (par mois), pour ceux qui consomment le plus :", price2: "125 $/siège (100 $ en annuel)", anchor2: "Team Premium", detail: "Tout Pro inclus, 1,25 fois son usage" },
      { label: "La conformité et la résidence des données, et non le budget, décident", plan: "Claude Enterprise", price: "20 $/siège + usage", detail: "Gouvernance, conformité, contrôles avancés" },
      { label: "Je construis un logiciel", plan: "API Claude", price: "Paiement au token, en dollars", detail: "Accès programmatique aux modèles, sans application de chat" },
      { label: "Je suis étudiant", plan: "Claude for Education", kind: "note", note: "Il n'existe pas de réduction étudiante, seulement une licence Claude for Education souscrite par votre établissement." },
    ],
  },
  "es/precio-claude": {
    vendor: "claude",
    checkedAt: "2026-12-07",
    source: "Euros comprobados el 11 de diciembre de 2026 en claude.com/pricing vista desde España (con el 21 % de IVA incluido; sin IVA = con IVA entre 1,21). Dólares, Team y Enterprise: 7 de diciembre de 2026 (página por defecto en dólares).",
    brandHeading: "Por qué el precio de Claude importa para tu marca",
    rungs: [
      { label: "Uso Claude de vez en cuando y no programo con él", plan: "Claude Free", price: "0 $/mes", price2: "0 €", detail: "Chat completo, generación de código, búsqueda web, límites de uso ajustados" },
      { label: "Uso Claude para trabajo real casi todos los días", plan: "Claude Pro", price: "20 $/mes (17 $/mes en anual)", price2: "18 € (21,78 €); 15 €/mes en anual", detail: "Unas 5 veces el uso de Free, añade Claude Code y tareas delegadas" },
      { label: "Me quedo sin Pro de forma sistemática", plan: "Claude Max", price: "100 $/mes", price2: "90 € (108,90 €)", detail: "5 veces el uso de Pro cada 5 horas y cada semana, acceso prioritario, 100 $/mes en crédito de API" },
      { label: "Agoto incluso Max: programación intensiva a diario, agentes, o el límite de cinco horas me corta una y otra vez", plan: "Claude Ultra", price: "200 $/mes", price2: "180 € (217,80 €)", detail: "10 veces el uso de Pro cada semana, sin límite de 5 horas en cuentas verificadas, 200 $/mes en crédito de API" },
      { label: "Más de una persona necesita facturación compartida, controles de administración o que los datos queden fuera del entrenamiento", plan: "Claude Team", price: "25 $/usuario (20 $ en anual)", price2Label: "Puestos Premium (al mes), para quien más consuma:", price2: "125 $/usuario (100 $ en anual)", anchor2: "Team Premium", detail: "Todo incluido, con Claude Code; 1,25 veces el uso de Pro" },
      { label: "Mandan el cumplimiento y la residencia de datos, no el presupuesto", plan: "Claude Enterprise", price: "20 $/usuario + consumo", detail: "Consumo facturado a tarifas de API, controles de cumplimiento, mínimo de 20 puestos en autoservicio, facturación anual" },
      { label: "Estoy construyendo software", plan: "API de Claude", price: "Pago por token, en dólares", detail: "Acceso programático a los modelos, sin aplicación de chat" },
      { label: "Soy estudiante", plan: "Claude for Education", kind: "note", note: "Comprueba antes si tu centro tiene un plan educativo institucional en lugar de pagarlo de tu bolsillo." },
    ],
  },
  "de/claude-kosten": {
    vendor: "claude",
    checkedAt: "2026-12-07",
    source: "Euro-Preise am 11. Dezember 2026 auf claude.com/pricing aus Deutschland geprüft (inkl. 19 % MwSt.; netto = brutto geteilt durch 1,19). Dollarpreise, Team und Enterprise: 7. Dezember 2026 (Standardseite in Dollar).",
    brandHeading: "Warum Claudes Preis für deine Marke wichtig ist",
    rungs: [
      { label: "Ich nutze Claude gelegentlich und programmiere nicht damit", plan: "Claude Free", price: "0 €", price2: "0 $", detail: "Vollständiger Chat, Code-Erstellung, Websuche, enge Nutzungslimits" },
      { label: "Ich nutze Claude an den meisten Tagen für echte Arbeit", plan: "Claude Pro", price: "18 €/Monat (21,42 €); jährlich 15 €/Monat, also 180 € im Voraus (214,20 €)", price2: "20 $/Monat (17 $/Monat jährlich)", detail: "~5x Free-Nutzung, plus Claude Code und Übergabe-Aufgaben" },
      { label: "Mein Pro-Kontingent ist regelmäßig aufgebraucht", plan: "Claude Max", price: "90 €/Monat (107,10 €)", price2: "100 $/Monat", detail: "5x Pro-Nutzung alle 5 Stunden und jede Woche, priorisierter Zugang, 100 $/Monat API-Guthaben" },
      { label: "Auch Max reicht nicht: tägliches intensives Coden, Agenten-Läufe, oder das Fünf-Stunden-Limit bremst mich ständig aus", plan: "Claude Ultra", price: "180 €/Monat (214,20 €)", price2: "200 $/Monat", detail: "10x Pro-Nutzung jede Woche, kein 5-Stunden-Limit für verifizierte Konten, 200 $/Monat API-Guthaben" },
      { label: "Mehr als eine Person braucht geteilte Abrechnung, Admin-Kontrollen oder den Ausschluss vom Training", plan: "Claude Team", price: "25 $/Platz (jährlich 20 $)", price2Label: "Premium-Plätze (pro Monat), für alle, die Claude am intensivsten nutzen:", price2: "125 $/Platz (jährlich 100 $)", anchor2: "Team Premium", detail: "Alle Funktionen inkl. Claude Code, 1,25x Pro-Nutzung" },
      { label: "Compliance und Datenresidenz treiben die Entscheidung, nicht das Budget", plan: "Claude Enterprise", price: "20 $/Platz + Verbrauch", detail: "Verbrauch zu API-Tarifen, Compliance-Kontrollen, beim Self-Service mindestens 20 Plätze, jährliche Abrechnung" },
      { label: "Ich baue Software", plan: "Claude API", price: "Pro Token, in Dollar", detail: "Programmatischer Zugriff auf die Modelle, keine Chat-App" },
      { label: "Ich studiere", plan: "Claude for Education", kind: "note", note: "Prüfe vorher, ob deine Hochschule einen eigenen Education-Tarif anbietet, statt aus eigener Tasche zu zahlen (die Verfügbarkeit für Deutschland ist nicht separat bestätigt)." },
    ],
  },
  "en/chatgpt-pricing": {
    vendor: "chatgpt",
    checkedAt: "2026-12-07",
    source: "Prices checked on OpenAI's help center: Plus on December 11, 2026; Pro and Business on December 7, 2026. Go's US price was not shown on any page we checked this month.",
    brandHeading: "Will ChatGPT Pricing Change? And Why Getting Cited Matters",
    rungs: [
      { label: "I use ChatGPT occasionally", plan: "ChatGPT Free", price: "$0/mo", detail: "GPT-6 Luna by default, uncapped text chats, ads in some markets" },
      { label: "I'm a heavy but casual user in a price-sensitive market", plan: "ChatGPT Go", note: "For most people, Go is the trap Plus quietly solves.", detail: "Same default model as Free, higher file and image limits, more memory, still ad-supported, without Plus's expanded tools" },
      { label: "I use ChatGPT for real work most days", plan: "ChatGPT Plus", price: "$20/mo", detail: "Full tool suite, Deep Research, ad-free" },
      { label: "I hit the Plus limits daily", plan: "ChatGPT Pro 100", price: "$100/mo", detail: "Pro reasoning on GPT-6 Astra, the entry Pro allowance" },
      { label: "I exhaust even Pro 100: heavy building or research", plan: "ChatGPT Pro 200", price: "$200/mo", detail: "More usage than Pro 100, faster Work and Codex" },
      { label: "I live in Codex all day or need Ultrafast on Astra", plan: "ChatGPT Pro 500", price: "$500/mo", detail: "Highest usage, the only Pro tier with Ultrafast on GPT-6.2 Astra" },
      { label: "More than one person needs shared context, admin controls, or client-data protection", plan: "ChatGPT Business", price: "Standard $20/user (annual) or $25/user (monthly); Premium $100 or $125", detail: "Team controls, security, data excluded from training" },
      { label: "Compliance and data residency drive the conversation", plan: "ChatGPT Enterprise", price: "Custom", detail: "Data residency, SLA, dedicated capacity" },
    ],
  },
  "fr/prix-chatgpt": {
    vendor: "chatgpt",
    checkedAt: "2026-12-11",
    source: "Prix relevés le 11 décembre 2026 sur chatgpt.com/pricing vu depuis la France. Nous n'avons pas pu y vérifier les prix en euros de Pro 200, Pro 500 et Business : voir le tableau plus haut.",
    brandHeading: "Les tarifs de ChatGPT vont-ils encore changer ? Et pourquoi votre visibilité en dépend",
    rungs: [
      { label: "J'utilise ChatGPT de temps en temps", plan: "ChatGPT Free", price: "0 €/mois", detail: "GPT-6 Luna par défaut, messages texte illimités, publicités (UE comprise depuis le 24 août)" },
      { label: "Je l'utilise beaucoup sans en faire un outil de travail, avec un budget serré", plan: "ChatGPT Go", price: "8 €/mois", note: "Pour la plupart des gens, c'est précisément le piège que Plus élimine.", detail: "Même modèle par défaut que Free, limites de fichiers et d'images plus hautes, plus de mémoire, sans la suite d'outils étendue de Plus (publicités, UE comprise depuis le 24 août)" },
      { label: "J'utilise ChatGPT pour du vrai travail au quotidien", plan: "ChatGPT Plus", price: "23 €", anchor: "Plus à 23 €", tableCell: "23 €/mois TTC", detail: "Suite complète d'outils, Deep Research, sans publicité" },
      { label: "Je sature les limites de Plus au quotidien", plan: "ChatGPT Pro 100", price: "à partir de 103 €/mois", detail: "Raisonnement Pro avec GPT-6 Astra, l'enveloppe Pro de base" },
      { label: "Je développe ou fais de la recherche intensive, et Pro 100 ne suffit plus", plan: "ChatGPT Pro 200", detail: "Plus d'usage que Pro 100, Work et Codex plus rapides" },
      { label: "Je vis dans Codex ou j'ai besoin d'Ultrafast sur Astra", plan: "ChatGPT Pro 500", detail: "Usage maximal, seule formule Pro avec Ultrafast sur GPT-6.2 Astra" },
      { label: "Plusieurs personnes ont besoin d'un contexte partagé, de contrôles d'administration ou de protéger des données clients", plan: "ChatGPT Business", detail: "Contrôles d'équipe, sécurité, données exclues de l'entraînement, DPA disponible" },
      { label: "La conformité et la résidence des données sont le sujet principal", plan: "ChatGPT Enterprise", price: "Sur devis", detail: "Résidence des données, SLA, capacité dédiée" },
    ],
  },
  "es/precio-chatgpt": {
    vendor: "chatgpt",
    checkedAt: "2026-12-11",
    source: "Precios comprobados el 11 de diciembre de 2026 en chatgpt.com/pricing, vista desde España. No hemos podido comprobar ahí los precios en euros de Pro 200, Pro 500 y Business: consulta la tabla de más arriba.",
    brandHeading: "¿Va a cambiar el precio de ChatGPT? Y por qué te interesa que te citen",
    rungs: [
      { label: "Uso ChatGPT de forma ocasional", plan: "ChatGPT Gratis", price: "0 €/mes", detail: "GPT-6 Luna por defecto, chats de texto sin tope" },
      { label: "Soy un usuario intenso pero informal en un mercado donde el precio pesa", plan: "ChatGPT Go", price: "8 €/mes", note: "Para la mayoría es la trampa que Plus resuelve sin ruido.", detail: "Mismo modelo por defecto que Gratis, más margen en archivos e imágenes, más memoria, sin el conjunto ampliado de herramientas de Plus" },
      { label: "Uso ChatGPT para trabajar casi todos los días", plan: "ChatGPT Plus", price: "23 €/mes", detail: "Suite completa, Investigación avanzada, sin publicidad" },
      { label: "Choco con los límites de Plus a diario", plan: "ChatGPT Pro 100", price: "103 €/mes", detail: "Razonamiento Pro con GPT-6 Astra, el cupo Pro de entrada" },
      { label: "Investigo o desarrollo a jornada completa y agoto incluso Pro 100", plan: "ChatGPT Pro 200", detail: "Más uso que Pro 100, Work y Codex más rápidos" },
      { label: "Vivo en Codex o necesito Ultrafast con Astra", plan: "ChatGPT Pro 500", detail: "El mayor uso, único plan Pro con Ultrafast en GPT-6.2 Astra" },
      { label: "Más de una persona necesita contexto compartido, controles de administración o proteger datos de clientes", plan: "ChatGPT Business", detail: "Controles de equipo, seguridad, datos fuera del entrenamiento" },
      { label: "Mandan el cumplimiento normativo y la residencia de datos", plan: "ChatGPT Enterprise", price: "A medida", detail: "Residencia de datos, SLA, capacidad dedicada" },
    ],
  },
  "de/chatgpt-kosten": {
    vendor: "chatgpt",
    checkedAt: "2026-12-11",
    source: "Preise wie in diesem Artikel (Apples deutscher App Store). Auf chatgpt.com/pricing, am 11. Dezember 2026 aus Deutschland geprüft: Go 8 €, Plus 23 €, Pro ab 103 €. Pro 200, Pro 500 und Business konnten wir dort nicht prüfen.",
    brandHeading: "Ändern sich die ChatGPT-Kosten? Und warum es zählt, zitiert zu werden",
    rungs: [
      { label: "Ich nutze ChatGPT gelegentlich", plan: "ChatGPT Free", price: "0 €", detail: "GPT-6 Luna als Standardmodell, unbegrenzte Textchats, Werbung in mehreren Märkten" },
      { label: "Ich nutze ChatGPT regelmäßig, brauche kaum Zusatzfunktionen und achte stark auf den Preis", plan: "ChatGPT Go", price: "7,99 €/Monat", note: "Für die meisten ist Go die Falle, die Plus schlicht vermeidet.", detail: "Gleiches Standardmodell wie Free, höhere Datei- und Bildlimits, mehr Gedächtnis, weiterhin mit Werbung, ohne den erweiterten Werkzeugumfang von Plus" },
      { label: "Ich nutze ChatGPT an den meisten Tagen für echte Arbeit", plan: "ChatGPT Plus", price: "22,99 €/Monat", detail: "Volles Tool-Paket, Deep Research, werbefrei" },
      { label: "Ich stoße täglich an die Grenzen von Plus", plan: "ChatGPT Pro 100", price: "102,99 €/Monat", detail: "Pro-Reasoning mit GPT-6 Astra, das Einstiegskontingent" },
      { label: "Ich reize selbst Pro 100 aus: intensive Entwicklung oder Recherche", plan: "ChatGPT Pro 200", detail: "Mehr Nutzung als Pro 100, schnellere Ausführung in Work und Codex" },
      { label: "Ich arbeite ganztägig in Codex oder brauche Ultrafast für Astra", plan: "ChatGPT Pro 500", detail: "Höchstes Kontingent, als einzige Pro-Stufe mit Ultrafast für GPT-6.2 Astra" },
      { label: "Mehr als eine Person braucht geteilten Kontext, Admin-Kontrollen oder Schutz von Kundendaten", plan: "ChatGPT Business", detail: "Admin-Kontrollen, Sicherheit, Daten aus dem Training ausgeschlossen" },
      { label: "Compliance und Datenresidenz bestimmen das Gespräch", plan: "ChatGPT Enterprise", price: "Individuell", detail: "Datenresidenz, SLA, dedizierte Kapazität" },
    ],
  },
  "en/gemini-pricing": {
    vendor: "gemini",
    checkedAt: "2026-12-11",
    source: "Prices checked on gemini.google/us/subscriptions on December 11, 2026.",
    brandHeading: "Why Gemini's Price Tag Matters for Your Brand",
    rungs: [
      { label: "I ask Gemini a handful of questions a day and rarely run Deep Research", plan: "Gemini (free)", price: "$0", detail: "Auto, with Hydrogen; compute-based limits" },
      { label: "I keep hitting the free caps but don't need Neon, or the 400 GB of storage alone is worth it to me", plan: "Google AI Plus", price: "$4.99", detail: "Gemini 4 Hydrogen, 2x the free limits, video generation" },
      { label: "I use Gemini daily for real work, want Gemini 4 Neon, or already pay for Google One storage and can consolidate", plan: "Google AI Pro", price: "$19.99", detail: "Gemini 4 Neon and Hydrogen, 4x the free limits" },
      { label: "I generate video at volume, lean on the agent tooling, or want the highest Antigravity limits", plan: "Google AI Ultra", price: "$99.99 to $199.99", detail: "Gemini 4 Carbon, Neon, Hydrogen, highest limits, Project Genie" },
      { label: "I'm building a product", plan: "Gemini API", kind: "api" },
    ],
  },
  "fr/prix-gemini": {
    vendor: "gemini",
    checkedAt: "2026-12-11",
    source: "Prix relevés le 11 décembre 2026 sur gemini.google/subscriptions vu depuis la France.",
    brandHeading: "Ce que le prix de Gemini change pour votre marque",
    rungs: [
      { label: "Je pose une poignée de questions par jour à Gemini et je lance rarement Deep Research", plan: "Gemini (gratuit)", price: "0 €", detail: "Auto, avec Hydrogen ; limites selon le calcul consommé" },
      { label: "Je bute régulièrement sur les plafonds gratuits sans avoir besoin de Gemini 4 Neon, ou les 400 Go de stockage valent le coup à eux seuls", plan: "Google AI Plus", price: "4,99 €", detail: "Gemini 4 Hydrogen, limites doublées, génération vidéo" },
      { label: "J'utilise Gemini chaque jour pour du vrai travail, je veux Gemini 4 Neon, ou je paie déjà du stockage Google One et peux tout regrouper", plan: "Google AI Pro", price: "21,99 €", detail: "Gemini 4 Neon et Hydrogen, limites quadruplées" },
      { label: "Je génère de la vidéo en volume, je m'appuie sur les outils d'agent ou je veux les limites Antigravity les plus élevées", plan: "Google AI Ultra", price: "de 99,99 € à 219,99 €", detail: "Gemini 4 Carbon, Neon et Hydrogen, limites maximales, Project Genie" },
      { label: "Je construis un produit", plan: "API Gemini", kind: "api" },
    ],
  },
  "es/precio-gemini": {
    vendor: "gemini",
    checkedAt: "2026-12-11",
    source: "Precios comprobados el 11 de diciembre de 2026 en gemini.google/subscriptions, vista desde España.",
    brandHeading: "Por qué el precio de Gemini importa para tu marca",
    rungs: [
      { label: "Le hago a Gemini un puñado de preguntas al día y rara vez lanzo Deep Research", plan: "Gemini (gratis)", price: "0 €/mes", detail: "Auto, con Hydrogen; límites según el cómputo" },
      { label: "Choco una y otra vez con los límites del plan gratis pero no necesito Gemini 4 Neon, o los 400 GB de almacenamiento ya me compensan", plan: "Google AI Plus", price: "4,99 €/mes", detail: "Gemini 4 Hydrogen, el doble de límites, generación de vídeo" },
      { label: "Uso Gemini a diario para trabajo real, quiero Gemini 4 Neon o ya pago almacenamiento de Google One y puedo consolidar", plan: "Google AI Pro", price: "21,99 €/mes", detail: "Gemini 4 Neon e Hydrogen, cuatro veces los límites" },
      { label: "Genero vídeo en volumen, me apoyo en las herramientas de agentes o quiero los límites más altos de Antigravity", plan: "Google AI Ultra", price: "99,99 € a 219,99 €/mes", detail: "Gemini 4 Carbon, Neon e Hydrogen, límites máximos, Project Genie" },
      { label: "Estoy creando un producto", plan: "API de Gemini", kind: "api" },
    ],
  },
  "de/gemini-kosten": {
    vendor: "gemini",
    checkedAt: "2026-12-11",
    source: "Preise am 11. Dezember 2026 auf gemini.google/subscriptions aus Deutschland geprüft. Den 2-TB-Tarif von Google AI Plus konnten wir dort nicht prüfen.",
    brandHeading: "Warum Geminis Preis für deine Marke wichtig ist",
    rungs: [
      { label: "Ich frage Gemini nur ein paar Mal am Tag etwas und starte selten Deep Research", plan: "Gemini (kostenlos)", price: "0 €", detail: "Auto mit Hydrogen, rechenbasierte Limits" },
      { label: "Ich stoße regelmäßig an die Grenzen der Gratisversion, brauche aber Gemini 4 Neon nicht, oder allein die 400 GB Speicher sind es mir wert", plan: "Google AI Plus", price: "4,99 €", anchor: "Zahle 4,99 € für Plus", tableCell: "4,99 € oder 9,99 €", detail: "Gemini 4 Hydrogen, doppelte Limits, Videoerzeugung" },
      { label: "Ich nutze Gemini täglich für echte Arbeit, will Gemini 4 Neon oder zahle schon für Google-One-Speicher und kann Speicher und KI zusammenlegen", plan: "Google AI Pro", price: "21,99 €", detail: "Gemini 4 Neon und Hydrogen, vierfache Limits" },
      { label: "Ich erzeuge Videos im großen Stil, stütze mich auf die Agenten-Tools oder will die höchsten Antigravity-Limits", plan: "Google AI Ultra", price: "99,99 € bis 219,99 €", detail: "Gemini 4 Carbon, Neon und Hydrogen, maximale Limits, Project Genie" },
      { label: "Ich baue ein Produkt", plan: "Gemini API", kind: "api" },
    ],
  },
  "en/grok-pricing": {
    vendor: "grok",
    checkedAt: "2026-12-11",
    source: "Prices checked on xAI's subscription docs (docs.grok.com) on December 11, 2026.",
    brandHeading: "Why Grok's Price Matters for Your Brand",
    rungs: [
      { label: "I ask Grok a handful of questions a day and don't generate much media", plan: "Grok Free", price: "$0", detail: "Daily, limited Grok access, a starter allowance for Cursor's coding agents, standard X" },
      { label: "I use Grok regularly but want the lowest paid price, or I mainly want the X checkmark and creator tools, and I don't need Grok Bot", plan: "Grok Plus", price: "$8", detail: "Base usage pool shared by Grok and Cursor, plus an X checkmark, creator tools and fewer ads" },
      { label: "Grok is one of my main AI tools", plan: "Grok Premium", price: "$30", detail: "4x Plus usage, Grok Bot, the latest Grok models, image and video creation, X Premium+ benefits" },
      { label: "Premium's weekly pool keeps running out before the reset", plan: "Grok Super", price: "$100", detail: "15x Plus usage, priority access at peak times" },
      { label: "I run heavy agent, coding or video workloads every day", plan: "Grok Ultra", price: "$200", detail: "50x Plus usage, earliest access to new products and models" },
      { label: "I already pay for SuperGrok or X Premium and it covers my needs", plan: "Keep your current plan", kind: "keep" },
      { label: "I'm building software", plan: "xAI API", kind: "api" },
    ],
  },
  "fr/abonnement-grok": {
    vendor: "grok",
    checkedAt: "2026-12-11",
    source: "Prix relevés le 11 décembre 2026 : en dollars dans la documentation d'abonnement de xAI (docs.grok.com), en euros sur grok.com/plans vu depuis la France, qui les affiche hors taxes.",
    brandHeading: "Ce que le prix de Grok change pour votre marque",
    rungs: [
      { label: "Je pose une poignée de questions par jour à Grok sans générer beaucoup de médias", plan: "Grok gratuit", price: "0 $", detail: "Accès quotidien limité à Grok, crédit de départ pour les agents de code de Cursor, X standard" },
      { label: "J'utilise Grok régulièrement mais je veux le prix payant le plus bas, ou surtout le badge X et les outils de créateur, sans avoir besoin de Grok Bot", plan: "Grok Plus", price: "8 €", price2: "8 $", detail: "Réserve d'usage de base partagée entre Grok et Cursor, badge X, outils de créateur, moins de publicités" },
      { label: "Grok est l'un de mes outils IA principaux", plan: "Grok Premium", price: "31 €", price2: "30 $", detail: "4 fois l'usage de Plus, Grok Bot, les derniers modèles Grok, création d'images et de vidéos, avantages X Premium+" },
      { label: "Je fais tourner Grok Bot ou les agents de Cursor tous les jours et j'épuise la réserve hebdomadaire de Premium", plan: "Grok Super", price: "105 €", price2: "100 $", detail: "15 fois l'usage de Plus, accès prioritaire aux heures de pointe" },
      { label: "J'enchaîne chaque jour des tâches lourdes d'agents, de code ou de vidéo", plan: "Grok Ultra", price: "210 €", price2: "200 $", detail: "50 fois l'usage de Plus, accès en avant-première aux nouveaux produits et modèles" },
      { label: "Je paie déjà SuperGrok ou X Premium et cela couvre mes besoins", plan: "Gardez votre formule actuelle", kind: "keep" },
      { label: "Je construis un logiciel", plan: "API xAI", kind: "api" },
    ],
  },
  "es/precio-grok": {
    vendor: "grok",
    checkedAt: "2026-12-11",
    source: "Precios comprobados el 11 de diciembre de 2026 en la documentación de suscripciones de xAI (docs.grok.com).",
    brandHeading: "Qué tiene que ver el precio de Grok con tu marca",
    rungs: [
      { label: "Le hago a Grok un puñado de preguntas al día y no genero muchas imágenes ni videos", plan: "Grok Free", price: "0 $", detail: "Acceso diario y limitado a Grok, una dotación inicial para los agentes de programación de Cursor y X estándar" },
      { label: "Uso Grok con regularidad pero quiero el precio de pago más bajo, o busco sobre todo la marca de verificación y las herramientas para creadores, y no necesito Grok Bot", plan: "Grok Plus", price: "8 $", detail: "Bolsa de uso base compartida por Grok y Cursor, más la marca de verificación de X, herramientas para creadores y menos anuncios" },
      { label: "Grok es una de mis herramientas de IA principales", plan: "Grok Premium", price: "30 $", detail: "4 veces el uso de Plus, Grok Bot, los modelos más recientes de Grok, creación de imágenes y de video y las ventajas de X Premium+" },
      { label: "La bolsa semanal de Premium se me agota antes de la renovación", plan: "Grok Super", price: "100 $", detail: "15 veces el uso de Plus y acceso prioritario en las horas de mayor demanda" },
      { label: "Cada día hago un uso intensivo de agentes, programación o video", plan: "Grok Ultra", price: "200 $", detail: "50 veces el uso de Plus y acceso anticipado a nuevos productos y modelos" },
      { label: "Ya pago SuperGrok o X Premium y cubre lo que necesito", plan: "Conserva tu plan actual", kind: "keep" },
      { label: "Desarrollo software", plan: "API de xAI", kind: "api" },
    ],
  },
  "de/grok-kosten": {
    vendor: "grok",
    checkedAt: "2026-12-11",
    source: "Preise am 11. Dezember 2026 geprüft: Dollar in der Abo-Dokumentation von xAI (docs.grok.com), Euro-Preise der Bezahltarife auf grok.com/plans aus Deutschland aufgerufen (dort ohne Steuern angezeigt).",
    brandHeading: "Warum der Grok-Preis für deine Marke zählt",
    rungs: [
      { label: "Ich stelle Grok ein paar Fragen am Tag und erzeuge kaum Medien", plan: "Grok Free", price: "0 €", price2: "0 $", detail: "Täglicher, begrenzter Grok-Zugang, ein Startkontingent für die Coding-Agenten von Cursor, X in der Standardversion" },
      { label: "Ich nutze Grok regelmäßig, will aber den niedrigsten Preis, oder mir sind das X-Häkchen und die Creator-Tools wichtig, und Grok Bot brauche ich nicht", plan: "Grok Plus", price: "8 €", price2: "8 $", detail: "Gemeinsamer Nutzungspool für Grok und Cursor, X-Häkchen, Creator-Tools, weniger Werbung" },
      { label: "Grok ist eines meiner wichtigsten KI-Werkzeuge", plan: "Grok Premium", price: "31 €", price2: "30 $", detail: "4x Plus-Nutzung, Grok Bot, aktuelle Grok-Modelle, Bild- und Videoerstellung, X-Premium+-Vorteile" },
      { label: "Der Wochenpool von Premium ist regelmäßig vor dem Reset leer", plan: "Grok Super", price: "105 €", price2: "100 $", detail: "15x Plus-Nutzung, Vorrang zu Stoßzeiten" },
      { label: "Ich arbeite jeden Tag intensiv mit Agenten, Code oder Videos", plan: "Grok Ultra", price: "210 €", price2: "200 $", detail: "50x Plus-Nutzung, frühester Zugang zu neuen Produkten und Modellen" },
      { label: "Ich zahle schon für SuperGrok oder X Premium, und das reicht mir", plan: "Behalte deinen bisherigen Tarif", kind: "keep" },
      { label: "Ich baue Software", plan: "xAI-API", kind: "api" },
    ],
  },
}

export function planPickerFresh(page: Pick<PlanPickerPage, "checkedAt">, now: number): boolean {
  const age = (now - Date.parse(`${page.checkedAt}T00:00:00Z`)) / 86_400_000
  return Number.isFinite(age) && age >= 0 && age <= PLAN_PICKER_MAX_AGE_DAYS
}

/** Every price/detail string of the page that is NOT in the post source (whitespace-normalised). */
export function planPickerMissingStrings(page: PlanPickerPage, mdx: string): string[] {
  const norm = (s: string) => s.replace(/\s+/g, " ").replace(/\*\*/g, "")
  const lines = mdx.split("\n").map(norm)
  const hay = lines.join("\n")
  // Whole-token match: "0 €" must not count as found inside "90 €", "$8" inside "$80".
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  // Not inside a longer number on either side ("$8" vs "$8.99", "0 €" vs "90 €").
  const tok = (s: string) => new RegExp(`(?<![\\p{L}\\p{N}.,])${esc(norm(s))}(?![\\p{N}]|[.,]\\p{N})`, "u")
  // A price must sit on the same line as its anchor (the plan's own table row or ladder sentence).
  // In a table row the price must be a whole cell (an optional footnote "*" allowed): the row's other
  // cells can repeat the number ("$100/mo API credit" in Max's "what it is" cell).
  const cell = (s: string) => new RegExp(`<td[^>]*>\\s*${esc(norm(s))}\\s*\\*?\\s*</td>`, "u")
  const pipeCell = (s: string) => new RegExp(`\\|\\s*${esc(norm(s))}\\s*\\*?\\s*\\|`, "u")
  // HTML row -> whole <td> cell; Markdown pipe row -> whole | cell | (Sol r2); prose/ladder line -> token.
  const isRow = (l: string) => l.includes("<td") || /^\s*\|/.test(l)
  const onLine = (s: string, anchor?: string) => {
    if (!anchor) return tok(s).test(hay)
    let cand = lines.filter((l) => l.includes(norm(anchor)))
    // If the anchor names a table row, only that row counts: prose repeating the name + old price can't vouch (r2).
    if (cand.some(isRow)) cand = cand.filter(isRow)
    return cand.some((l) => (l.includes("<td") ? cell(s).test(l) : /^\s*\|/.test(l) ? pipeCell(s).test(l) : tok(s).test(l)))
  }
  const out: string[] = []
  for (const r of page.rungs) {
    if (r.detail && !tok(r.detail).test(hay)) out.push(r.detail)
    if (r.price && !onLine(r.price, r.anchor ?? r.detail)) out.push(r.price)
    if (r.price2 && !onLine(r.price2, r.anchor2 ?? r.anchor ?? r.detail)) out.push(r.price2)
    if (r.tableCell && !onLine(r.tableCell, r.detail)) out.push(r.tableCell)
  }
  if (!new RegExp(`^##\\s+${esc(page.brandHeading)}\\s*$`, "m").test(mdx)) out.push(`## ${page.brandHeading}`)
  return out
}

/** Render gate for lib/article-widgets `injectArticleWidget` (wave 4): a picker is placed only when the
 *  page has data, its prices were checked within the window at render (build) time, and every
 *  price/detail string still appears in the post. Otherwise no frame, no intro line, no picker. The
 *  browser re-checks the window (components/blog/article-widget.tsx). Other tools pass. */
export function planPickerReady(tool: string, post: { slug: string; locale: string }, source: string, now = Date.now()): boolean {
  if (tool !== "plan-picker") return true
  const page = PLAN_PICKER_PAGES[`${post.locale}/${post.slug}`]
  return !!page && planPickerFresh(page, now) && planPickerMissingStrings(page, source).length === 0
}
