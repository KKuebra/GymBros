# Preview notes: App-Store-Release (DE and TH)

> Gate 2. Written by the ux-designer next to the clickable preview:
> `docs/features/app-store-release/preview/index.html` + `preview/notes.md`.
> Basis: [discovery.md](../discovery.md) (Decisions 2026-12-28, "Positioning"),
> [gym-search-options.md](../gym-search-options.md), `docs/styleguide.md` v1.11, `apps/mobile/src/shared/ui/`, `de.json`.
> Accessibility is not a requirement in this project (override 2026-12-14): labels and 44 px targets are kept as good
> practice, no audit was done. Open the file by double-click; it has no external requests.

## How to use the preview
- Left panel (preview tool): **DE / EN toggle** (switches all app copy), screen and state pickers, "simulate network error",
  "reset", and 7 flow entry lists (one per scope block). Every state has a URL: `#screen=report&state=error&lang=en`.
- The phone is clickable: ✓ "Lass uns trainieren" on the deck card, ⋯ menus, chat messages (tap = report menu; real app: long press), tabs, forms.
- State is kept while you click (reported/blocked people disappear everywhere, accepted requests move to chats). "Reset" restores it.
- Sample content (names, gyms, photos as gradient placeholders) is invented. Legal texts are placeholders ("Beispieltext").

## Screens and flow
Numbers follow the 7 blocks of the brief.

**1. Wording and positioning** (`deck`, `detail`, `requests`, `match`, `chats`, `chat`)
1. Deck card → round buttons "Überspringen" / "Lass uns trainieren" (labels now visible under the icons, P6 light) → toast "Trainingsanfrage an Jonas geschickt." or, if the person asked first, → `match` ("LET'S TRAIN!", shared sport line) → "Nachricht schreiben" → `chat`.
2. Tab **Anfragen** (dumbbell icon, no heart, badge = open requests) → segment "Erhalten": [Zusagen] → `match`; [Nicht jetzt] hides the row. Segment "Gesendet": [Anfrage zurückziehen] → confirm dialog (two texts: open vs. already training partners) → toast.
3. Chat list says "Neuer Trainingspartner"; chat menu says "Partnerschaft beenden". Name is "GymBro" in the logo, sign-up hint, titles.

**2. Report** (`report`; entry points: `deck` ⋯, `detail` ⋯, `chat` ⋯ and message tap, `community` ⋯)
1. ⋯ → sheet "Person melden" / "Beitrag melden" / "Chat melden" / "Nachricht melden" → `report`: reason (5, radio) + optional comment (300) → [Meldung senden] → `sending` → `success` ("Danke … innerhalb von 24 Stunden", what is hidden) → [Fertig] → back to the origin list; the item/person is gone.
2. Error: banner, input kept, same button retries. Success also offers "{Name} auch blockieren" (→ block dialog).
3. Hidden effect for the reporter: person → gone from deck, requests, chats, community; post → gone from feed; message → replaced by a dashed line "Gemeldete Nachricht ausgeblendet." (keeps the conversation readable); chat → chat closes, person hidden.

**3. Block** (`deck`/`detail`/`chat`/`community` sheet → dialog; `blocked` optional)
1. Sheet "{Name} blockieren" → dialog names the consequence (not in deck, requests, chats, community; chat deleted; person not notified) → [Blockieren] → toast "Jonas blockiert." and the person is gone everywhere.
2. **Optional (Should):** Profil → Einstellungen → "Blockierte Personen" with [Entblocken]. Marked with a dashed preview note on the screen itself.

**4. Account deletion** (`profile` → `settings` → `delete`)
1. Profil tab → row "Einstellungen" (new) → red row "Konto löschen" (separated at the bottom) → `delete`: lead, list of what is deleted, note on kept reports, password field → [Konto endgültig löschen] → `deleting` → `success` ("Dein Konto ist gelöscht") → [Zur Startseite] → sign-up.
2. Errors: wrong password (field error, "falsch" triggers it), network error (says we do not know if it was deleted, retry is safe).
3. **Pattern chosen: password confirmation.** Simplest common pattern; matches scope item 4 / D21 and the existing account preview. Type-to-confirm adds no security (anyone holding an unlocked phone can type a word), the password does. No second dialog (the destructive button already names the result).

**5. Terms**
1. `signup`: checkbox "Ich akzeptiere die Nutzungsbedingungen und habe die Datenschutzerklärung gelesen." with two links (open the web page, back returns to the form; the checkbox state is kept) → error state if not ticked.
2. `reaccept` (existing users, once on next start): what is new, rule line, links, [Akzeptieren und weiter] → toast + deck; [Nicht akzeptieren] → `declined` (cannot continue; options: accept after all, sign out, delete account).
3. `settings`: Nutzungsbedingungen, Datenschutzerklärung, Hilfe und Kontakt (all open the website in the browser; `web` shows the stub), plus the OSM source line.

**6. Gym search** (`gym`, `gym-create`, `gym-pending`)
1. `gym` ("Wo trainierst du?"): search field + Wellpass checkbox (note "Nur in Deutschland", no country picker). Typing filters the result list live (name, city, country). Pick → "Studio gespeichert" → Weiter.
2. No results (try "P.Chai") → "Kein Studio gefunden … Lege es selbst an." → [Studio anlegen] → `gym-create` (name prefilled from the search text, city, country as two radios, no default) → `loading` → `gym-pending`: "nur für dich sichtbar, bis es freigegeben ist" + badge "Wartet auf Freigabe" → deck `empty-pending`.
3. States: start hint, loading skeleton, error, wellpass (search disabled), limit reached (banner; the number 3 is a placeholder for the architect's value), field errors.
4. "© OpenStreetMap-Mitwirkende" link sits under the list on every state of the screen (and in Settings); opens the web stub.
5. Profile shows the pending badge next to the gym line.

**7. Empty deck** (`deck`: `empty-few`, `empty-pending`, `empty-done`, `share`)
- Title names the gym, copy says plainly that the person is among the first, primary [Freunde einladen] opens the **system share sheet** (mocked, text "Ich suche Trainingspartner bei {Studio}. Komm zu GymBro: {Link}"), secondary [Neu laden], tertiary link [Studio ändern].
- `empty-pending` explains why the deck is empty (only the creator sees the gym) and also offers the invite.

## Components (Atomic Design)
Existing: `apps/mobile/src/shared/ui/` has atoms Button, RoundButton, Heading, BodyText, OptionChip, PhotoScrim, LevelBars, Logo, PhotoPreview; molecules TextField, CheckboxField, ChoiceGroup, SelectField, FormError; organisms StateView, ErrorView; template Screen. The preview names are marked in the HTML with `data-component`.

| Level | Component | New / reused | Location / remark |
|---|---|---|---|
| atom | Button (primary, secondary, destructive, disabled, busy) | reused | `shared/ui/atoms/Button`; check that `destructive` and a busy state exist |
| atom | RoundButton (✕ ✓) | reused, **extended** | add a visible caption below the icon (P6) |
| atom | IconButton (⋯, back, close, round glass on photo) | new | small variant of RoundButton (44 px, glass or plain) |
| atom | Tag / StatusPill ("Wartet auf Freigabe", "Wartet auf Antwort", "Zugesagt") | new | text + icon, outline or filled; warning variant uses `status.warning` |
| atom | Radio option (visual, inside ChoiceGroup) | reused | `ChoiceGroup` (single choice) |
| atom | TabBar icon "Anfragen" (preview draws a dumbbell) | new | Ionicons `barbell-outline` / `barbell`. **Not `fitness`**: that glyph is a heart with a pulse line (the Positioning paper suggests it, but it would bring the heart back) |
| molecule | CheckboxField with link text | reused, **extended** | label accepts inline links (sign-up, re-accept) |
| molecule | TextField (multiline, counter, optional marker) | reused, **extended** | comment field of the report (300 chars) |
| molecule | SearchField | new | label + input + clear; gym search |
| molecule | GymRow (name, city and country, chevron) | new | list row for search results |
| molecule | RequestRow (avatar, name, sport/level, two buttons) | new | replaces the "liked" tile for the list view; the tile may stay if the grid is kept |
| molecule | ChatRow | reused | existing matches list row; new wording only |
| molecule | ListRow (settings row, danger variant, external-link marker) | new | `shared/ui/molecules/ListRow` |
| molecule | SegmentedControl | reused/renamed | existing Received/Sent segment; new labels |
| molecule | FormError | reused | summary banner on forms |
| organism | ActionSheet (title, items, cancel) | new | person/post/message menus; native `ActionSheet` on iOS is acceptable |
| organism | ConfirmDialog (title, text, destructive + cancel) | new/promote | block, withdraw, end partner; today's confirms are feature-local |
| organism | ReportForm (reason group, comment, submit with disabled reason) | new | feature `reports` |
| organism | ReportConfirmation | new | success view with "also block" |
| organism | StateView | reused | all empty / error states (icon, title, text, actions) |
| organism | InviteEmptyState | new (variant of StateView) | deck empty states with invite action |
| organism | DeckCard | reused, **extended** | ⋯ button top right |
| organism | PostCard | reused, **extended** | ⋯ button in the header |
| organism | TabBar | reused | new label and icon |
| organism | Toast | new | short confirmation (sent, blocked, withdrawn); today the app has none |
| template | Screen | reused | all screens |
| screen | Report, Settings, BlockedPeople (optional), DeleteAccount, ReacceptTerms, GymSearch, GymCreate, GymPending | new | features `reports`, `blocks`, `account`, `gym-membership` |

## States
- Deck: default, loading, error, empty (few members / pending gym / all seen), menu open, block dialog, share sheet.
- Requests: received, sent, empty (both), loading, error, withdraw dialog (2 variants).
- Chats and chat: list, empty, loading, error, new chat (empty), menus, block dialog, end-partner dialog, send error, reported message placeholder.
- Report: default with disabled submit (reason shown as text), selected, sending (busy button, fields disabled), error (input kept), success.
- Delete: default, wrong password, deleting, network error, success.
- Gym: start, loading, results, no results, error, Wellpass, saved; create: default, field errors, loading, limit, network error; pending.
- Re-accept: default, saving, error, declined. Sign-up: default, terms error, loading, network error.
- Not drawn (existing behaviour, unchanged): offline banner, pressed states beyond the base kit.

## Accessibility (project override: not a requirement)
- Kept as good practice: text labels on every icon-only control, 44-52 px targets, visible focus, state shown by text/icon (selected = fill + check).
- No contrast or screen-reader audit was done for this preview.

## Styleguide changes
Entered in `docs/styleguide.md` (v1.12, section 12.5 and 12.2): tab "Anfragen" with a non-heart icon (replaces "Geliked"), visible captions under the ✕ ✓ buttons, Tag/StatusPill, Toast, ActionSheet, ConfirmDialog, name "GymBro". No new colours or tokens.

## Decisions (mine, with reason)
- **Settings screen** instead of more buttons on the profile: the profile stays about training; legal, blocked list, sign out and delete live in one place. Delete sits alone at the bottom, away from the sign-out button.
- **One reason list** (5 entries) for person, post, message and chat: simpler for users and for Kübra's single review queue; the type is stored separately.
- **Confirmation tells the consequence** ("wird dir nicht mehr angezeigt") and offers "auch blockieren" in the same place (report and block are often the same wish).
- **Reported message stays as a dashed placeholder** (a silent disappearance would break the thread); everything else disappears.
- **Country: no default** in "Studio anlegen" (a wrong silent default would put a Thai gym into Germany); one extra tap.
- **Block dialog says "wird nicht benachrichtigt"** so the user does not fear retaliation.
- **Reduced scope of copy changes:** Must items P1-P3 applied. I also applied P10 (chat list / "Partnerschaft beenden") and P12 (chat empty), and P11 (shared sport line on the match dialog) because they sit on screens that had to change anyway. Not applied: P8 ("NOPE" stamp), P9 (tab "Swipen"), P6 larger redesign.

## Wording table (DE / EN) - new and changed strings only
Unchanged strings (58, e.g. "Abbrechen", "Chats", tutorial texts) are in the preview but not listed. "Replaces" shows the current `de.json` text. Keys are preview keys, not final i18n keys. English is a draft for Kübra's review. In the English column "Let's train" is the user-facing phrase for the request, "Accept" the answer.

| Key | DE | EN | Status | Replaces (current DE) |
|---|---|---|---|---|
| `common.app` | GymBro | GymBro | changed | GymBros |
| `common.close` | Schließen | Close | new |  |
| `common.optional` | (optional) | (optional) | new |  |
| `tabs.requests` | Anfragen | Requests | changed | Geliked |
| `deck.train` | Lass uns trainieren | Let's train | changed | LET'S TRAIN (Stempel) / „liken“ |
| `deck.skip` | Überspringen | Skip | changed | „{name} überspringen“ (nur Screenreader) |
| `deck.more` | Mehr zu {name} | More about {name} | new |  |
| `deck.sent` | Trainingsanfrage an {name} geschickt. | Training request sent to {name}. | changed | (kein Text, Like ohne Rückmeldung) |
| `deck.error` | Der Stapel konnte nicht geladen werden. Prüfe deine Verbindung. | The deck could not be loaded. Check your connection. | new |  |
| `deck.fewTitle` | Noch wenig los bei {gym} | It is quiet at {gym} | new |  |
| `deck.fewText` | Du bist eine der ersten Personen hier. Sobald mehr Mitglieder dabei sind, siehst du sie hier. Mit Freunden aus dem Studio geht es schneller. | You are one of the first people here. Once more members join, you will see them here. It goes faster with friends from your gym. | new |  |
| `deck.pendingTitle` | Dein Studio wartet auf Freigabe | Your gym is waiting for approval | new |  |
| `deck.pendingText` | Bis wir {gym} freigegeben haben, siehst nur du es. Danach finden dich andere Mitglieder. Lade schon mal Freunde ein. | Until we approve {gym}, only you can see it. After that, other members can find you. Invite friends in the meantime. | new |  |
| `deck.invite` | Freunde einladen | Invite friends | new |  |
| `deck.shareTitle` | Teilen | Share | new |  |
| `deck.shareMsg` | Ich suche Trainingspartner bei {gym}. Komm zu GymBro: {link} | I am looking for training partners at {gym}. Join me on GymBro: {link} | new |  |
| `deck.shareNote` | Vorschau des iOS-Teilen-Dialogs (Systemfenster) | Preview of the iOS share sheet (system window) | new |  |
| `menu.reportUser` | Person melden | Report person | new |  |
| `menu.reportPost` | Beitrag melden | Report post | new |  |
| `menu.reportMsg` | Nachricht melden | Report message | new |  |
| `menu.reportChat` | Chat melden | Report chat | new |  |
| `menu.block` | {name} blockieren | Block {name} | new |  |
| `menu.viewProfile` | Profil ansehen | View profile | new |  |
| `menu.endPartner` | Partnerschaft beenden | Remove partner | changed | Match beenden |
| `report.what` | Was ist das Problem? | What is the problem? | new |  |
| `report.conf` | Deine Meldung ist vertraulich. {name} erfährt nicht, dass du sie gemeldet hast. | Your report is confidential. {name} will not know you reported them. | new |  |
| `report.reason` | Grund | Reason | new |  |
| `report.r.harass` | Belästigung, Beleidigung oder Drohung | Harassment, insults or threats | new |  |
| `report.r.sexual` | Sexuelle oder anzügliche Inhalte | Sexual or suggestive content | new |  |
| `report.r.spam` | Spam, Werbung oder Fake-Profil | Spam, ads or fake profile | new |  |
| `report.r.minor` | Scheint unter 18 zu sein | Seems to be under 18 | new |  |
| `report.r.other` | Etwas anderes | Something else | new |  |
| `report.comment` | Kommentar | Comment | new |  |
| `report.commentHint` | Was ist passiert? Höchstens 300 Zeichen. | What happened? Up to 300 characters. | new |  |
| `report.counter` | {n} von 300 Zeichen | {n} of 300 characters | new |  |
| `report.submit` | Meldung senden | Send report | new |  |
| `report.pick` | Wähle zuerst einen Grund. | Pick a reason first. | new |  |
| `report.sending` | Wird gesendet … | Sending … | new |  |
| `report.error` | Die Meldung wurde nicht gesendet. Deine Eingaben sind noch da. Bitte versuche es noch einmal. | The report was not sent. Your input is still here. Please try again. | new |  |
| `report.okTitle` | Danke für deine Meldung | Thanks for your report | new |  |
| `report.okText` | Wir schauen sie uns innerhalb von 24 Stunden an. | We will review it within 24 hours. | new |  |
| `report.hide.user` | {name} wird dir nicht mehr angezeigt. | {name} will no longer be shown to you. | new |  |
| `report.hide.post` | Der Beitrag ist für dich ausgeblendet. | The post is hidden for you. | new |  |
| `report.hide.message` | Die Nachricht ist für dich ausgeblendet. | The message is hidden for you. | new |  |
| `report.hide.chat` | Der Chat mit {name} ist für dich ausgeblendet. | The chat with {name} is hidden for you. | new |  |
| `report.alsoBlock` | {name} auch blockieren | Also block {name} | new |  |
| `report.msgHidden` | Gemeldete Nachricht ausgeblendet. | Reported message hidden. | new |  |
| `block.title` | {name} blockieren? | Block {name}? | new |  |
| `block.text` | Ihr seht euch nicht mehr: nicht im Swipe-Stapel, nicht in Anfragen, Chats oder der Community. Euer Chat wird gelöscht. {name} wird nicht benachrichtigt. | You will no longer see each other: not in the deck, requests, chats or the community. Your chat will be deleted. {name} will not be notified. | new |  |
| `block.yes` | Blockieren | Block | new |  |
| `block.done` | {name} blockiert. | {name} blocked. | new |  |
| `blocked.title` | Blockierte Personen | Blocked people | new |  |
| `blocked.hint` | Blockierte Personen siehst du nicht, und sie sehen dich nicht. | You do not see blocked people, and they do not see you. | new |  |
| `blocked.unblock` | Entblocken | Unblock | new |  |
| `blocked.empty` | Du hast niemanden blockiert. | You have not blocked anyone. | new |  |
| `blocked.done` | {name} ist nicht mehr blockiert. | {name} is no longer blocked. | new |  |
| `req.title` | Anfragen | Requests | changed | Geliked |
| `req.received` | Erhalten | Received | changed | Mich geliked |
| `req.sent` | Gesendet | Sent | changed | Von mir geliked |
| `req.recvOne` | 1 Person will mit dir trainieren. Sag zu, dann könnt ihr chatten. | 1 person wants to train with you. Accept to start a chat. | changed | 1 Person will mit dir trainieren. Like zurück = Match. |
| `req.recvMany` | {n} Leute wollen mit dir trainieren. Sag zu, dann könnt ihr chatten. | {n} people want to train with you. Accept to start a chat. | changed | {n} Leute wollen mit dir trainieren. Like zurück = Match. |
| `req.accept` | Zusagen | Accept | changed | Zurück liken |
| `req.notNow` | Nicht jetzt | Not now | changed | Weiter |
| `req.emptyRecv` | Gerade wartet keine Anfrage auf dich. | No request is waiting for you right now. | changed | Gerade hat dich niemand geliked, auf den du noch nicht reagiert hast. |
| `req.emptySent` | Du hast keine offene Anfrage. | You have no open request. | changed | Du hast noch niemanden geliked. |
| `req.sentOne` | 1 Anfrage von dir. | 1 request from you. | changed | 1 Person von dir geliked. |
| `req.sentMany` | {n} Anfragen von dir. | {n} requests from you. | changed | {n} Leute von dir geliked. |
| `req.waiting` | Wartet auf Antwort | Waiting for a reply | new |  |
| `req.accepted` | Zugesagt: ihr seid Trainingspartner | Accepted: you are training partners | changed | Match |
| `req.withdraw` | Anfrage zurückziehen | Withdraw request | changed | Zurücknehmen / Like für {name} zurücknehmen |
| `req.wTitle` | Anfrage zurückziehen? | Withdraw request? | changed | Like zurücknehmen? |
| `req.wMatched` | Ihr seid dann keine Trainingspartner mehr. Der Chat mit {name} wird gelöscht. Ihr seht euch danach nicht mehr im Swipe-Stapel. | You will no longer be training partners. The chat with {name} will be deleted. You will not see each other in the deck afterwards. | changed | Der Match mit {name} wird beendet und der Chat gelöscht. … |
| `req.wYes` | Zurückziehen | Withdraw | changed | Zurücknehmen |
| `req.error` | Die Anfragen konnten nicht geladen werden. Prüfe deine Verbindung. | Requests could not be loaded. Check your connection. | new |  |
| `match.sport` | Ihr trainiert beide: {sport} | You both train: {sport} | new |  |
| `chats.new` | Neuer Trainingspartner | New training partner | changed | Neuer Match |
| `chats.empty` | Noch keine Trainingspartner. Schick Anfragen und finde jemanden zum Trainieren. | No training partners yet. Send requests and find someone to train with. | changed | Noch keine Matches. Swipe los und finde dein Training-Partner. |
| `chat.empty` | Plant euer erstes Training. | Plan your first session. | changed | Sag Hallo und verabrede dich zum Training. |
| `chat.endConfirm` | Partnerschaft beenden? Der Chat wird für euch beide gelöscht. | Remove partner? The chat will be deleted for both of you. | changed | Match beenden? Der Chat wird für euch beide gelöscht. |
| `chat.gone` | Dieser Chat ist nicht mehr verfügbar. | This chat is no longer available. | changed | Dieser Match ist nicht mehr verfügbar. |
| `chat.tapHint` | Tippe auf eine Nachricht der anderen Person, um sie zu melden. | Tap a message from the other person to report it. | new |  |
| `com.menu` | Mehr zum Beitrag von {name} | More about the post by {name} | new |  |
| `com.error` | Die Beiträge konnten nicht geladen werden. | The posts could not be loaded. | new |  |
| `pr.settings` | Einstellungen | Settings | new |  |
| `st.title` | Einstellungen | Settings | new |  |
| `st.account` | Konto | Account | new |  |
| `st.blocked` | Blockierte Personen | Blocked people | new |  |
| `st.legal` | Rechtliches und Hilfe | Legal and help | new |  |
| `st.terms` | Nutzungsbedingungen | Terms of Use | new |  |
| `st.privacy` | Datenschutzerklärung | Privacy Policy | new |  |
| `st.support` | Hilfe und Kontakt | Help and contact | new |  |
| `st.sources` | Studiodaten: © OpenStreetMap-Mitwirkende | Gym data: © OpenStreetMap contributors | new |  |
| `st.delete` | Konto löschen | Delete account | new |  |
| `st.version` | GymBro Version 1.0 | GymBro version 1.0 | new |  |
| `st.optional` | Vorschau-Hinweis: optional (Should), nicht Teil des Pflicht-Umfangs. | Preview note: optional (Should), not part of the must-have scope. | new |  |
| `web.opens` | Öffnet im Browser, nicht in der App. | Opens in the browser, not in the app. | new |  |
| `web.sample` | Beispieltext für die Vorschau. Der Rechtstext folgt. | Sample text for the preview. The legal text follows. | new |  |
| `web.terms.1` | GymBro ist ab 18 Jahren. | GymBro is for people aged 18 and over. | new |  |
| `web.terms.2` | Sei respektvoll. Belästigung, Beleidigung, anzügliche Inhalte und Spam sind verboten. Wir dulden das nicht. | Be respectful. Harassment, insults, suggestive content and spam are not allowed. We have zero tolerance. | new |  |
| `web.terms.3` | Du kannst Personen und Inhalte melden und blockieren. Wir prüfen jede Meldung innerhalb von 24 Stunden. | You can report and block people and content. We review every report within 24 hours. | new |  |
| `web.support.1` | Fragen oder Probleme? Schreib uns eine E-Mail: | Questions or problems? Send us an email: | new |  |
| `web.osm.1` | Die Studiodaten stammen aus OpenStreetMap und stehen unter der Open Database License (ODbL). | The gym data comes from OpenStreetMap and is available under the Open Database License (ODbL). | new |  |
| `del.title` | Konto löschen | Delete account | new |  |
| `del.lead` | Du löschst dein GymBro-Konto endgültig. Das kann nicht rückgängig gemacht werden. | You are deleting your GymBro account for good. This cannot be undone. | new |  |
| `del.what` | Das wird sofort gelöscht | This is deleted immediately | new |  |
| `del.l1` | Dein Profil mit Foto, Level und Trainingszielen | Your profile with photo, level and training goals | new |  |
| `del.l2` | Deine Anfragen und Trainingspartner | Your requests and training partners | new |  |
| `del.l3` | Alle Chats und Nachrichten | All chats and messages | new |  |
| `del.l4` | Deine Beiträge in der Community | Your posts in the community | new |  |
| `del.l5` | Deine Anmeldedaten (E-Mail und Passwort) | Your sign-in data (email and password) | new |  |
| `del.keep` | Meldungen, die du geschickt hast, bleiben ohne deinen Namen gespeichert, damit wir andere schützen können. | Reports you sent stay stored without your name so we can protect others. | new |  |
| `del.pw` | Passwort zur Bestätigung | Password to confirm | new |  |
| `del.submit` | Konto endgültig löschen | Delete account permanently | new |  |
| `del.deleting` | Wird gelöscht … | Deleting … | new |  |
| `del.wrong` | Das Passwort stimmt nicht. Es wurde nichts gelöscht. | The password is wrong. Nothing was deleted. | new |  |
| `del.net` | Keine Verbindung. Wir wissen nicht, ob dein Konto gelöscht wurde. Prüfe dein Netz und versuche es erneut. | No connection. We do not know whether your account was deleted. Check your network and try again. | new |  |
| `del.okTitle` | Dein Konto ist gelöscht | Your account is deleted | new |  |
| `del.okText` | Deine Daten wurden entfernt. Danke, dass du dabei warst. | Your data has been removed. Thanks for being part of it. | new |  |
| `del.okBtn` | Zur Startseite | Back to start | new |  |
| `su.birthHint` | GymBro ist ab 18. | GymBro is for ages 18 and over. | changed | GymBros ist ab 18. |
| `su.terms` | Ich akzeptiere die {terms} und habe die {privacy} gelesen. | I accept the {terms} and have read the {privacy}. | changed | Ich akzeptiere die Nutzungsbedingungen. (ohne Links) |
| `su.creating` | Konto wird erstellt … | Creating account … | new |  |
| `ra.title` | Neue Nutzungsbedingungen | Updated Terms of Use | new |  |
| `ra.text` | Wir haben die Nutzungsbedingungen aktualisiert. Neu sind Regeln für die Community und die Möglichkeit, Personen und Inhalte zu melden und zu blockieren. | We have updated the Terms of Use. New: community rules, and the option to report and block people and content. | new |  |
| `ra.rule` | Wer andere belästigt oder anzügliche Inhalte teilt, wird ausgeschlossen. Wir dulden das nicht. | Anyone who harasses others or shares suggestive content is removed. We have zero tolerance. | new |  |
| `ra.read` | Lies die {terms} und die {privacy}. | Read the {terms} and the {privacy}. | new |  |
| `ra.accept` | Akzeptieren und weiter | Accept and continue | new |  |
| `ra.decline` | Nicht akzeptieren | Do not accept | new |  |
| `ra.saving` | Wird gespeichert … | Saving … | new |  |
| `ra.declTitle` | Ohne Zustimmung geht es nicht weiter | You cannot continue without accepting | new |  |
| `ra.declText` | Du kannst GymBro nur mit den neuen Bedingungen nutzen. Du kannst dich auch abmelden oder dein Konto löschen. | You can only use GymBro with the new terms. You can also sign out or delete your account. | new |  |
| `ra.back` | Doch akzeptieren | Accept after all | new |  |
| `gym.wellpassHint` | Nur in Deutschland. Du siehst Wellpass-Nutzer in Deutschland und wirst von ihnen gesehen. | Germany only. You see Wellpass members in Germany, and they see you. | changed | … Du siehst Wellpass-Nutzer und Mitglieder aller Wellpass-Studios … |
| `gym.wellpassNote` | Mit Wellpass wählst du kein Studio. | With Wellpass you do not pick a gym. | changed | Mit Wellpass wählst du kein Studio. (Teil von wellpassHint) |
| `gym.search` | Studio suchen | Search for a gym | new |  |
| `gym.placeholder` | Name oder Stadt, z. B. Fitness First München | Name or city, e.g. Fitness First Munich | new |  |
| `gym.startHint` | Tippe den Namen deines Studios oder die Stadt ein. | Type the name of your gym or the city. | new |  |
| `gym.results` | {n} Treffer | {n} results | new |  |
| `gym.noneTitle` | Kein Studio gefunden | No gym found | new |  |
| `gym.noneText` | Zu „{q}“ gibt es noch kein Studio. Lege es selbst an. | There is no gym for “{q}” yet. Add it yourself. | new |  |
| `gym.create` | Studio anlegen | Add a gym | new |  |
| `gym.error` | Die Suche hat nicht geklappt. Prüfe deine Verbindung. | The search did not work. Check your connection. | new |  |
| `gym.saved` | Studio gespeichert: {name} | Gym saved: {name} | new |  |
| `gym.country.DE` | Deutschland | Germany | new |  |
| `gym.country.TH` | Thailand | Thailand | new |  |
| `gym.osm` | © OpenStreetMap-Mitwirkende | © OpenStreetMap contributors | new |  |
| `gym.osmLead` | Studiodaten: | Gym data: | new |  |
| `gym.pending` | Wartet auf Freigabe | Waiting for approval | new |  |
| `gc.title` | Studio anlegen | Add a gym | new |  |
| `gc.intro` | Dein Studio fehlt? Trag es ein. Du kannst es sofort nutzen. Andere sehen es erst, wenn wir es freigegeben haben. | Your gym is missing? Add it. You can use it right away. Others only see it once we have approved it. | new |  |
| `gc.name` | Name des Studios | Name of the gym | new |  |
| `gc.city` | Stadt | City | new |  |
| `gc.country` | Land | Country | new |  |
| `gc.submit` | Studio anlegen | Add gym | new |  |
| `gc.creating` | Wird angelegt … | Adding … | new |  |
| `gc.errName` | Bitte gib den Namen des Studios ein. | Please enter the name of the gym. | new |  |
| `gc.errCity` | Bitte gib die Stadt ein. | Please enter the city. | new |  |
| `gc.errCountry` | Bitte wähle ein Land. | Please choose a country. | new |  |
| `gc.errSummary` | Bitte korrigiere die markierten Angaben. | Please fix the marked fields. | new |  |
| `gc.limit` | Du hast schon 3 Studios eingereicht, die noch geprüft werden. Sobald eines freigegeben ist, kannst du ein weiteres anlegen. | You have already submitted 3 gyms that are still being reviewed. Once one is approved, you can add another. | new |  |
| `gp.title` | Studio angelegt | Gym added | new |  |
| `gp.text` | „{name}“ ist nur für dich sichtbar, bis es freigegeben ist. | “{name}” is only visible to you until it is approved. | new |  |
| `gp.text2` | Du kannst GymBro schon nutzen. Andere Mitglieder finden dich erst, wenn das Studio freigegeben ist. | You can already use GymBro. Other members can only find you once the gym is approved. | new |  |

## Open UX questions
Only questions that change the result.

1. **Where does "Report chat" get its evidence?** Report-by-message carries one message, but "Chat melden" has nothing for Kübra to read. Options: (a) attach the last 10 messages to the report, visible only in her tool; (b) report the person only. **Recommendation: (a)**, and say it on the confirmation ("Die letzten Nachrichten werden mitgeschickt") and in the privacy page. Conflicts with "never log or return message text" only if text leaves the report table; the architect decides storage. Without it, a chat report cannot be judged and the 24 h promise is empty.
2. **Do reports of the person who deletes the account stay?** The delete screen says "Meldungen, die du geschickt hast, bleiben ohne deinen Namen gespeichert". It is my assumption (needed so that a harasser cannot erase evidence by deleting). **Recommendation: keep it** (one sentence); Kübra confirms, the privacy page must match.
3. **Is the new Settings screen accepted?** Today the profile has the sign-out button directly. **Recommendation: Settings screen reached from the profile list** (gear row), because it now holds six items.
4. **Request wording in English: "Let's train" / "Accept" vs. "Requests".** The tab "Requests" next to the button "Let's train" is slightly different words for one thing. **Recommendation: keep**; the button is the invitation, the tab is the inbox. Alternative tab name "Invites".
5. **Message report gesture:** long press on a message (iOS convention, as designed) is hidden. **Recommendation: keep long press and keep the one-line hint under the messages** ("Tippe auf eine Nachricht der anderen Person, um sie zu melden"); drop the hint if you find it noisy.
6. **Share sheet text:** the invite message names the gym and links to the store page. **Recommendation: keep it neutral (no "Match", "Date")**; the store link comes from Kübra (B-16).
7. **Gym country on the result row for Thai gyms:** shows "Chalong, Phuket, Thailand" as the OSM city string. **Recommendation: show OSM city as-is**, no translation (discovery item 12); if OSM returns Thai script the row shows Thai script.
8. **Optional blocked-people list:** shown, marked optional. **Recommendation: build it** together with block (small), otherwise a mistaken block cannot be undone without writing to Kübra.

## Decisions (2026-12-28)
Kübra answered the open UX questions 1 to 5 and 8 on 2026-12-28 and accepted every recommendation. Questions 6 and 7 were not asked; their recommendations stand as drafted.

| # | Question | Answer (2026-12-28) |
|---|---|---|
| 1 | Evidence for a chat report | Answered: the last 10 messages are attached to the report, visible only to Kübra in moderation. The architect decides storage. |
| 2 | Reports after the reporter deletes the account | Answered: they stay, anonymised. The privacy page must state this. |
| 3 | New Settings screen | Answered: accepted. Reached via Profile, six entries. |
| 4 | Tab "Requests" and button "Let's train" | Answered: keep both. |
| 5 | Message report gesture | Answered: long press, with the short hint below the messages. |
| 8 | Blocked-people list | Answered: built together with blocking. Moves from optional (Should) to Must. |

## Decision
Preview approved by Kübra on 2026-12-28.
