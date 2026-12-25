import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { setRequestLocale } from "next-intl/server"
import { siteConfig } from "@/lib/config"
import { PrivacyEs } from "@/components/legal/privacy-es"
import { PrivacyDe } from "@/components/legal/privacy-de"
import { LegalFrame } from "@/components/legal/legal-frame"

// SG_CONSENT_V1 legal closure (2026-07-28) — French privacy policy for the FR
// funnel (CNIL expects consent/privacy information in the visitor's language).
// Reached ONLY as /fr/privacy: the middleware matcher routes /fr/:path* through
// next-intl into this [locale] tree; bare /privacy (one segment, outside the
// middleware matcher) resolves only to the (marketing)/privacy EN page, so the
// two routes cannot collide. locale="en" here 404s defensively rather than
// duplicating the EN page. Content mirrors the EN policy section-for-section;
// the note at the top states the EN version prevails on any divergence.

// SG_PRIVACY_LOCALES (2026-11-19): /es/privacy and /de/privacy 404'd while the footer of every ES/DE page
// linked to them (this native-FR route predates the ES/DE locales; SG_LEGAL_V2 fixed /terms, /refund-policy
// and /legal but not privacy). Native ES/DE translations of the EN policy (EN prevails), Opus-written and
// reviewed by Opus + Codex.
const NATIVE_META: Record<"es" | "de", { title: string; description: string }> = {
  es: { title: "Política de privacidad", description: "Cómo GEO Toolbox recopila, utiliza y protege los datos." },
  de: { title: "Datenschutzerklärung", description: "Wie GEO Toolbox Daten erhebt, nutzt und schützt." },
}
const LANGS = {
  en: `${siteConfig.url}/privacy`,
  fr: `${siteConfig.url}/fr/privacy`,
  es: `${siteConfig.url}/es/privacy`,
  de: `${siteConfig.url}/de/privacy`,
  "x-default": `${siteConfig.url}/privacy`,
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  if (locale === "es" || locale === "de") {
    return {
      title: NATIVE_META[locale].title,
      description: NATIVE_META[locale].description,
      alternates: { canonical: `${siteConfig.url}/${locale}/privacy`, languages: LANGS },
    }
  }
  if (locale !== "fr") return {}
  return {
    title: "Politique de confidentialité",
    description: "Comment GEO Toolbox collecte, utilise et protège vos données.",
    alternates: {
      canonical: `${siteConfig.url}/fr/privacy`,
      languages: LANGS,
    },
  }
}

export default async function PrivacyPageFr({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (locale === "es" || locale === "de") {
    setRequestLocale(locale)
    return <LegalFrame>{locale === "es" ? <PrivacyEs /> : <PrivacyDe />}</LegalFrame>
  }
  if (locale !== "fr") notFound()
  setRequestLocale(locale)

  return (
    <LegalFrame><div className="mx-auto max-w-3xl px-6 py-16 sm:py-24">
      <h1 className="text-3xl font-bold tracking-tight text-gray-900">Politique de confidentialité</h1>
      <p className="mt-2 text-sm text-gray-600">Dernière mise à jour : 25 décembre 2026</p>
      <p className="mt-2 text-xs text-gray-500">
        Cette traduction est fournie à titre de commodité. En cas de divergence, la{" "}
        <a href="/privacy" className="underline">version anglaise</a> prévaut.
      </p>

      <div className="mt-10 space-y-8 text-[15px] leading-relaxed text-gray-600">
        <section>
          <h2 className="text-lg font-semibold text-gray-900">1. Les données que nous collectons</h2>
          <p className="mt-2">
            Lorsque vous vous connectez avec Google, nous recevons votre <strong>nom</strong>, votre <strong>adresse e-mail</strong>, votre <strong>photo de profil</strong>, l&rsquo;indication que Google a vérifié ou non cette adresse e-mail et l&rsquo;identifiant unique de votre compte Google. Nous conservons l&rsquo;identifiant et, pour un nouveau compte, le nom et l&rsquo;adresse e-mail, afin de reconnaître votre compte ; la photo de profil n&rsquo;est ni utilisée ni conservée.
          </p>
          <p className="mt-3">
            Si vous connectez Google Search Console, nous accédons à la liste de vos propriétés GSC et à vos <strong>données de performance de recherche</strong> (requêtes, clics, impressions, taux de clics, position moyenne, pays, appareil, page, date, apparence dans les résultats de recherche et performances dans Google Discover) pour les sites que vous autorisez, via le scope <code className="px-1 py-0.5 rounded bg-gray-100 text-[13px]">https://www.googleapis.com/auth/webmasters.readonly</code>.
          </p>
          <p className="mt-3">
            Si vous connectez Google Analytics 4, nous accédons à la liste de vos propriétés GA4 et à vos <strong>métriques de trafic</strong> (sessions, utilisateurs, nouveaux utilisateurs et utilisateurs connus, sessions avec engagement, taux d&rsquo;engagement, durée moyenne des sessions, pages et écrans vus par session, événements clés/conversions, revenus, date, pages d&rsquo;atterrissage, sources de trafic, campagnes, termes de campagne et contenus d&rsquo;annonce, groupes de canaux par défaut, pays, appareil) via le scope <code className="px-1 py-0.5 rounded bg-gray-100 text-[13px]">https://www.googleapis.com/auth/analytics.readonly</code>. Nous les utilisons pour identifier le trafic issu des moteurs de recherche et assistants IA (ChatGPT, Gemini, Claude, Perplexity, Copilot, Grok, DeepSeek et d&rsquo;autres). Pour les rapports par page et de conversion, nous pouvons aussi lire les noms d&rsquo;événements, les chemins et titres de pages, les noms d&rsquo;hôte, ainsi que la source et le support par lesquels les visiteurs sont arrivés pour la première fois sur votre site.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900">2. Comment nous utilisons vos données</h2>
          <ul className="mt-2 list-disc pl-5 space-y-1">
            <li>Pour vous authentifier et afficher les informations de votre compte</li>
            <li>Pour afficher vos données Google Search Console et Google Analytics 4 dans le tableau de bord GEO Toolbox</li>
            <li>Pour croiser, dans l&rsquo;onglet Analytics de l&rsquo;application, les chiffres Search Console et Google Analytics 4 de vos pages avec des données GEO Toolbox (vos citations du Tracker et vos scores de citabilité, ainsi que la dernière analyse Agent Readiness publique de votre domaine) ; ce croisement se fait sur nos serveurs et rien n&rsquo;est envoyé à un tiers</li>
            <li>Pour exécuter les fonctionnalités d&rsquo;IA que vous lancez vous-même : regroupement de vos requêtes de recherche, rédaction de briefs de contenu et proposition d&rsquo;un prompt du Tracker à partir d&rsquo;une recherche que vous choisissez de suivre (voir ci-dessous)</li>
            <li>Pour vous envoyer un récapitulatif hebdomadaire de vos résultats par e-mail, y compris les clics, impressions et meilleures pages Search Console des 7 derniers jours</li>
            <li>Pour générer des rapports de visibilité IA pour vos domaines</li>
            <li>Pour vous envoyer de temps en temps des e-mails sur les fonctionnalités et les offres de GEO Toolbox (voir ci-dessous ; désinscription possible à tout moment)</li>
          </ul>
          <p className="mt-3">
            <strong>Les données Search Console et Google Analytics servent uniquement à fournir les fonctionnalités listées ci-dessus (votre tableau de bord et les outils de l&rsquo;application, les fonctionnalités d&rsquo;IA que vous lancez et votre récapitulatif hebdomadaire), jamais aux e-mails sur le produit et les offres, à la publicité, à des décisions de crédit ni à une vente à des courtiers en données.</strong> Nous n&rsquo;utilisons pas les données utilisateur Google pour développer, améliorer ou entraîner des modèles d&rsquo;IA ou d&rsquo;apprentissage automatique généralisés. Nous ne transférons pas les données utilisateur Google à des tiers, sauf lorsque cela est nécessaire pour fournir ou améliorer le Service, ou lorsque la loi l&rsquo;exige. Notre traitement des données utilisateur Google est conforme à la <a href="https://developers.google.com/terms/api-services-user-data-policy" className="text-accent-700 underline hover:text-accent-800">Google API Services User Data Policy</a>, y compris ses exigences d&rsquo;utilisation limitée (Limited Use).
          </p>
          <p className="mt-3">
            <strong>Fonctionnalités d&rsquo;IA qui utilisent les données Search Console.</strong> Trois fonctionnalités que vous lancez vous-même envoient des données Search Console à notre fournisseur d&rsquo;IA, Anthropic (API Claude), pour produire le résultat demandé : &laquo;&nbsp;Refine with AI&nbsp;&raquo; dans le rapport Clusters envoie vos requêtes de recherche pour les regrouper, un brief de contenu pour l&rsquo;une de vos pages inclut les indicateurs Search Console de cette page (position, clics, impressions, leur évolution et jusqu&rsquo;à 10 requêtes de recherche associées), et &laquo;&nbsp;+ Track&nbsp;&raquo; envoie la recherche que vous avez choisie afin d&rsquo;en tirer une proposition de prompt pour le Tracker (voir &laquo;&nbsp;Suivre une recherche Search Console&nbsp;&raquo; ci-dessous). Le résultat apparaît dans votre compte, et vous pouvez vous-même partager un brief de contenu, via son lien privé ou en l&rsquo;envoyant par e-mail à l&rsquo;adresse que vous saisissez ; son texte généré peut citer des métriques ou des requêtes Search Console de la page, et il est conservé avec vos autres analyses. Anthropic traite ces données pour notre compte, et ses conditions commerciales lui interdisent de les utiliser pour entraîner des modèles. Les données Google Analytics 4 ne sont jamais envoyées à un fournisseur d&rsquo;IA.
          </p>
          <p className="mt-3">
            <strong>Étiquettes d&rsquo;intention de recherche.</strong> Au chargement du rapport Keywords, le texte de vos requêtes Search Console ayant au moins 10 impressions est envoyé à DataForSEO, qui renvoie une étiquette d&rsquo;intention de recherche pour chaque requête. Seul le texte des requêtes est envoyé, sans les informations de votre compte.
          </p>
          <p className="mt-3">
            <strong>Suivre une recherche Search Console.</strong> Dans le rapport Questions (&laquo;&nbsp;+ Track&nbsp;&raquo;) et le rapport Quick Wins (&laquo;&nbsp;+ Tracker&nbsp;&raquo;), vous pouvez ajouter une recherche à votre AI Visibility Tracker. Le texte de cette seule recherche est envoyé à Anthropic, avec le nom et le domaine de votre marque pour que la proposition ne cite pas votre propre marque, et Anthropic propose un prompt rédigé à partir de cette recherche ; aucune autre donnée (clics, impressions, positions, pages) n&rsquo;est envoyée. Vous relisez le prompt et pouvez le modifier avant de l&rsquo;ajouter. Une fois ajouté, il fait partie de vos prompts suivis et, comme tout prompt que vous ajoutez vous-même, son texte est envoyé, à chaque exécution du Tracker, aux moteurs de réponse IA et aux fournisseurs de données sur lesquels s&rsquo;appuie le Tracker (voir la section 4). Nous conservons la recherche d&rsquo;origine avec ce prompt, pour que la vue Questions puisse l&rsquo;afficher comme suivie.
          </p>
          <p className="mt-3">
            <strong>E-mails sur le produit et les offres.</strong> Si vous avez créé un compte ou lancé un scan gratuit, nous pouvons vous écrire de temps en temps au sujet des fonctionnalités et des offres de GEO Toolbox, sur la base de notre intérêt légitime à informer nos utilisateurs d&rsquo;un service similaire. Nous n&rsquo;utilisons pour cela que votre adresse e-mail et votre nom, jamais vos données Search Console ou Analytics. Chacun de ces e-mails contient un lien de désinscription en un clic, et vous pouvez vous y opposer à tout moment en y répondant ou en écrivant à <a href="mailto:samy@geotoolbox.ai" className="text-accent-700 underline hover:text-accent-800">samy@geotoolbox.ai</a>.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900">3. Stockage et conservation des données</h2>
          <p className="mt-2">
            <strong>En dehors des éléments listés ci-dessous, nous ne stockons pas vos données brutes Google Search Console ou Google Analytics 4 sur nos serveurs.</strong> Les réponses de l&rsquo;API Search Console sont mises en cache dans le localStorage de votre navigateur pendant 6 heures au maximum ; les copies expirées sont supprimées la prochaine fois que vous ouvrez l&rsquo;application, et vider le stockage de votre navigateur les supprime immédiatement.
          </p>
          <p className="mt-3">Le stockage côté serveur se limite à :</p>
          <ul className="mt-2 list-disc pl-5 space-y-1">
            <li>Vos jetons OAuth (accès et rafraîchissement), chiffrés au repos, enregistrés avec chaque propriété Search Console connectée et conservés jusqu&rsquo;à ce que vous déconnectiez cette propriété (Google Analytics utilise la même connexion Google : déconnecter seulement Google Analytics supprime le lien vers la propriété et les copies de rapports, mais pas les jetons)</li>
            <li>Les identifiants de vos propriétés GSC et GA4 connectées, supprimés lorsque vous déconnectez l&rsquo;intégration concernée</li>
            <li>Des copies temporaires des réponses de l&rsquo;API GA4 et des rapports construits à partir de celles-ci (qui peuvent inclure les clics, impressions et positions Search Console de vos pages), conservées dans des fichiers sur notre serveur d&rsquo;application pour accélérer l&rsquo;affichage : une copie est réutilisée pendant 15 minutes à 6 heures. Les copies de plus de 6 heures sont supprimées automatiquement chaque fois que les rapports GA4 sont utilisés, et toutes les copies sont supprimées lorsque vous déconnectez Google Analytics ou Search Console.</li>
            <li>Le texte des requêtes de recherche issues de Search Console, avec une étiquette d&rsquo;intention de recherche, dans un cache qui sert à classer l&rsquo;intention de recherche. Il n&rsquo;est pas lié à votre compte, et les entrées de plus de 30 jours sont supprimées automatiquement lorsque le rapport Keywords s&rsquo;exécute.</li>
            <li>Les recherches Search Console que vous avez ajoutées au Tracker avec &laquo;&nbsp;+ Track&nbsp;&raquo; ou &laquo;&nbsp;+ Tracker&nbsp;&raquo;, enregistrées avec le prompt du Tracker créé à partir de chacune d&rsquo;elles pour que la vue Questions puisse les afficher comme suivies. Elles sont conservées même si vous déconnectez Search Console ou supprimez le prompt ou sa marque, et sont supprimées avec votre compte ; vous pouvez nous demander de les supprimer à tout moment.</li>
            <li>Les chiffres de votre récapitulatif hebdomadaire par e-mail (dont les clics, impressions et meilleures pages Search Console), supprimés avec votre compte</li>
            <li>Les journaux d&rsquo;authentification (tentatives de connexion, cookies de session) — purgés automatiquement sous 7 jours d&rsquo;inactivité</li>
            <li>Le cache de récupération de pages (HTML rendu que nous récupérons pour analyse en votre nom) — conservé jusqu&rsquo;à 24 heures, puis remplacé à la récupération suivante</li>
            <li>Les résultats d&rsquo;analyse que vous générez (rapports de scan, aperçus de domaine, vérifications agent-readiness, briefs de contenu, analyses de citabilité, scans concurrents, exports AI-ready, suivi de visibilité IA) — <strong>conservés sans limite de durée</strong> afin que vous et votre équipe puissiez comparer les performances dans le temps. Votre forfait détermine la fenêtre d&rsquo;historique visible dans le tableau de bord (par exemple 180 jours pour <strong>Starter</strong>) : les formules inférieures affichent une fenêtre limitée, tandis que les formules supérieures affichent l&rsquo;intégralité de votre historique. Les données plus anciennes ne sont pas affichées mais ne sont ni modifiées ni supprimées tant que votre compte est actif.</li>
            <li>Des journaux internes de coûts et d&rsquo;audit pour la supervision de notre infrastructure, sans donnée personnelle au-delà d&rsquo;un identifiant de compte pseudonymisé</li>
            <li>La télémétrie d&rsquo;erreurs (anonymisée, sans donnée personnelle) pendant 90 jours au maximum</li>
            <li>Données de facturation et de contrat &mdash; votre acceptation des <a href="/terms" className="text-accent-700 underline hover:text-accent-800">Conditions générales</a> (version, horodatage, adresse IP, formule et prix affichés au paiement), identifiants client/abonnement Stripe, et copies des communications de facturation que nous vous envoyons (confirmation d&apos;essai, rappels, confirmations de résiliation). Conservées pendant la durée du compte plus 5 ans (prescription contractuelle) ; les factures sont conservées 10 ans conformément au Code de commerce. Ces données servent à traiter les questions de facturation et les litiges de paiement.</li>
          </ul>
          <p className="mt-3">
            <strong>Comment nous protégeons les données Google.</strong> Notre site et notre application ne sont servis qu&rsquo;en HTTPS, et notre serveur se connecte à notre base de données via TLS. Les jetons OAuth sont chiffrés en AES-256-GCM avant d&rsquo;être enregistrés, ne sont déchiffrés que sur notre serveur et ne sont jamais envoyés à votre navigateur. Notre hébergeur de base de données (Neon) chiffre les données stockées en AES-256. Les fichiers GA4 temporaires sont stockés en dehors du dossier que sert notre serveur web.
          </p>
          <p className="mt-3">
            <strong>Droit à l&rsquo;effacement.</strong> Vous pouvez supprimer vos données à tout moment en supprimant votre compte ou en écrivant à{" "}
            <a href="mailto:samy@geotoolbox.ai" className="text-accent-700 underline hover:text-accent-800">samy@geotoolbox.ai</a>. Nous traitons la suppression complète du compte sous 14 jours. La suppression du compte efface tout ce qui est lié à votre compte, à l&rsquo;exception des documents de facturation et contractuels décrits ci-dessus ; le cache d&rsquo;intention de recherche (rattaché à aucun compte) et les fichiers GA4 temporaires suivent les règles de suppression décrites ci-dessus. Retirer une marque suivie de votre tableau de bord la supprime immédiatement (suppression logique), ainsi que sa liste de suivi.
          </p>
        </section>

        <section>
          <h2 id="subprocessors" className="scroll-mt-24 text-lg font-semibold text-gray-900">4. Partage des données</h2>
          <p className="mt-2">
            Nous ne vendons, ne louons ni ne partageons vos données personnelles avec des tiers à des fins marketing. Nous faisons appel aux sous-traitants suivants pour exploiter le Service :
          </p>
          <ul className="mt-2 list-disc pl-5 space-y-1">
            <li>Google OAuth : authentification</li>
            <li>API Google Search Console : données de performance de recherche</li>
            <li>API Google Analytics Data : rapports de trafic IA et de trafic par page</li>
            <li>Google Analytics 4 : statistiques d&rsquo;usage agrégées de notre site</li>
            <li>Microsoft Clarity : statistiques d&rsquo;usage agrégées de notre site (cartes de chaleur et relecture de session avec masquage des textes sensibles et des champs)</li>
            <li>DataForSEO : étiquettes d&rsquo;intention de recherche pour les requêtes Search Console du rapport Keywords (texte des requêtes uniquement)</li>
            <li>Anthropic : traitement par IA (API Claude) pour les fonctionnalités que vous lancez, dont les trois fonctionnalités Search Console décrites à la section 2, et classification des réponses collectées par l&rsquo;AI Visibility Tracker</li>
            <li>Stripe : traitement des paiements (nous ne stockons jamais les numéros de carte)</li>
            <li>Resend : envoi d&rsquo;e-mails (vérification, liens magiques, récapitulatifs, et e-mails occasionnels sur le produit et les offres)</li>
            <li>Vercel : hébergement de l&rsquo;application</li>
            <li>Replit : hébergement de l&rsquo;application (backend PHP)</li>
            <li>Neon : hébergement de la base de données PostgreSQL</li>
            <li>Sentry : supervision des erreurs (aucune donnée personnelle transmise)</li>
          </ul>
          <p className="mt-3">
            <strong>Prompts de l&rsquo;AI Visibility Tracker.</strong> Pour obtenir les réponses que mesure le Tracker, le texte de vos prompts suivis (y compris ceux ajoutés avec &laquo;&nbsp;+ Track&nbsp;&raquo;) est envoyé à chaque exécution du Tracker à des moteurs de réponse IA, directement ou via des fournisseurs de données qui les interrogent pour notre compte. Les moteurs sont OpenAI, Google (Gemini, AI Overviews et AI Mode), Microsoft (Copilot) et Perplexity, ainsi que, lorsque les moteurs Claude, Grok ou DeepSeek sont utilisés, Anthropic, xAI et DeepSeek ; les fournisseurs de données sont DataForSEO, SerpApi, Apify, querying.ai, Anakin et OpenRouter. Les moteurs de réponse IA reçoivent le prompt sous forme de question et y répondent selon leurs propres conditions.
          </p>
          <p className="mt-3">
            <strong>Connecteur pour assistants IA (Claude et ChatGPT).</strong> Vous pouvez connecter Claude ou ChatGPT à GEO Toolbox. Rien de votre compte n&rsquo;est envoyé avant que vous vous connectiez et cliquiez sur Allow. Ensuite, lorsque vous posez une question sur vos données, l&rsquo;assistant les demande et nous envoyons la réponse à l&rsquo;entreprise qui exploite l&rsquo;assistant (Anthropic pour Claude, OpenAI pour ChatGPT) : vos marques et leurs sites, thèmes, concurrents, prompts suivis, résultats de scan, courts extraits de réponses IA, sites cités et actions recommandées. Cette entreprise traite ces données selon ses propres conditions et sa politique de confidentialité. Le connecteur ne lit pas vos données Search Console ni Google Analytics ; un prompt que vous avez créé à partir d&rsquo;une recherche Search Console avec &laquo;&nbsp;+ Track&nbsp;&raquo; fait partie de vos prompts suivis et peut être inclus.
          </p>
          <p className="mt-3">
            Nous recevons la demande que fait l&rsquo;assistant (par exemple une marque, un filtre ou l&rsquo;adresse du site à vérifier), pas votre conversation. Nous conservons un journal de ces demandes pendant 90 jours : heure, outil, application, résultat et durée, ainsi que des identifiants codés du compte et du site vérifié. Ce journal ne contient pas d&rsquo;adresse IP. Les clés qui maintiennent la connexion de l&rsquo;assistant ne sont enregistrées que sous forme de hachages. L&rsquo;assistant renouvelle lui-même la connexion tant qu&rsquo;elle est utilisée ; une connexion prend fin 30 jours après son dernier renouvellement, et ses enregistrements sont supprimés 30 jours plus tard. Vous pouvez mettre fin à une connexion à tout moment dans &laquo;&nbsp;Connected apps&nbsp;&raquo;, dans votre compte. Les vérifications de sites du connecteur fonctionnent sans compte : pour une vérification de préparation à l&rsquo;IA, nous conservons l&rsquo;adresse et le score du site, et un rapport que vous nous demandez de créer est une page publique que toute personne disposant du lien peut ouvrir.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900">5. Vos droits</h2>
          <p className="mt-2">Vous pouvez :</p>
          <ul className="mt-2 list-disc pl-5 space-y-1">
            <li>Révoquer à tout moment l&rsquo;accès de GEO Toolbox à votre compte Google sur <a href="https://myaccount.google.com/permissions" className="text-accent-700 underline hover:text-accent-800">https://myaccount.google.com/permissions</a></li>
            <li>Déconnecter GSC ou GA4 depuis l&rsquo;onglet Analytics de l&rsquo;application (lien « disconnect » sous le badge du compte connecté)</li>
            <li>Demander la suppression de toutes les données côté serveur liées à votre compte (à l&rsquo;exception des documents de facturation et contractuels décrits à la section 3) en écrivant à <a href="mailto:samy@geotoolbox.ai" className="text-accent-700 underline hover:text-accent-800">samy@geotoolbox.ai</a> ; nous répondons sous 14 jours</li>
            <li>Effacer les données mises en cache localement en vidant le stockage de votre navigateur</li>
          </ul>
          <p className="mt-3">
            Si vous vous trouvez dans l&rsquo;Espace économique européen, au Royaume-Uni ou en Suisse, vous disposez en outre des droits d&rsquo;<strong>accès</strong>, de <strong>rectification</strong>, d&rsquo;<strong>effacement</strong>, de <strong>limitation du traitement</strong>, de <strong>portabilité</strong> et d&rsquo;<strong>opposition</strong> prévus par le RGPD (articles 15 à 21), ainsi que du droit de <strong>retirer votre consentement à tout moment</strong>, sans que cela affecte la licéité du traitement antérieur. Pour exercer ces droits, écrivez à{" "}
            <a href="mailto:samy@geotoolbox.ai" className="text-accent-700 underline hover:text-accent-800">samy@geotoolbox.ai</a>. Vous avez également le droit d&rsquo;introduire une réclamation auprès de votre autorité de contrôle — en France, la CNIL (<a href="https://www.cnil.fr" className="text-accent-700 underline hover:text-accent-800">cnil.fr</a>).
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900">6. Cookies et consentement</h2>
          <p className="mt-2">
            Nous utilisons des <strong>cookies strictement nécessaires</strong> pour la gestion de session, la sécurité (protection CSRF) et la mémorisation de votre choix en matière de cookies. Ils sont toujours actifs et ne requièrent pas de consentement.
          </p>
          <p className="mt-3">
            Nous utilisons également les cookies de mesure d&rsquo;audience décrits ci-dessous ; lorsque la réglementation applicable exige votre consentement — notamment pour les visiteurs de l&rsquo;EEE, du Royaume-Uni et de la Suisse — ces outils ne sont activés qu&rsquo;après votre acceptation du bandeau. Ils sont déposés par <strong>Google Analytics 4</strong> (trafic agrégé, pages vues, type d&rsquo;appareil, localisation approximative) et <strong>Microsoft Clarity</strong>{" "}(schémas d&rsquo;interaction agrégés, y compris cartes de chaleur et relectures de session masquant les textes sensibles et les champs de formulaire). Aucun de ces outils n&rsquo;est utilisé à des fins publicitaires ni de suivi inter-sites.
          </p>
          <p className="mt-3">
            Si vous nous rendez visite depuis l&rsquo;EEE, le Royaume-Uni ou la Suisse, <strong>aucun outil de mesure d&rsquo;audience ne s&rsquo;exécute avant votre acceptation</strong> du bandeau de consentement. Vous pouvez refuser en un clic (choix mémorisé 6 mois / 180 jours ; l&rsquo;acceptation est mémorisée 12 mois / 365 jours) et changer d&rsquo;avis à tout moment via le lien <strong>Paramètres des cookies</strong> en pied de page du site, le lien <strong>Cookie settings</strong> de la page Compte de l&rsquo;application, ou en supprimant le cookie <code className="px-1 py-0.5 rounded bg-gray-100 text-[13px]">sg_consent</code>. Nous déposons aussi un cookie de courte durée <code className="px-1 py-0.5 rounded bg-gray-100 text-[13px]">sg_cc</code> contenant uniquement votre code pays (ou la valeur <code className="px-1 py-0.5 rounded bg-gray-100 text-[13px]">unknown</code>{" "}s&rsquo;il ne peut être déterminé), servant à déterminer si le bandeau s&rsquo;applique ; il ne contient aucun identifiant.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900">7. Transferts internationaux de données</h2>
          <p className="mt-2">
            Nous sommes établis dans l&rsquo;Union européenne, et plusieurs des sous-traitants listés à la section 4 (dont Google, Microsoft, Anthropic, Vercel, Neon, Stripe et Sentry) traitent des données aux États-Unis. Lorsque des données personnelles de résidents de l&rsquo;EEE, du Royaume-Uni ou de la Suisse sont transférées vers les États-Unis, nous nous appuyons sur le <strong>cadre de protection des données UE&ndash;États-Unis</strong> (EU&ndash;U.S. Data Privacy Framework, et ses extensions britannique et suisse) lorsque le prestataire dispose d&rsquo;une certification active, et sur les <strong>clauses contractuelles types</strong>{" "}de la Commission européenne intégrées à l&rsquo;accord de traitement des données du prestataire dans les autres cas. Par ailleurs, les moteurs de réponse IA et les fournisseurs de données sur lesquels s&rsquo;appuie l&rsquo;AI Visibility Tracker (section 4) reçoivent le texte de vos prompts suivis, et les moteurs y répondent selon leurs propres conditions ; certains sont établis hors de l&rsquo;UE, notamment aux États-Unis, et DeepSeek indique stocker les données sur des serveurs situés en République populaire de Chine. Les données de mesure d&rsquo;audience (Google Analytics, Microsoft Clarity) ne sont traitées, pour les visiteurs de l&rsquo;EEE, du Royaume-Uni et de la Suisse, qu&rsquo;après consentement explicite (voir la section 6).
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900">8. Contact</h2>
          <p className="mt-2">
            Pour toute question relative à la confidentialité ou demande de suppression de données, écrivez à{" "}
            <a href="mailto:samy@geotoolbox.ai" className="text-accent-700 underline hover:text-accent-800">samy@geotoolbox.ai</a>.
          </p>
        </section>
      </div>
    </div></LegalFrame>
  )
}
