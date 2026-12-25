import type { ReactNode } from "react"

// Shared EN privacy policy body. Rendered at /privacy (EN) and at /es/privacy + /de/privacy with a
// locale note until native ES/DE translations ship (FR has its own native page in app/[locale]/privacy).
export function PrivacyContent({ localeNote }: { localeNote?: ReactNode } = {}) {
  return (
    <div className="mx-auto max-w-3xl px-6 py-16 sm:py-24">
      <h1 className="text-3xl font-bold tracking-tight text-gray-900">Privacy Policy</h1>
      <p className="mt-2 text-sm text-gray-600">Last updated: December 25, 2026</p>
      {localeNote}

      <div className="mt-10 space-y-8 text-[15px] leading-relaxed text-gray-600">
        <section>
          <h2 className="text-lg font-semibold text-gray-900">1. What We Collect</h2>
          <p className="mt-2">
            When you sign in with Google, we receive your <strong>name</strong>, <strong>email address</strong>, <strong>profile picture</strong>, whether Google has verified the email address, and your Google account&apos;s unique ID. We store the ID and, for a new account, the name and email address, to identify your account; the profile picture is not used or stored.
          </p>
          <p className="mt-3">
            If you connect Google Search Console, we access your GSC property list and <strong>search performance data</strong> (queries, clicks, impressions, click-through rate, average position, country, device, page, date, search appearance, and Google Discover performance) for the sites you authorize, under the <code className="px-1 py-0.5 rounded bg-gray-100 text-[13px]">https://www.googleapis.com/auth/webmasters.readonly</code> scope.
          </p>
          <p className="mt-3">
            If you connect Google Analytics 4, we access your GA4 property list and <strong>traffic metrics</strong> (sessions, users, new vs returning users, engaged sessions, engagement rate, average session duration, page and screen views per session, key events/conversions, revenue, date, landing pages, traffic sources, campaigns, campaign terms and ad content, default channel groups, country, device) under the <code className="px-1 py-0.5 rounded bg-gray-100 text-[13px]">https://www.googleapis.com/auth/analytics.readonly</code> scope. We use this to identify traffic from AI search engines and assistants (ChatGPT, Gemini, Claude, Perplexity, Copilot, Grok, DeepSeek and others). For page-level and conversion reports we may also read event names, page paths and page titles, hostnames, and the source and medium through which visitors first arrived on your site.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900">2. How We Use Your Data</h2>
          <ul className="mt-2 list-disc pl-5 space-y-1">
            <li>To authenticate you and display your account information</li>
            <li>To show your Google Search Console and Google Analytics 4 data within the GEO Toolbox dashboard</li>
            <li>To combine, in the app&apos;s Analytics tab, the Search Console and Google Analytics 4 figures of your pages with GEO Toolbox data (your Tracker citations and citability scores, and the latest public Agent Readiness scan of your domain); this happens on our servers and nothing is sent to a third party</li>
            <li>To run AI features that you start yourself: grouping your search queries, writing content briefs and suggesting a Tracker prompt from a search you choose to track (see below)</li>
            <li>To send you a weekly email summary of your results, including your Search Console clicks, impressions and top pages for the last 7 days</li>
            <li>To generate AI visibility reports for your domains</li>
            <li>To send you occasional emails about GEO Toolbox features and offers (see below; you can unsubscribe at any time)</li>
          </ul>
          <p className="mt-3">
            <strong>Search Console and Google Analytics data is used only to provide the features listed above (your dashboard and in-app tools, the AI features you start and your weekly summary), never for product and offer emails, advertising, lending decisions or sale to data brokers.</strong> We do not use Google user data to develop, improve, or train generalized AI or machine-learning models. We do not transfer Google user data to third parties except as necessary to provide or improve the Service, or as required by law. Our handling of Google user data conforms to the <a href="https://developers.google.com/terms/api-services-user-data-policy" className="text-accent-700 underline hover:text-accent-800">Google API Services User Data Policy</a>, including the Limited Use requirements.
          </p>
          <p className="mt-3">
            <strong>AI features that use Search Console data.</strong> Three features that you start yourself send Search Console data to our AI provider, Anthropic (Claude API), to produce the result you asked for: &ldquo;Refine with AI&rdquo; in the Clusters report sends your search queries so they can be grouped, a content brief for one of your pages includes that page&apos;s Search Console metrics (position, clicks, impressions, their trend and up to 10 related search queries), and &ldquo;+ Track&rdquo; sends the one search you chose so a Tracker prompt can be suggested from it (see &ldquo;Tracking a Search Console search&rdquo; below). The result is shown in your account, and you can share a content brief yourself, through its private link or by emailing it to an address you enter; its generated text may include that page&apos;s Search Console metrics or queries, and it is retained with your other analysis outputs. Anthropic processes this data on our behalf, and its commercial terms do not allow Anthropic to train models on it. Google Analytics 4 data is never sent to an AI provider.
          </p>
          <p className="mt-3">
            <strong>Search intent labels.</strong> When the Keywords report loads, the text of your Search Console queries with at least 10 impressions is sent to DataForSEO, which returns a search-intent label for each query. Only the query text is sent, without your account details.
          </p>
          <p className="mt-3">
            <strong>Tracking a Search Console search.</strong> In the Questions report (&ldquo;+ Track&rdquo;) and the Quick Wins report (&ldquo;+ Tracker&rdquo;) you can add a search to your AI Visibility Tracker. The text of that one search is sent to Anthropic, together with your brand&apos;s name and domain so the suggestion does not name your own brand, and Anthropic suggests a prompt written from it; no clicks, impressions, positions or pages are sent. You review the prompt and can edit it before you add it. Once added, it is one of your tracked prompts and, like any prompt you add yourself, its text is sent on every Tracker run to the AI answer engines and data providers the Tracker uses (see Section 4). We store the search you started from with that prompt, so the Questions view can show the search as tracked.
          </p>
          <p className="mt-3">
            <strong>Product and offer emails.</strong> If you created an account or ran a free scan, we may occasionally email you about GEO Toolbox features and offers, based on our legitimate interest in telling existing users about a similar service. We only use your email address and name for this, never your Search Console or Analytics data. Every one of these emails has a one-click unsubscribe link, and you can object at any time by replying to it or writing to <a href="mailto:samy@geotoolbox.ai" className="text-accent-700 underline hover:text-accent-800">samy@geotoolbox.ai</a>.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900">3. Data Storage and Retention</h2>
          <p className="mt-2">
            <strong>Apart from the items listed below, we do not store your raw Google Search Console or Google Analytics 4 data on our servers.</strong>{" "}Search Console API responses are cached in your browser&apos;s localStorage for up to 6 hours; expired copies are deleted the next time you open the app, and clearing browser storage removes them immediately.
          </p>
          <p className="mt-3">
            Server-side storage is limited to:
          </p>
          <ul className="mt-2 list-disc pl-5 space-y-1">
            <li>Your OAuth tokens (access and refresh), encrypted at rest, stored with each connected Search Console property and retained until you disconnect that property (Google Analytics uses the same Google connection, so disconnecting only Google Analytics removes its property link and report copies but not the tokens)</li>
            <li>Your connected GSC property and GA4 property identifiers, deleted when you disconnect</li>
            <li>Temporary copies of GA4 API responses and of the reports built from them (which can include your pages&apos; Search Console clicks, impressions and positions), kept in files on our application server so pages load fast: a copy is reused for 15 minutes to 6 hours. Copies older than 6 hours are deleted automatically whenever GA4 reports are used, and all copies are deleted when you disconnect Google Analytics or Search Console.</li>
            <li>Search query text from Search Console with a search-intent label, in a cache we use to label search intent. It is not linked to your account, and entries older than 30 days are deleted automatically when the Keywords report runs.</li>
            <li>The Search Console searches you added to the Tracker with &ldquo;+ Track&rdquo; or &ldquo;+ Tracker&rdquo;, stored with the Tracker prompt made from each of them so the Questions view can show them as tracked. They stay when you disconnect Search Console or delete the prompt or its brand, and are deleted with your account; you can ask us to remove them at any time.</li>
            <li>The figures in your weekly email summary (including Search Console clicks, impressions and top pages), deleted with your account</li>
            <li>Authentication logs (sign-in attempts, session cookies) — purged automatically within 7 days of inactivity</li>
            <li>Page-fetch cache (rendered HTML we fetched on your behalf to analyze) — held up to 24 hours, then superseded on the next fetch</li>
            <li>Analysis outputs you generate (scan reports, domain overviews, agent-readiness checks, content briefs, citability analyses, competitor radar scans, AI-ready export transforms, AI visibility tracking) — <strong>retained indefinitely</strong> so you and your team can compare performance over time. Your plan controls how much of that history is visible in the dashboard: lower tiers show a limited window of scan history (for example 180 days on <strong>Starter</strong>) while higher tiers show your complete history. Older data outside your plan&apos;s window is not displayed, but it is never modified or deleted while your account is active.</li>
            <li>Internal cost and audit logs for our own infrastructure monitoring, containing no personal data beyond a pseudonymous account ID</li>
            <li>Error telemetry (anonymized, no PII) for up to 90 days</li>
            <li>Billing and contract records &mdash; your acceptance of the <a href="/terms" className="text-accent-700 underline hover:text-accent-800">Terms of Service</a> (version, timestamp, IP address, plan and price disclosed at checkout), Stripe customer/subscription identifiers, and copies of billing communications we send you (trial confirmation, reminders, cancellation confirmations). Kept for the life of the account plus 5 years (limitation period for contractual claims); invoices are kept 10 years as required by French commercial law. These records are used to answer billing questions and payment disputes.</li>
          </ul>
          <p className="mt-3">
            <strong>How we protect Google data.</strong> Our website and app are served only over HTTPS, and our server connects to our database over TLS. OAuth tokens are encrypted with AES-256-GCM before they are stored, are decrypted only on our server and are never sent to your browser. Our database host (Neon) encrypts stored data with AES-256. The temporary GA4 files are stored outside the folder our web server serves.
          </p>
          <p className="mt-3">
            <strong>Right to deletion.</strong> You can delete your data at any time by deleting your account or emailing{" "}
            <a href="mailto:samy@geotoolbox.ai" className="text-accent-700 underline hover:text-accent-800">samy@geotoolbox.ai</a>. We action account-wide deletion within 14 days. Account deletion removes everything linked to your account except the billing and contract records described above; the search-intent cache (not linked to any account) and the temporary GA4 files follow the deletion rules described above. Removing a tracked brand from your dashboard immediately soft-deletes it and its watchlist.
          </p>
        </section>

        <section>
          <h2 id="subprocessors" className="scroll-mt-24 text-lg font-semibold text-gray-900">4. Data Sharing</h2>
          <p className="mt-2">
            We do not sell, rent, or share your personal data with third parties for marketing purposes. We use the following subprocessors to operate the Service:
          </p>
          <ul className="mt-2 list-disc pl-5 space-y-1">
            <li>Google OAuth: authentication</li>
            <li>Google Search Console API: search performance data</li>
            <li>Google Analytics Data API: AI traffic and page-level traffic reports</li>
            <li>Google Analytics 4: aggregated usage analytics for our website</li>
            <li>Microsoft Clarity: aggregated usage analytics for our website (heatmaps and session replay with sensitive text and inputs masked)</li>
            <li>DataForSEO: search-intent labels for Search Console queries in the Keywords report (query text only)</li>
            <li>Anthropic: AI processing (Claude API) for features you start, including the three Search Console features described in Section 2, and classification of the answers collected by the AI Visibility Tracker</li>
            <li>Stripe: payment processing (we never store card numbers ourselves)</li>
            <li>Resend: email delivery (verification, magic links, digests, and occasional product and offer emails)</li>
            <li>Vercel: application hosting</li>
            <li>Replit: application hosting (PHP backend)</li>
            <li>Neon: PostgreSQL database hosting</li>
            <li>Sentry: error monitoring (no PII transmitted)</li>
          </ul>
          <p className="mt-3">
            <strong>AI Visibility Tracker prompts.</strong> To produce the answers the Tracker measures, the text of your tracked prompts (including prompts added with &ldquo;+ Track&rdquo;) is sent on every Tracker run to AI answer engines, directly or through data providers that query them for us. The engines are OpenAI, Google (Gemini, AI Overviews and AI Mode), Microsoft (Copilot) and Perplexity, and, when the Claude, Grok or DeepSeek engines are used, Anthropic, xAI and DeepSeek; the data providers are DataForSEO, SerpApi, Apify, querying.ai, Anakin and OpenRouter. The AI answer engines receive the prompt as a question and answer it under their own terms.
          </p>
          <p className="mt-3">
            <strong>AI assistant connector (Claude and ChatGPT).</strong> You can connect Claude or ChatGPT to GEO Toolbox. Nothing from your account is sent until you sign in and click Allow. After that, when you ask about your data, the assistant requests it and we send the answer to the company that runs the assistant (Anthropic for Claude, OpenAI for ChatGPT): your brands and their websites, topics, competitors, tracked prompts, scan results, short excerpts of AI answers, cited websites and recommended actions. That company handles this data under its own terms and privacy policy. The connector does not read your Search Console or Google Analytics data; a prompt you created from a Search Console search with &ldquo;+ Track&rdquo; is one of your tracked prompts and can be included.
          </p>
          <p className="mt-3">
            We receive the request the assistant makes (for example a brand, a filter or the website address to check), not your conversation. We keep a log of these requests for 90 days: time, tool, app, result and duration, plus coded identifiers of the account and of the checked website. This log contains no IP address. The keys that keep the assistant connected are stored only as hashes. The assistant renews its connection by itself while it is in use; a connection ends 30 days after its last renewal, and its records are deleted 30 days later. You can end a connection at any time under &ldquo;Connected apps&rdquo; in your account. The connector&apos;s website checks work without an account: for a readiness check we keep the website&apos;s address and score, and a report you ask us to create is a public page that anyone with its link can open.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900">5. Your Rights</h2>
          <p className="mt-2">You can:</p>
          <ul className="mt-2 list-disc pl-5 space-y-1">
            <li>Revoke GEO Toolbox&apos;s access to your Google account at any time at <a href="https://myaccount.google.com/permissions" className="text-accent-700 underline hover:text-accent-800">https://myaccount.google.com/permissions</a></li>
            <li>Disconnect GSC or GA4 from within the app&apos;s Analytics tab (the &ldquo;disconnect&rdquo; link under the connected-account badge)</li>
            <li>Request deletion of all server-side data linked to your account (except the billing and contract records described in Section 3) by emailing <a href="mailto:samy@geotoolbox.ai" className="text-accent-700 underline hover:text-accent-800">samy@geotoolbox.ai</a>; we respond within 14 days</li>
            <li>Clear locally cached data by clearing your browser storage</li>
          </ul>
          <p className="mt-3">
            If you are in the European Economic Area, the United Kingdom, or Switzerland, you additionally have the rights of <strong>access</strong>, <strong>rectification</strong>, <strong>erasure</strong>, <strong>restriction of processing</strong>, <strong>data portability</strong>, and <strong>objection</strong> under the GDPR (Articles 15&ndash;21), and the right to <strong>withdraw consent at any time</strong> without affecting the lawfulness of prior processing. Exercise any of these by emailing{" "}
            <a href="mailto:samy@geotoolbox.ai" className="text-accent-700 underline hover:text-accent-800">samy@geotoolbox.ai</a>. You also have the right to lodge a complaint with your local supervisory authority &mdash; in France, the CNIL (<a href="https://www.cnil.fr" className="text-accent-700 underline hover:text-accent-800">cnil.fr</a>).
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900">6. Cookies &amp; Consent</h2>
          <p className="mt-2">
            We use <strong>strictly necessary cookies</strong> for session management, security (CSRF protection), and remembering your cookie choice. These are always on and require no consent.
          </p>
          <p className="mt-3">
            We also use analytics cookies as described below; where applicable law requires consent — including for visitors from the EEA, the United Kingdom, and Switzerland — these tools are enabled only after you accept the consent banner. They are set by <strong>Google Analytics 4</strong> (aggregated traffic, pages viewed, device type, approximate location) and <strong>Microsoft Clarity</strong> (aggregated interaction patterns, including heatmaps and session replays that mask sensitive text and form inputs). Neither is used for advertising or cross-site tracking.
          </p>
          <p className="mt-3">
            If you are visiting from the EEA, the United Kingdom, or Switzerland, <strong>no analytics run until you accept</strong> the consent banner. You can refuse with one click (remembered for 6 months / 180 days; acceptance is remembered for 12 months / 365 days), and change your choice at any time via the <strong>Cookie settings</strong> link in the website footer, the <strong>Cookie settings</strong> link on the app&apos;s Account page, or by clearing the <code className="px-1 py-0.5 rounded bg-gray-100 text-[13px]">sg_consent</code> cookie. We also set a short-lived <code className="px-1 py-0.5 rounded bg-gray-100 text-[13px]">sg_cc</code> cookie holding only your country code (or the value <code className="px-1 py-0.5 rounded bg-gray-100 text-[13px]">unknown</code> when it cannot be determined), used to decide whether the banner applies; it contains no identifier.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900">7. International Data Transfers</h2>
          <p className="mt-2">
            We are based in the European Union, and several of the subprocessors listed in Section 4 (including Google, Microsoft, Anthropic, Vercel, Neon, Stripe, and Sentry) process data in the United States. Where personal data of individuals in the EEA, the United Kingdom, or Switzerland is transferred to the United States, we rely on the <strong>EU&ndash;U.S. Data Privacy Framework</strong> (and its UK and Swiss extensions) where the provider holds an active certification, and on the European Commission&apos;s <strong>Standard Contractual Clauses</strong>{" "}incorporated into the provider&apos;s data processing agreement otherwise. Separately, the AI answer engines and data providers the AI Visibility Tracker uses (Section 4) receive the text of your tracked prompts, and the engines answer them under their own terms; some of them are located outside the EU, including in the United States, and DeepSeek states that it stores data on servers in the People&apos;s Republic of China. Analytics data (Google Analytics, Microsoft Clarity) is only processed at all for EEA/UK/Swiss visitors after explicit consent (see Section 6).
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900">8. Contact</h2>
          <p className="mt-2">
            For privacy questions or data deletion requests, email{" "}
            <a href="mailto:samy@geotoolbox.ai" className="text-accent-700 underline hover:text-accent-800">samy@geotoolbox.ai</a>.
          </p>
        </section>
      </div>
    </div>
  )
}
