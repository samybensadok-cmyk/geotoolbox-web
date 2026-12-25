// Native German privacy policy (Datenschutzerklärung). Mirrors the EN policy in
// components/legal/privacy-content.tsx section for section (updated 2026-11-19); the note at the top
// states that the EN version prevails on any divergence.
export function PrivacyDe() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-16 sm:py-24">
      <h1 className="text-3xl font-bold tracking-tight text-gray-900">Datenschutzerklärung</h1>
      <p className="mt-2 text-sm text-gray-600">Zuletzt aktualisiert: 25. Dezember 2026</p>
      <p className="mt-2 text-xs text-gray-500">
        Diese Übersetzung dient ausschließlich der Information. Bei Abweichungen ist die{" "}
        <a href="/privacy" className="underline">englische Fassung</a> maßgeblich.
      </p>

      <div className="mt-10 space-y-8 text-[15px] leading-relaxed text-gray-600">
        <section>
          <h2 className="text-lg font-semibold text-gray-900">1. Welche Daten wir erheben</h2>
          <p className="mt-2">
            Wenn Sie sich mit Google anmelden, erhalten wir aus Ihrem Google-Konto Ihren <strong>Namen</strong>, Ihre <strong>E-Mail-Adresse</strong>, Ihr <strong>Profilbild</strong>, die Angabe, ob Google diese E-Mail-Adresse bestätigt hat, und die eindeutige ID Ihres Google-Kontos. Wir speichern die ID und bei einem neuen Konto auch Namen und E-Mail-Adresse, um Ihr Konto zu erkennen; das Profilbild wird weder verwendet noch gespeichert.
          </p>
          <p className="mt-3">
            Wenn Sie Google Search Console verbinden, greifen wir für die von Ihnen freigegebenen Websites auf die Liste Ihrer GSC-Properties und Ihre <strong>Suchleistungsdaten</strong> (Suchanfragen, Klicks, Impressionen, Klickrate, durchschnittliche Position, Land, Gerät, Seite, Datum, Darstellung in den Suchergebnissen und Leistung in Google Discover) zu, und zwar über den Scope <code className="px-1 py-0.5 rounded bg-gray-100 text-[13px]">https://www.googleapis.com/auth/webmasters.readonly</code>.
          </p>
          <p className="mt-3">
            Wenn Sie Google Analytics 4 verbinden, greifen wir über den Scope <code className="px-1 py-0.5 rounded bg-gray-100 text-[13px]">https://www.googleapis.com/auth/analytics.readonly</code> auf die Liste Ihrer GA4-Properties und Ihre <strong>Traffic-Kennzahlen</strong> (Sitzungen, Nutzer, neue und wiederkehrende Nutzer, Sitzungen mit Interaktion, Engagement-Rate, durchschnittliche Sitzungsdauer, Seiten- und Bildschirmaufrufe pro Sitzung, Schlüsselereignisse/Conversions, Umsatz, Datum, Landingpages, Traffic-Quellen, Kampagnen, Kampagnenbegriffe und Anzeigeninhalte, Standard-Channelgruppen, Land, Gerät) zu. Damit ermitteln wir den Traffic, der von KI-Suchmaschinen und KI-Assistenten (ChatGPT, Gemini, Claude, Perplexity, Copilot, Grok, DeepSeek und weiteren) stammt. Für Berichte auf Seitenebene und zu Conversions können wir außerdem Ereignisnamen, Seitenpfade und Seitentitel, Hostnamen sowie Quelle und Medium auslesen, über die Besucher erstmals auf Ihre Website gekommen sind.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900">2. Wie wir Ihre Daten verwenden</h2>
          <ul className="mt-2 list-disc pl-5 space-y-1">
            <li>Um Sie zu authentifizieren und Ihre Kontoinformationen anzuzeigen</li>
            <li>Um Ihre Daten aus Google Search Console und Google Analytics 4 im GEO-Toolbox-Dashboard anzuzeigen</li>
            <li>Um im Tab &bdquo;Analytics&ldquo; der App die Search-Console- und Google-Analytics-4-Zahlen Ihrer Seiten mit GEO-Toolbox-Daten zusammenzuführen (Ihren Tracker-Zitierungen und Zitierfähigkeits-Scores sowie dem neuesten öffentlichen Agent-Readiness-Scan Ihrer Domain); das geschieht auf unseren Servern, und es wird nichts an Dritte übermittelt</li>
            <li>Um KI-Funktionen auszuführen, die Sie selbst starten: das Gruppieren Ihrer Suchanfragen, das Erstellen von Content-Briefs und das Vorschlagen eines Tracker-Prompts auf Grundlage einer Suchanfrage, die Sie verfolgen möchten (siehe unten)</li>
            <li>Um Ihnen eine wöchentliche E-Mail-Zusammenfassung Ihrer Ergebnisse zu senden, einschließlich der Klicks, Impressionen und Top-Seiten aus der Search Console der letzten 7 Tage</li>
            <li>Um Berichte zur KI-Sichtbarkeit Ihrer Domains zu erstellen</li>
            <li>Um Ihnen gelegentlich E-Mails zu Funktionen und Angeboten von GEO Toolbox zu senden (siehe unten; Sie können diese E-Mails jederzeit abbestellen)</li>
          </ul>
          <p className="mt-3">
            <strong>Daten aus Search Console und Google Analytics verwenden wir ausschließlich für die oben genannten Funktionen (Ihr Dashboard und die Werkzeuge der Anwendung, die von Ihnen gestarteten KI-Funktionen und Ihre wöchentliche Zusammenfassung), niemals für E-Mails zu Produkt und Angeboten, Werbung, Kreditentscheidungen oder den Verkauf an Datenhändler.</strong> Wir verwenden Google-Nutzerdaten nicht, um allgemeine KI- oder Machine-Learning-Modelle zu entwickeln, zu verbessern oder zu trainieren. Wir geben Google-Nutzerdaten nicht an Dritte weiter, es sei denn, dies ist für die Bereitstellung oder Verbesserung des Dienstes erforderlich oder gesetzlich vorgeschrieben. Unser Umgang mit Google-Nutzerdaten entspricht der <a href="https://developers.google.com/terms/api-services-user-data-policy" className="text-accent-700 underline hover:text-accent-800">Google API Services User Data Policy</a>, einschließlich der Anforderungen zur eingeschränkten Nutzung (Limited Use).
          </p>
          <p className="mt-3">
            <strong>KI-Funktionen, die Search-Console-Daten nutzen.</strong> Drei Funktionen, die Sie selbst starten, senden Search-Console-Daten an unseren KI-Anbieter Anthropic (Claude API), um das angeforderte Ergebnis zu erzeugen: &bdquo;Refine with AI&ldquo; im Clusters-Bericht sendet Ihre Suchanfragen, damit sie gruppiert werden können, ein Content-Brief für eine Ihrer Seiten enthält die Search-Console-Kennzahlen dieser Seite (Position, Klicks, Impressionen, deren Entwicklung und bis zu 10 verwandte Suchanfragen), und &bdquo;+ Track&ldquo; sendet die von Ihnen ausgewählte Suchanfrage, damit daraus ein Prompt für den Tracker vorgeschlagen werden kann (siehe &bdquo;Eine Search-Console-Suchanfrage verfolgen&ldquo; unten). Das Ergebnis wird in Ihrem Konto angezeigt, und Sie können ein Content-Briefing selbst weitergeben, über seinen privaten Link oder per E-Mail an eine von Ihnen eingegebene Adresse; sein generierter Text kann Search-Console-Kennzahlen oder Suchanfragen der Seite enthalten, und es wird mit Ihren übrigen Analyseergebnissen aufbewahrt. Anthropic verarbeitet diese Daten in unserem Auftrag, und seine kommerziellen Nutzungsbedingungen untersagen Anthropic, diese Daten zum Training von Modellen zu verwenden. Daten aus Google Analytics 4 werden nie an einen KI-Anbieter gesendet.
          </p>
          <p className="mt-3">
            <strong>Kennzeichnung der Suchintention.</strong> Wenn der Keywords-Bericht geladen wird, wird der Text Ihrer Search-Console-Suchanfragen mit mindestens 10 Impressionen an DataForSEO gesendet, das für jede Anfrage eine Kennzeichnung der Suchintention zurückgibt. Gesendet wird nur der Text der Suchanfragen, ohne Angaben zu Ihrem Konto.
          </p>
          <p className="mt-3">
            <strong>Eine Search-Console-Suchanfrage verfolgen.</strong> Im Bericht Questions (&bdquo;+ Track&ldquo;) und im Bericht Quick Wins (&bdquo;+ Tracker&ldquo;) können Sie eine Suchanfrage Ihrem AI Visibility Tracker hinzufügen. Der Text dieser einen Suchanfrage wird an Anthropic gesendet, zusammen mit dem Namen und der Domain Ihrer Marke, damit der Vorschlag Ihre eigene Marke nicht nennt, und Anthropic schlägt einen daraus formulierten Prompt vor; Klicks, Impressionen, Positionen oder Seiten werden nicht gesendet. Sie prüfen den Prompt und können ihn bearbeiten, bevor Sie ihn hinzufügen. Danach ist er einer Ihrer verfolgten Prompts und wird, wie jeder Prompt, den Sie selbst hinzufügen, bei jedem Tracker-Lauf an die KI-Engines und Datenanbieter gesendet, mit denen der Tracker arbeitet (siehe Abschnitt 4). Wir speichern die Suchanfrage, von der Sie ausgegangen sind, mit diesem Prompt, damit die Ansicht Questions sie als verfolgt anzeigen kann.
          </p>
          <p className="mt-3">
            <strong>E-Mails zu Produkt und Angeboten.</strong> Wenn Sie ein Konto erstellt oder einen kostenlosen Scan durchgeführt haben, können wir Ihnen gelegentlich E-Mails zu Funktionen und Angeboten von GEO Toolbox senden. Rechtsgrundlage ist unser berechtigtes Interesse, bestehende Nutzer über eine ähnliche Dienstleistung zu informieren. Dafür verwenden wir ausschließlich Ihre E-Mail-Adresse und Ihren Namen, niemals Ihre Search-Console- oder Analytics-Daten. Jede dieser E-Mails enthält einen Link, über den Sie sich mit einem Klick abmelden können, und Sie können jederzeit Widerspruch einlegen, indem Sie auf eine solche E-Mail antworten oder an <a href="mailto:samy@geotoolbox.ai" className="text-accent-700 underline hover:text-accent-800">samy@geotoolbox.ai</a> schreiben.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900">3. Speicherung und Aufbewahrung der Daten</h2>
          <p className="mt-2">
            <strong>Abgesehen von den unten aufgeführten Punkten speichern wir Ihre Rohdaten aus Google Search Console oder Google Analytics 4 nicht auf unseren Servern.</strong>{" "}Antworten der Search-Console-API werden bis zu 6 Stunden im localStorage Ihres Browsers zwischengespeichert; abgelaufene Kopien werden beim nächsten Öffnen der Anwendung gelöscht, und wenn Sie den Browserspeicher leeren, werden sie sofort entfernt.
          </p>
          <p className="mt-3">
            Die serverseitige Speicherung beschränkt sich auf:
          </p>
          <ul className="mt-2 list-disc pl-5 space-y-1">
            <li>Ihre OAuth-Tokens (Access- und Refresh-Token), verschlüsselt mit jeder verbundenen Search-Console-Property gespeichert und aufbewahrt, bis Sie diese Property trennen (Google Analytics nutzt dieselbe Google-Verbindung: Wenn Sie nur Google Analytics trennen, werden die Property-Verknüpfung und die Berichtskopien gelöscht, nicht aber die Tokens)</li>
            <li>Die Kennungen Ihrer verbundenen GSC- und GA4-Properties, die beim Trennen der Verbindung gelöscht werden</li>
            <li>Temporäre Kopien von Antworten der GA4-API und von den daraus erstellten Berichten (die Search-Console-Klicks, -Impressionen und -Positionen Ihrer Seiten enthalten können), die in Dateien auf unserem Anwendungsserver abgelegt werden, damit Seiten schnell laden: Eine Kopie wird 15 Minuten bis 6 Stunden lang wiederverwendet. Kopien, die älter als 6 Stunden sind, werden bei jeder Nutzung der GA4-Berichte automatisch gelöscht, und alle Kopien werden gelöscht, wenn Sie die Verbindung zu Google Analytics oder Search Console trennen.</li>
            <li>Den Text von Suchanfragen aus der Search Console mit einer Kennzeichnung der Suchintention, in einem Cache, mit dem wir die Suchintention einordnen. Er ist Ihrem Konto nicht zugeordnet, und Einträge, die älter als 30 Tage sind, werden automatisch gelöscht, wenn der Keywords-Bericht ausgeführt wird.</li>
            <li>Die Search-Console-Suchanfragen, die Sie mit &bdquo;+ Track&ldquo; oder &bdquo;+ Tracker&ldquo; dem Tracker hinzugefügt haben, gespeichert mit dem daraus erstellten Tracker-Prompt, damit die Ansicht Questions sie als verfolgt anzeigen kann. Sie bleiben auch dann erhalten, wenn Sie die Verbindung zur Search Console trennen oder den Prompt oder seine Marke löschen, und werden mit Ihrem Konto gelöscht; Sie können uns jederzeit bitten, sie zu entfernen.</li>
            <li>Die Zahlen Ihrer wöchentlichen E-Mail-Zusammenfassung (einschließlich Klicks, Impressionen und Top-Seiten aus der Search Console), die mit Ihrem Konto gelöscht werden</li>
            <li>Authentifizierungsprotokolle (Anmeldeversuche, Sitzungscookies) &ndash; werden nach spätestens 7 Tagen Inaktivität automatisch gelöscht</li>
            <li>Den Seitenabruf-Cache (gerendertes HTML, das wir in Ihrem Auftrag zur Analyse abgerufen haben) &ndash; bis zu 24 Stunden vorgehalten und beim nächsten Abruf ersetzt</li>
            <li>Von Ihnen erzeugte Analyseergebnisse (Scan-Berichte, Domain-Übersichten, Agent-Readiness-Prüfungen, Content-Briefs, Zitierfähigkeitsanalysen, Wettbewerber-Radar-Scans, Umwandlungen für KI-taugliche Exporte, Tracking der KI-Sichtbarkeit) &ndash; <strong>werden unbefristet aufbewahrt</strong>, damit Sie und Ihr Team die Entwicklung über die Zeit vergleichen können. Ihr Tarif bestimmt, wie viel von diesem Verlauf im Dashboard sichtbar ist: Niedrigere Tarife zeigen nur einen begrenzten Zeitraum des Scan-Verlaufs (zum Beispiel 180 Tage bei <strong>Starter</strong>), höhere Tarife Ihren vollständigen Verlauf. Ältere Daten außerhalb des Zeitraums Ihres Tarifs werden nicht angezeigt, aber niemals verändert oder gelöscht, solange Ihr Konto aktiv ist.</li>
            <li>Interne Kosten- und Audit-Protokolle zur Überwachung unserer eigenen Infrastruktur, die außer einer pseudonymen Konto-ID keine personenbezogenen Daten enthalten</li>
            <li>Fehler-Telemetrie (anonymisiert, ohne personenbezogene Daten) für bis zu 90 Tage</li>
            <li>Abrechnungs- und Vertragsunterlagen &ndash; Ihre Zustimmung zu den <a href="/terms" className="text-accent-700 underline hover:text-accent-800">AGB</a> (Version, Zeitstempel, IP-Adresse, beim Checkout angegebener Tarif und Preis), Stripe-Kunden- und Abonnementkennungen sowie Kopien der Abrechnungsmitteilungen, die wir Ihnen senden (Bestätigung des Testzeitraums, Erinnerungen, Kündigungsbestätigungen). Sie werden für die Dauer des Kontos plus 5 Jahre aufbewahrt (Verjährungsfrist für vertragliche Ansprüche); Rechnungen werden gemäß französischem Handelsrecht 10 Jahre aufbewahrt. Diese Unterlagen dienen dazu, Abrechnungsfragen und Zahlungsstreitigkeiten zu klären.</li>
          </ul>
          <p className="mt-3">
            <strong>Wie wir Google-Daten schützen.</strong> Unsere Website und unsere Anwendung werden ausschließlich über HTTPS ausgeliefert, und unser Server verbindet sich über TLS mit unserer Datenbank. OAuth-Tokens werden vor dem Speichern mit AES-256-GCM verschlüsselt, nur auf unserem Server entschlüsselt und nie an Ihren Browser gesendet. Unser Datenbank-Hoster (Neon) verschlüsselt gespeicherte Daten mit AES-256. Die temporären GA4-Dateien liegen außerhalb des Ordners, den unser Webserver ausliefert.
          </p>
          <p className="mt-3">
            <strong>Recht auf Löschung.</strong> Sie können Ihre Daten jederzeit löschen, indem Sie Ihr Konto löschen oder eine E-Mail an{" "}
            <a href="mailto:samy@geotoolbox.ai" className="text-accent-700 underline hover:text-accent-800">samy@geotoolbox.ai</a> senden. Die Löschung des gesamten Kontos führen wir innerhalb von 14 Tagen durch. Die Kontolöschung entfernt alles, was Ihrem Konto zugeordnet ist, mit Ausnahme der oben beschriebenen Abrechnungs- und Vertragsunterlagen; für den Cache der Suchintention (keinem Konto zugeordnet) und die temporären GA4-Dateien gelten die oben beschriebenen Löschregeln. Wenn Sie eine überwachte Marke aus Ihrem Dashboard entfernen, werden die Marke und ihre Watchlist sofort als gelöscht markiert (Soft Delete).
          </p>
        </section>

        <section>
          <h2 id="subprocessors" className="scroll-mt-24 text-lg font-semibold text-gray-900">4. Weitergabe von Daten</h2>
          <p className="mt-2">
            Wir verkaufen, vermieten oder teilen Ihre personenbezogenen Daten nicht mit Dritten zu Marketingzwecken. Für den Betrieb des Dienstes setzen wir die folgenden Auftragsverarbeiter ein:
          </p>
          <ul className="mt-2 list-disc pl-5 space-y-1">
            <li>Google OAuth: Authentifizierung</li>
            <li>Google Search Console API: Suchleistungsdaten</li>
            <li>Google Analytics Data API: Berichte zum KI-Traffic und zum Traffic auf Seitenebene</li>
            <li>Google Analytics 4: aggregierte Nutzungsstatistiken für unsere Website</li>
            <li>Microsoft Clarity: aggregierte Nutzungsstatistiken für unsere Website (Heatmaps und Sitzungsaufzeichnungen, bei denen sensible Texte und Eingaben maskiert werden)</li>
            <li>DataForSEO: Kennzeichnung der Suchintention für Search-Console-Suchanfragen im Keywords-Bericht (nur der Text der Suchanfragen)</li>
            <li>Anthropic: KI-Verarbeitung (Claude API) für Funktionen, die Sie starten, einschließlich der drei in Abschnitt 2 beschriebenen Search-Console-Funktionen sowie für die Einordnung der vom AI Visibility Tracker erfassten Antworten</li>
            <li>Stripe: Zahlungsabwicklung (Kartennummern speichern wir selbst niemals)</li>
            <li>Resend: E-Mail-Versand (Verifizierung, Magic Links, Zusammenfassungen sowie gelegentliche E-Mails zu Produkt und Angeboten)</li>
            <li>Vercel: Hosting der Anwendung</li>
            <li>Replit: Hosting der Anwendung (PHP-Backend)</li>
            <li>Neon: Hosting der PostgreSQL-Datenbank</li>
            <li>Sentry: Fehlerüberwachung (es werden keine personenbezogenen Daten übermittelt)</li>
          </ul>
          <p className="mt-3">
            <strong>Prompts des AI Visibility Trackers.</strong> Um die Antworten zu erhalten, die der Tracker misst, wird der Text Ihrer verfolgten Prompts (auch der mit &bdquo;+ Track&ldquo; hinzugefügten) bei jedem Tracker-Lauf an KI-Engines gesendet, direkt oder über Datenanbieter, die sie für uns abfragen. Die Engines sind OpenAI, Google (Gemini, AI Overviews und AI Mode), Microsoft (Copilot) und Perplexity sowie, wenn die Engines Claude, Grok oder DeepSeek genutzt werden, Anthropic, xAI und DeepSeek; die Datenanbieter sind DataForSEO, SerpApi, Apify, querying.ai, Anakin und OpenRouter. Die KI-Engines erhalten den Prompt als Frage und beantworten ihn nach ihren eigenen Bedingungen.
          </p>
          <p className="mt-3">
            <strong>Konnektor für KI-Assistenten (Claude und ChatGPT).</strong> Sie können Claude oder ChatGPT mit GEO Toolbox verbinden. Aus Ihrem Konto wird nichts übermittelt, bevor Sie sich anmelden und auf Allow klicken. Wenn Sie danach nach Ihren Daten fragen, ruft der Assistent sie ab, und wir senden die Antwort an das Unternehmen, das den Assistenten betreibt (Anthropic bei Claude, OpenAI bei ChatGPT): Ihre Marken und deren Websites, Themen, Wettbewerber, verfolgte Prompts, Scan-Ergebnisse, kurze Auszüge aus KI-Antworten, zitierte Websites und empfohlene Maßnahmen. Dieses Unternehmen verarbeitet die Daten nach seinen eigenen Bedingungen und seiner Datenschutzerklärung. Der Konnektor liest Ihre Daten aus Search Console und Google Analytics nicht; ein Prompt, den Sie mit &bdquo;+ Track&ldquo; aus einer Search-Console-Suchanfrage erstellt haben, gehört zu Ihren verfolgten Prompts und kann enthalten sein.
          </p>
          <p className="mt-3">
            Wir erhalten die Anfrage, die der Assistent stellt (zum Beispiel eine Marke, einen Filter oder die Adresse der Website, die geprüft werden soll), nicht Ihre Unterhaltung. Wir führen ein Protokoll dieser Anfragen und bewahren es 90 Tage auf: Zeitpunkt, Tool, App, Ergebnis und Dauer sowie kodierte Kennungen des Kontos und der geprüften Website. Dieses Protokoll enthält keine IP-Adresse. Die Schlüssel, mit denen der Assistent verbunden bleibt, speichern wir nur als Hashwerte. Der Assistent erneuert die Verbindung während der Nutzung selbst; eine Verbindung endet 30 Tage nach ihrer letzten Erneuerung, und ihre Einträge werden 30 Tage später gelöscht. Sie können eine Verbindung jederzeit in Ihrem Konto unter &bdquo;Connected apps&ldquo; beenden. Die Website-Prüfungen des Konnektors funktionieren ohne Konto: Bei einer Readiness-Prüfung speichern wir Adresse und Punktzahl der Website, und ein Bericht, den wir auf Ihren Wunsch erstellen, ist eine öffentliche Seite, die jeder mit dem Link öffnen kann.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900">5. Ihre Rechte</h2>
          <p className="mt-2">Sie können:</p>
          <ul className="mt-2 list-disc pl-5 space-y-1">
            <li>Den Zugriff von GEO Toolbox auf Ihr Google-Konto jederzeit unter <a href="https://myaccount.google.com/permissions" className="text-accent-700 underline hover:text-accent-800">https://myaccount.google.com/permissions</a> widerrufen</li>
            <li>GSC oder GA4 im Tab &bdquo;Analytics&ldquo; der App trennen (über den Link &bdquo;disconnect&ldquo; unter dem Badge des verbundenen Kontos)</li>
            <li>Die Löschung aller serverseitigen, Ihrem Konto zugeordneten Daten (mit Ausnahme der in Abschnitt 3 beschriebenen Abrechnungs- und Vertragsunterlagen) per E-Mail an <a href="mailto:samy@geotoolbox.ai" className="text-accent-700 underline hover:text-accent-800">samy@geotoolbox.ai</a> verlangen; wir antworten innerhalb von 14 Tagen</li>
            <li>Lokal zwischengespeicherte Daten löschen, indem Sie Ihren Browserspeicher leeren</li>
          </ul>
          <p className="mt-3">
            Wenn Sie sich im Europäischen Wirtschaftsraum, im Vereinigten Königreich oder in der Schweiz befinden, stehen Ihnen nach der DSGVO (Art. 15&ndash;21) zusätzlich das Recht auf <strong>Auskunft</strong>, <strong>Berichtigung</strong>, <strong>Löschung</strong>, <strong>Einschränkung der Verarbeitung</strong>, <strong>Datenübertragbarkeit</strong> und <strong>Widerspruch</strong> zu sowie das Recht, eine <strong>Einwilligung jederzeit zu widerrufen</strong>, ohne dass die Rechtmäßigkeit der bis zum Widerruf erfolgten Verarbeitung berührt wird. Um eines dieser Rechte auszuüben, schreiben Sie an{" "}
            <a href="mailto:samy@geotoolbox.ai" className="text-accent-700 underline hover:text-accent-800">samy@geotoolbox.ai</a>. Außerdem haben Sie das Recht, sich bei Ihrer zuständigen Aufsichtsbehörde zu beschweren &ndash; in Frankreich ist dies die CNIL (<a href="https://www.cnil.fr" className="text-accent-700 underline hover:text-accent-800">cnil.fr</a>), in Deutschland die Datenschutzaufsichtsbehörde Ihres Bundeslandes (<a href="https://www.bfdi.bund.de/DE/Service/Anschriften/Laender/Laender-node.html" className="text-accent-700 underline hover:text-accent-800">Übersicht der Landesbehörden</a>).
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900">6. Cookies und Einwilligung</h2>
          <p className="mt-2">
            Wir verwenden <strong>unbedingt erforderliche Cookies</strong> für die Sitzungsverwaltung, die Sicherheit (CSRF-Schutz) und um Ihre Cookie-Auswahl zu speichern. Diese sind immer aktiv und erfordern keine Einwilligung.
          </p>
          <p className="mt-3">
            Außerdem verwenden wir die nachstehend beschriebenen Analyse-Cookies; soweit das anwendbare Recht eine Einwilligung verlangt &ndash; unter anderem für Besucher aus dem EWR, dem Vereinigten Königreich und der Schweiz —, werden diese Tools erst aktiviert, nachdem Sie im Einwilligungsbanner zugestimmt haben. Gesetzt werden sie von <strong>Google Analytics 4</strong> (aggregierter Traffic, aufgerufene Seiten, Gerätetyp, ungefährer Standort) und <strong>Microsoft Clarity</strong>{" "}(aggregierte Interaktionsmuster, einschließlich Heatmaps und Sitzungsaufzeichnungen, bei denen sensible Texte und Formulareingaben maskiert werden). Keines der beiden Tools wird für Werbung oder seitenübergreifendes Tracking eingesetzt.
          </p>
          <p className="mt-3">
            Wenn Sie uns aus dem EWR, dem Vereinigten Königreich oder der Schweiz besuchen, <strong>werden keine Analyse-Tools aktiviert, bevor Sie</strong> im Einwilligungsbanner <strong>zugestimmt haben</strong>. Sie können mit einem Klick ablehnen (die Ablehnung wird 6 Monate / 180 Tage gespeichert, eine Zustimmung 12 Monate / 365 Tage) und Ihre Auswahl jederzeit ändern: über den Link <strong>Cookie-Einstellungen</strong> in der Fußzeile der Website, über den Link <strong>Cookie settings</strong> auf der Kontoseite (Account) der App oder indem Sie das Cookie <code className="px-1 py-0.5 rounded bg-gray-100 text-[13px]">sg_consent</code> löschen. Zusätzlich setzen wir ein kurzlebiges Cookie <code className="px-1 py-0.5 rounded bg-gray-100 text-[13px]">sg_cc</code>, das nur Ihren Ländercode enthält (oder den Wert <code className="px-1 py-0.5 rounded bg-gray-100 text-[13px]">unknown</code>, wenn er sich nicht ermitteln lässt) und mit dem wir entscheiden, ob das Banner angezeigt werden muss; es enthält keine Kennung.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900">7. Internationale Datenübermittlungen</h2>
          <p className="mt-2">
            Wir haben unseren Sitz in der Europäischen Union, und mehrere der in Abschnitt 4 genannten Auftragsverarbeiter (darunter Google, Microsoft, Anthropic, Vercel, Neon, Stripe und Sentry) verarbeiten Daten in den Vereinigten Staaten. Werden personenbezogene Daten von Personen im EWR, im Vereinigten Königreich oder in der Schweiz in die Vereinigten Staaten übermittelt, stützen wir uns auf das <strong>EU&ndash;U.S. Data Privacy Framework</strong> (einschließlich seiner Erweiterungen für das Vereinigte Königreich und die Schweiz), sofern der Anbieter über eine aktive Zertifizierung verfügt, und andernfalls auf die <strong>Standardvertragsklauseln</strong>{" "}der Europäischen Kommission, die in den Auftragsverarbeitungsvertrag des Anbieters aufgenommen sind. Unabhängig davon erhalten die KI-Engines und Datenanbieter, mit denen der AI Visibility Tracker arbeitet (Abschnitt 4), den Text Ihrer verfolgten Prompts, und die Engines beantworten sie nach ihren eigenen Bedingungen; einige haben ihren Sitz außerhalb der EU, unter anderem in den Vereinigten Staaten, und DeepSeek gibt an, Daten auf Servern in der Volksrepublik China zu speichern. Analysedaten (Google Analytics, Microsoft Clarity) werden für Besucher aus dem EWR, dem Vereinigten Königreich und der Schweiz überhaupt erst nach ausdrücklicher Einwilligung verarbeitet (siehe Abschnitt 6).
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900">8. Kontakt</h2>
          <p className="mt-2">
            Bei Fragen zum Datenschutz oder für Anträge auf Löschung Ihrer Daten schreiben Sie an{" "}
            <a href="mailto:samy@geotoolbox.ai" className="text-accent-700 underline hover:text-accent-800">samy@geotoolbox.ai</a>.
          </p>
        </section>
      </div>
    </div>
  )
}
