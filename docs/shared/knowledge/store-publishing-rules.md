# Store publishing rules (Apple App Store, Google Play)

> Knowledge entry for backlog B-14..B-17, roadmap track S and decisions D12..D14.
> Checked against the official pages on 2026-12-10. Store rules change: re-check before submission.

## Question
Which rules of the Apple App Store and Google Play apply to GymBros as an app published by a
private person with user accounts, user-generated content (photos, chat) and push?

## Answer

| # | Point | Result | Source |
|---|---|---|---|
| 1 | Support URL, Apple | **Required** (App Store Connect field, can be localized). It must lead to actual contact information (legal address, email, telephone, "as may be required by local law"). Guideline 1.5: app and Support URL need an easy way to contact. | [Platform version information](https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information), [Review Guidelines 1.5](https://developer.apple.com/app-store/review/guidelines/) |
| 2 | Support / contact, Google | No "support URL" field was found as required. The developer email is shown publicly on Google Play. Privacy policy link is required in Play Console and in the app. | [Required information](https://support.google.com/googleplay/android-developer/answer/13628312), [User data policy](https://support.google.com/googleplay/android-developer/answer/10144311) |
| 3 | Privacy policy URL | Required by Apple for all apps (field in App Store Connect, plus a link in the app) and by Google (Play Console field plus link or text in the app). | [Apple: App privacy](https://developer.apple.com/help/app-store-connect/manage-app-information/manage-app-privacy), [Guideline 5.1.1(i)](https://developer.apple.com/app-store/review/guidelines/), Google link in row 2 |
| 4 | Public data, Apple, private person | The personal **legal name** is shown as seller (no alias, nickname or company name). Separately, every developer declares EU trader status: as **trader** the address (or P.O. box with proof), phone and email are shown on the product page in the EU; as **non-trader** nothing is shown, but EU users are told consumer rights do not apply to contracts with the developer. | [Program enrollment](https://developer.apple.com/help/account/membership/program-enrollment), [EU DSA trader requirements](https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements) |
| 5 | Public data, Google, personal account | Shown: developer name, **legal name**, country, developer email (the developer name may differ from the legal name, the legal name is still shown). A personal account declaring **trader** status must give a phone number and its address is shown publicly; from 1 March 2027 trader details are visible to all users. New accounts declare at creation, existing ones by 1 February 2027. Non-traders: EEA/UK users get the consumer-rights notice. The contact phone and email that Google uses to reach you are not shown. | [Required information](https://support.google.com/googleplay/android-developer/answer/13628312), [Trader status](https://support.google.com/googleplay/android-developer/answer/17594752) |
| 6 | Google test requirement | Personal accounts created after 13 November 2023 must run a closed test before applying for production: **at least 12 testers opted in continuously for 14 days**. A tester who opts out and back in restarts the count. Production stays disabled until met. Only Android users with a Google account can be testers, so iPhone users do not count. | [Testing requirements](https://support.google.com/googleplay/android-developer/answer/14151465) |
| 7 | Account deletion | Apple: apps with account creation must let people start deletion **in the app**, easy to find, whole account record plus personal data (not only deactivation); confirmation steps allowed; no support-flow (email, phone, chat) instead of in-app deletion; photos/posts shared with others should be deleted too. Google: in-app path **and a web link** where users request deletion without re-downloading the app; the page must be functional, name the app or developer, and the link is entered in the Data safety form. | [Apple](https://developer.apple.com/support/offering-account-deletion-in-your-app/), [Guideline 5.1.1(v)](https://developer.apple.com/app-store/review/guidelines/), [Google](https://support.google.com/googleplay/android-developer/answer/13327111) |
| 8 | User-generated content, Apple | Guideline 1.2: a method for filtering objectionable material, a report mechanism with timely responses, the ability to block abusive users, **published contact information**. | [Guideline 1.2](https://developer.apple.com/app-store/review/guidelines/) |
| 9 | User-generated content, Google | Users must **accept terms of use and/or a user policy before they can create or upload UGC** (cannot be skipped); moderation reasonable for the content type; in-app report for users and content; in-app block for apps with one-to-one contact. | [UGC policy](https://support.google.com/googleplay/android-developer/answer/9876937) |
| 10 | Account fees | Apple Developer Program 99 USD per year. Google Play Console 25 USD one-time. (Outside the 20 EUR budget, D13.) | [Apple](https://developer.apple.com/help/account/membership/program-enrollment), [Google](https://support.google.com/googleplay/android-developer/answer/6112435) |
| 11 | Tester channels | TestFlight internal: up to 100 testers, but they must be users of your App Store Connect account, so gym members are not eligible. TestFlight external: up to 10,000, by email or public link; the first build needs a full Beta App Review. Google internal track: up to 100 testers, available within minutes. Google closed test: email lists or Google Groups. | [Internal](https://developer.apple.com/help/app-store-connect/test-a-beta-version/add-internal-testers), [External](https://developer.apple.com/help/app-store-connect/test-a-beta-version/invite-external-testers), [Google tracks](https://support.google.com/googleplay/android-developer/answer/9845334) |
| 12 | German imprint | § 5 DDG: providers of "geschäftsmäßige" digital services, "in der Regel gegen Entgelt", state name and the address where established, plus an email address and a way for fast electronic contact. The page does not define "geschäftsmäßig"; whether a free community app by a private person is covered is a legal question, not answered here. | [§ 5 DDG](https://www.gesetze-im-internet.de/ddg/__5.html) |

## Consequences for GymBros
- B-17 stays **Must**: Apple requires the support URL (row 1). It must show real contact data.
- Kübra's legal name will be public on both stores (rows 4, 5). A postal address will be public
  through the support page, the imprint (row 12) and, if she declares trader status, on the
  stores. Phone is required on the Apple support page and for a Google trader account.
  Whether she is a "trader" is her declaration (and a legal question); the architect does not decide it.
- Account deletion needs a **web page** (Google) on top of the in-app path (B-01). How a request on
  that page is processed (email to Kübra versus a form that calls the API) is open; Google asks only that
  users can request deletion there.
- Google wants terms acceptance before posting: B-01 consent must include the terms of use or
  community rules, and B-15 needs that text (not in the backlog text of B-15 today).
- Apple 1.2 asks for a method to filter objectionable material. GymBros has report, block,
  auto-hide and admin review but no automatic filter (backlog "Not in MVP"); this stays a review
  risk (architecture §9), to be answered in the review notes.
- 15 to 20 testers (D14) are enough for Apple, but **not guaranteed** for Google: at least 12 Android users
  must stay opted in for 14 days in a row.
- Internal TestFlight is no option for gym members: use external TestFlight (Beta App Review for the first build).

## Where it applies
- `docs/backlog.md` B-15, B-16, B-17, D12, D14; `docs/roadmap.md` track S.
- `docs/architecture.md` §3 (slugs), §5, §9.
- Future designs: `account` (deletion, terms consent, in-app links), `safety`, `legal-pages`,
  `support-contact`, `store-listing`.

## Source
- URLs per row above.

_Last confirmed: 2026-12-10 in architecture task "open architecture points"_
