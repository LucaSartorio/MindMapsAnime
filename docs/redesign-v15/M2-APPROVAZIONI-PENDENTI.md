# M2 — testi e diff approvati dall'owner (applicati il 14 dicembre 2026)

Proposte del 2026-12-13, approvate dall'owner il 2026-12-14 e applicate sul branch `claude/elegant-hypatia-4rlcaw`:
§1 in `f42b0c7`, con la precisazione richiesta (con «Automatico» non viene salvata **la preferenza del tema**, non
"nulla"); §2 e `test:audits` in `41dff9b` (diff identico, postura verificata prima della scrittura). Le tabelle sotto
restano la proposta originale; il testo applicato della nuova voce della cookie policy è in fondo a §1.

## 1. Privacy e cookie policy: testi attuali → proposti (6 lingue)

Comportamento reale verificato nel codice (`src/lib/theme.ts`, script inline di `index.html`):

- chiave `localStorage` `animeInteractiveMaps.theme`, scritta **solo** quando l'utente sceglie Chiaro o Scuro (`light`/`dark`);
- «Automatico» **rimuove** la chiave: il tema segue `prefers-color-scheme` del dispositivo, letto localmente; la preferenza del tema non viene salvata;
- letta solo dallo script inline in `<head>` (prima del paint) e dal selettore; mai trasmessa (nessuna richiesta di rete, nessun cookie HTTP);
- preferenza esplicitamente richiesta dall'utente → stessa categoria «necessari» di lingua e consenso (nessun consenso aggiuntivo).

Le etichette di «Automatico» coincidono con le chiavi `theme.system` mostrate dal selettore: Automatico · Automatic · Automático · Automatique · Automatisch · 自動.

Legenda: **grassetto** = testo aggiunto; `+` = nuova voce dell'elenco. Nessun testo viene rimosso, salvo la particella giapponese indicata tra parentesi. Righe = `src/i18n/resources/<lingua>.ts` all'HEAD del branch.

### it

| Riga / chiave | Attuale | Proposto |
|---|---|---|
| 688 `cookieConsent.necessaryBody` | Indispensabili per il corretto funzionamento del sito (es. memorizzazione della lingua e delle preferenze sui cookie). Non richiedono consenso. | Indispensabili per il corretto funzionamento del sito (es. memorizzazione della lingua, **del tema grafico** e delle preferenze sui cookie). Non richiedono consenso. |
| 715 privacy › preferenze locali | Preferenze salvate localmente: lingua selezionata e scelte sui cookie, memorizzate nel browser tramite localStorage; non vengono trasmesse al Titolare né a terzi. | Preferenze salvate localmente: lingua selezionata, **tema grafico (chiaro o scuro, se scelto)** e scelte sui cookie, memorizzate nel browser tramite localStorage; non vengono trasmesse al Titolare né a terzi. |
| 724 privacy › base giuridica | Memorizzazione delle preferenze (lingua, consenso cookie): necessaria a erogare il servizio richiesto dall’utente. | Memorizzazione delle preferenze (lingua, **tema grafico**, consenso cookie): necessaria a erogare il servizio richiesto dall’utente. |
| 814 cookie policy › elenco (nuova voce dopo questa) | memorizzare la lingua selezionata dall’utente; | memorizzare la lingua selezionata dall’utente;<br>**+ memorizzare il tema grafico scelto dall’utente (chiaro o scuro; con «Automatico» non viene salvato nulla);** |

### en

| Riga / chiave | Attuale | Proposto |
|---|---|---|
| 683 `cookieConsent.necessaryBody` | Essential for the proper functioning of the site (e.g. storing your language and cookie preferences). They do not require consent. | Essential for the proper functioning of the site (e.g. storing your language, **colour theme** and cookie preferences). They do not require consent. |
| 710 privacy › local preferences | Preferences stored locally: the selected language and cookie choices, stored in the browser via localStorage; they are not transmitted to the Controller or to third parties. | Preferences stored locally: the selected language, **the colour theme (light or dark, if chosen)** and cookie choices, stored in the browser via localStorage; they are not transmitted to the Controller or to third parties. |
| 719 privacy › legal basis | Storing preferences (language, cookie consent): necessary to deliver the service requested by the user. | Storing preferences (language, **colour theme**, cookie consent): necessary to deliver the service requested by the user. |
| 809 cookie policy › list (new item after it) | store the language selected by the user; | store the language selected by the user;<br>**+ store the colour theme chosen by the user (light or dark; nothing is stored with "Automatic");** |

### es

| Riga / chiave | Attuale | Proposto |
|---|---|---|
| 682 `cookieConsent.necessaryBody` | Imprescindibles para el correcto funcionamiento del sitio (por ejemplo, para recordar el idioma y las preferencias de cookies). No requieren consentimiento. | Imprescindibles para el correcto funcionamiento del sitio (por ejemplo, para recordar el idioma, **el tema visual** y las preferencias de cookies). No requieren consentimiento. |
| 709 privacidad › preferencias locales | Preferencias guardadas localmente: el idioma seleccionado y las decisiones sobre cookies, almacenadas en el navegador mediante localStorage; no se transmiten al responsable ni a terceros. | Preferencias guardadas localmente: el idioma seleccionado, **el tema visual (claro u oscuro, si se elige)** y las decisiones sobre cookies, almacenadas en el navegador mediante localStorage; no se transmiten al responsable ni a terceros. |
| 718 privacidad › base jurídica | Almacenamiento de preferencias (idioma, consentimiento de cookies): necesario para prestar el servicio solicitado por el usuario. | Almacenamiento de preferencias (idioma, **tema visual**, consentimiento de cookies): necesario para prestar el servicio solicitado por el usuario. |
| 808 política de cookies › lista (nueva entrada) | recordar el idioma seleccionado por el usuario; | recordar el idioma seleccionado por el usuario;<br>**+ recordar el tema visual elegido por el usuario (claro u oscuro; con «Automático» no se guarda nada);** |

### fr

| Riga / chiave | Attuale | Proposto |
|---|---|---|
| 682 `cookieConsent.necessaryBody` | Indispensables au bon fonctionnement du site (par ex. mémorisation de la langue et des préférences de cookies). Ils ne requièrent pas de consentement. | Indispensables au bon fonctionnement du site (par ex. mémorisation de la langue, **du thème d’affichage** et des préférences de cookies). Ils ne requièrent pas de consentement. |
| 709 confidentialité › préférences locales | Préférences enregistrées localement : la langue sélectionnée et les choix relatifs aux cookies, conservés dans le navigateur via localStorage ; ils ne sont transmis ni au responsable ni à des tiers. | Préférences enregistrées localement : la langue sélectionnée, **le thème d’affichage (clair ou sombre, s’il est choisi)** et les choix relatifs aux cookies, conservés dans le navigateur via localStorage ; ils ne sont transmis ni au responsable ni à des tiers. |
| 718 confidentialité › base juridique | Mémorisation des préférences (langue, consentement aux cookies) : nécessaire à la fourniture du service demandé par l’utilisateur. | Mémorisation des préférences (langue, **thème d’affichage**, consentement aux cookies) : nécessaire à la fourniture du service demandé par l’utilisateur. |
| 808 politique cookies › liste (nouvelle entrée) | mémoriser la langue sélectionnée par l’utilisateur ; | mémoriser la langue sélectionnée par l’utilisateur ;<br>**+ mémoriser le thème d’affichage choisi par l’utilisateur (clair ou sombre ; rien n’est enregistré avec « Automatique ») ;** |

### de

| Riga / chiave | Attuale | Proposto |
|---|---|---|
| 682 `cookieConsent.necessaryBody` | Unverzichtbar für den ordnungsgemäßen Betrieb der Website (z. B. Speichern von Sprache und Cookie-Einstellungen). Sie erfordern keine Einwilligung. | Unverzichtbar für den ordnungsgemäßen Betrieb der Website (z. B. Speichern von Sprache, **Farbschema** und Cookie-Einstellungen). Sie erfordern keine Einwilligung. |
| 709 Datenschutz › lokale Einstellungen | Lokal gespeicherte Einstellungen: die gewählte Sprache und die Cookie-Entscheidungen, im Browser über localStorage gespeichert; sie werden weder an den Verantwortlichen noch an Dritte übermittelt. | Lokal gespeicherte Einstellungen: die gewählte Sprache, **das Farbschema (hell oder dunkel, falls gewählt)** und die Cookie-Entscheidungen, im Browser über localStorage gespeichert; sie werden weder an den Verantwortlichen noch an Dritte übermittelt. |
| 718 Datenschutz › Rechtsgrundlage | Speicherung von Einstellungen (Sprache, Cookie-Einwilligung): erforderlich, um den von der Nutzerin oder dem Nutzer angeforderten Dienst zu erbringen. | Speicherung von Einstellungen (Sprache, **Farbschema**, Cookie-Einwilligung): erforderlich, um den von der Nutzerin oder dem Nutzer angeforderten Dienst zu erbringen. |
| 808 Cookie-Richtlinie › Liste (neuer Eintrag) | die von der Nutzerin oder dem Nutzer gewählte Sprache zu speichern; | die von der Nutzerin oder dem Nutzer gewählte Sprache zu speichern;<br>**+ das von der Nutzerin oder dem Nutzer gewählte Farbschema zu speichern (hell oder dunkel; bei „Automatisch“ wird nichts gespeichert);** |

### ja

| Riga / chiave | Attuale | Proposto |
|---|---|---|
| 678 `cookieConsent.necessaryBody` | サイトを正しく動作させるために不可欠です（例: 言語やクッキー設定の保存）。同意は不要です。 | サイトを正しく動作させるために不可欠です（例: 言語、**表示テーマ**、クッキー設定の保存）。同意は不要です。 (rimosso «や», sostituito dalla virgola giapponese 、) |
| 707 プライバシー › ローカル設定 | ローカルに保存される設定: 選択された言語およびクッキーに関する選択。localStorage によりブラウザーに保存され、管理者や第三者に送信されることはありません。 | ローカルに保存される設定: 選択された言語、**表示テーマ（選択した場合のライトまたはダーク）**およびクッキーに関する選択。localStorage によりブラウザーに保存され、管理者や第三者に送信されることはありません。 |
| 716 プライバシー › 法的根拠 | 設定（言語、クッキー同意）の保存: 利用者が求めるサービスの提供に必要です。 | 設定（言語、**表示テーマ**、クッキー同意）の保存: 利用者が求めるサービスの提供に必要です。 |
| 806 クッキーポリシー › 一覧（新しい項目） | 利用者が選択した言語を保存すること; | 利用者が選択した言語を保存すること;<br>**+ 利用者が選択した表示テーマを保存すること（ライトまたはダーク。「自動」の場合は何も保存されません）;** |

### Testo applicato della nuova voce (precisazione dell'owner, 14 dicembre 2026)

Le altre tre righe per lingua sono applicate come proposto. La nuova voce dice che con «Automatico» non viene salvata la
**preferenza del tema** (non «nulla»):

| Lingua | Voce applicata |
|---|---|
| it | memorizzare il tema grafico scelto dall’utente (chiaro o scuro; con «Automatico» la preferenza del tema non viene salvata); |
| en | store the colour theme chosen by the user (light or dark; with "Automatic" the theme preference is not stored); |
| es | recordar el tema visual elegido por el usuario (claro u oscuro; con «Automático» no se guarda la preferencia de tema); |
| fr | mémoriser le thème d’affichage choisi par l’utilisateur (clair ou sombre ; avec « Automatique », la préférence de thème n’est pas enregistrée) ; |
| de | das von der Nutzerin oder dem Nutzer gewählte Farbschema zu speichern (hell oder dunkel; bei „Automatisch“ wird die Farbschema-Einstellung nicht gespeichert); |
| ja | 利用者が選択した表示テーマを保存すること（ライトまたはダーク。「自動」の場合、テーマの設定は保存されません）; |

Verifica (build di `dbc0f89`): la preferenza non compare in nessuna richiesta (URL, header, corpo) con il consenso
analytics attivo, nessun cookie; Vercel Analytics/Speed Insights e il modulo di segnalazione non la leggono.

## 2. Diff protetti (CLAUDE.md, `.claude/settings.json`, `frontend.md`, `seo.md`, posture)

Generati in un worktree temporaneo all'HEAD del branch (mai nel checkout); `node scripts/validate-claude-config.mjs` nel worktree: **OK**. Unica chiave di posture toccata: `settings.deny` (+1 voce, prodotta da `node .claude/hooks/posture.mjs --write`, cioè `npm run claude:posture:update`). Nessun altro permesso, hook o guardia cambia.

Scopo: proteggere `src/lib/worldAccents.generated.ts` come gli altri file generati; documentare `#app-scroll` e lo spazio riservato alle barre fisse; dichiarare che `seo:check` misura solo `<main>`.

```diff
diff --git a/.claude/rules/frontend.md b/.claude/rules/frontend.md
index b6847ef..7cb543a 100644
--- a/.claude/rules/frontend.md
+++ b/.claude/rules/frontend.md
@@ -25,7 +25,9 @@ How it works (decisions, measurements): `docs/ARCHITECTURE.md` › Frontend. Vis
 - **Theme**: light/dark/system. The inline script in `index.html` (its hash is in the `vercel.json` CSP; change both
   together) sets `data-theme` before paint; React never reads the preference during render, the selector mounts
   after hydration. World accents come from `AnimeWorld.theme` through the build-time generated tokens (text,
-  controls, links); raw accents are decorative only; no dataset edit for colour.
+  controls, links) in `src/lib/worldAccents.generated.ts` (never hand-edited: `npx tsx --tsconfig
+  scripts/tsconfig.json scripts/world-accents.ts --write`, checked by `validate:data`); raw accents are decorative
+  only; no dataset edit for colour.
 - **Store contract**: one `activeModal` at a time; a new `ActiveModal` kind must be added to `ModalDeepLink.KINDS` +
   `entityExists` + `openModal`, or it silently closes. Filters (`FiltersDrawer`, which data) and layers
   (`LayersDrawer`, what is visible) stay separate and mutually exclusive in `useUiStore`. Result counts only through
@@ -43,7 +45,10 @@ How it works (decisions, measurements): `docs/ARCHITECTURE.md` › Frontend. Vis
   Overview and resets the previous world's context; deep links are never redirected.
 - **Mobile navigation**: the site bottom bar (V15) is shown only on routes without `ToolRail` and is never stacked
   with it; fixed bars, header and cookie banner pad with `env(safe-area-inset-*)` (needs `viewport-fit=cover`); one
-  scroll container (the `AppShell`), no document scroll behind it; long titles wrap in all six locales, never clipped.
+  scroll container (`#app-scroll` in `AppShell`, holding `<main>` and the footer; on `/map` `<main>` scrolls and the
+  wrapper is `display: contents`), no document scroll behind it; content that a fixed bar can cover keeps room for
+  it (footer `max-md:pb-*`), so a focused control is never hidden (WCAG 2.4.11, `audit:a11y` footer scenarios);
+  long titles wrap in all six locales, never clipped.
 - **Map shell**: tools live in `ToolRail` (desktop rail below the zoom `<Controls>`, mobile bottom nav ≥ 44 px, `aria-pressed`);
   no "reset view" tool (fit-view exists). On mobile closed pills are hidden (`max-md:hidden`), one floating panel
   at a time (`onMobileToolClick`), footer and site bottom bar hidden on `/map` (links in the ☰ menu); the sticky header
diff --git a/.claude/rules/seo.md b/.claude/rules/seo.md
index 2371ab5..488e341 100644
--- a/.claude/rules/seo.md
+++ b/.claude/rules/seo.md
@@ -44,6 +44,9 @@ own metadata; the SEO layer (`src/seo/`) is data-driven: never hand-write SEO fo
   ratings, dates, authors or ownership. Sitemaps carry no `lastmod` without a per-URL source.
 - **SSR-safety**: identical server/first-client render; route chunks via `lazyWithPreload` in `src/routes/lazyPages.tsx`;
   one `<h1>` per page. Technical routes (`/og/*`, `/share/*`, `/social/*`, `/render/*`) are never indexable.
+- **Page content lives in `<main>`**: `seo:check` measures text and contextual links only inside `<main>` (minus
+  nav/footer), so shell links (header, grouped footer, mobile bottom bar) never count toward thin-content or
+  internal-link thresholds; never move page content out of `<main>` or shell links into it to pass a check.
 - **Baseline** (`scripts/seo-baseline.json`, compared by `seo:check`): mass drops in indexable pages, noindex or
   canonical surges, and template text/link losses per lang|world|type are blocking; sudden growth is a warning that
   needs a quality check. Intended change → `npm run seo:baseline` after the build, commit it, explain it in the PR
diff --git a/.claude/security-posture.json b/.claude/security-posture.json
index bcf5bd7..8c9c125 100644
--- a/.claude/security-posture.json
+++ b/.claude/security-posture.json
@@ -42,6 +42,7 @@
       "Edit(/src/data/*/i18n/*.meta.json)",
       "Edit(/src/data/*/slugs.ts)",
       "Edit(/src/data/translationIndex.ts)",
+      "Edit(/src/lib/worldAccents.generated.ts)",
       "Edit(/tools/social-engine/analytics/metrics.json)",
       "Edit(/tools/social-engine/catalog/**)",
       "Edit(/tools/social-engine/history/**)",
diff --git a/.claude/settings.json b/.claude/settings.json
index 3797038..ab6607a 100644
--- a/.claude/settings.json
+++ b/.claude/settings.json
@@ -46,6 +46,7 @@
       "Edit(/src/data/*/slugs.ts)",
       "Edit(/src/data/translationIndex.ts)",
       "Edit(/src/data/*/i18n/*.meta.json)",
+      "Edit(/src/lib/worldAccents.generated.ts)",
       "Edit(/tools/social-engine/history/**)",
       "Edit(/tools/social-engine/catalog/**)",
       "Edit(/tools/social-engine/publication/applied/**)",
diff --git a/CLAUDE.md b/CLAUDE.md
index 3443404..8ce02b8 100644
--- a/CLAUDE.md
+++ b/CLAUDE.md
@@ -96,8 +96,9 @@ check. `scripts/*.ts` run with `tsx --tsconfig scripts/tsconfig.json` (they impo
 - **SSR-safety**: the first render is identical on server and client (no `window`/`localStorage` during render,
   browser-only UI behind `useHydrated`); a new `ActiveModal` kind is registered in `ModalDeepLink`.
 - **Generated files are never hand-edited**: `src/data/<world>/slugs.ts`, `src/data/translationIndex.ts`, overlay
-  `*.meta.json`, pin coordinates written by `scripts/mapgen/*.py` (edit the generator), social `catalog/`,
-  `history/`, `publication/applied/` (`.claude/settings.json` denies those edits).
+  `*.meta.json`, pin coordinates written by `scripts/mapgen/*.py` (edit the generator), world accents
+  `src/lib/worldAccents.generated.ts` (`scripts/world-accents.ts --write`), social `catalog/`, `history/`,
+  `publication/applied/` (`.claude/settings.json` denies those edits).
 - **Social engine is internal**: `src/` never imports `tools/social-engine` or Remotion; the repository never
   publishes; production state changes only through its pipeline (`social-safety.md`).
 - **Copyright**: no downloaded or traced official artwork, no copied prose; every `AssetReference` has `license`,
```

### Facoltativo (protetto: `package.json`)

I due file di test di regressione degli audit oggi si eseguono a mano. Per renderli un comando (non aggiunto alla CI, che resterebbe invariata):

```diff
+    "test:audits": "node --test scripts/a11y-own-checks.test.mjs scripts/a11y-contrast-scan.test.mjs",
```
