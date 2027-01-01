# Legal review checklist: terms and privacy policy

> For Kübra, before the website is published. Internal, not published. The four pages are team
> drafts, **not legal advice**. Written in GB-040 (2027-01-01) from the design of 2026-12-28.

Pages (German and English carry the same sections, facts and numbers):
- Terms: `infra/site/nutzungsbedingungen.html`, `infra/site/en/terms.html`
- Privacy: `infra/site/datenschutz.html`, `infra/site/en/privacy.html`

"Section" below is the `id` of the `<section>` in both languages.

## 1. Statements to check

| Statement | Page · section | Source | Implemented by | Kübra's check |
|---|---|---|---|---|
| Terms version 2027-01 | Terms · version line | design §3.7 | GB-033 | ☐ |
| 18 and over; age confirmation stored, date of birth not stored | Terms · `age`; Privacy · `data` | design §11 | live in the schema (`age_confirmed_at`) | ☐ |
| Community rules, zero tolerance | Terms · `community-rules` | `web.terms.2`, AC-28 | text only | ☐ |
| Report and block in the app, review within 24 hours | Terms · `reporting` | `web.terms.3`, ADR moderation | GB-035, GB-036, GB-037, GB-049, GB-050 | ☐ |
| Operator can remove content and delete accounts | Terms · `reporting` | ADR moderation | GB-037 | ☐ |
| Delete the account in the app, immediate effect; sent reports kept without the name | Terms · `account`; Privacy · `rights` | design §3.4, `del.keep` | GB-034, GB-044 | ☐ |
| Data list (AC-7) | Privacy · `data` | design §11, `schema.prisma` | GB-027, GB-032, GB-033, GB-035, GB-036 | ☐ |
| App language stored for emails | Privacy · `data` | ADR app language | GB-032 | ☐ |
| Evidence: last 10 messages of a reported chat, or the reported message; visible only to the operator | Privacy · `safety` | ADR report storage | GB-036, GB-037 | ☐ |
| Notification email without message text, comment or photo | Privacy · `safety` | ADR moderation | GB-037 | ☐ |
| Retention: open reports until decided (target 24 hours) | Privacy · `retention` | design §4.4 | GB-037 | ☐ |
| Retention: evidence and comment 30 days after the decision | Privacy · `retention` | design §4.4 | GB-037 | ☐ |
| Retention: rest of the report 12 months after the decision | Privacy · `retention` | design §4.4 | GB-037 | ☐ |
| Reports after account deletion (sent: no link; received: until decided, then like all others) | Privacy · `retention` | design §4.4 | GB-034, GB-035, GB-037 | ☐ |
| Blocks and hidden items deleted with the account | Privacy · `retention` | design §4.3 | GB-035 | ☐ |
| Backups 7 days, deleted data up to 7 more days | Privacy · `retention` | design §4.4, `infra/scripts/backup.sh` (keeps the newest 7) | live | ☐ |
| Web server access logs deleted after 7 days at the latest | Privacy · `retention` | AC-12, `infra/proxy/site.caddy` | **see open item 1** | ☐ |
| Legal basis per purpose, including consent for photo and camera access | Privacy · `purposes` | AC-16 | text only | ☐ |
| Processors netcup (hosting, Germany) and Brevo (emails, France/EU); each needs a data processing agreement | Privacy · `recipients` | design §11 | agreements: Kübra | ☐ |
| Apple distributes the app under its own responsibility, locations according to Apple | Privacy · `recipients` | design §11 | wording only | ☐ |
| Expo only builds the app; no push notifications in this release | Privacy · `recipients` | design §11 | wording only | ☐ |
| Gym list from OpenStreetMap under the ODbL; OSM is a source, not a recipient | Privacy · `gyms`; support pages · gym data (GB-039 AC-5) | design §5.4 | GB-028 | ☐ |
| Licence reading: our gym list is a derivative database, provided under the ODbL on request | support pages · gym data (GB-039 AC-5) | design §5.4 | GB-030 (export) | ☐ |
| Gym search text neither stored nor logged | Privacy · `gyms` | design §5.5 | GB-029 | ☐ |
| Users in Thailand: PDPA paragraph, operated from Germany, servers in Germany | Privacy · `thailand` (`OPEN:` comment) | AC-13 | wording only | ☐ |

## 2. Decisions and comparisons outside the pages

- ☐ **Operator as non-trader:** the trader status for the App Store (EU) is not decided here, and
  the pages make no statement about it.
- ☐ **Data processing agreements** with netcup and Brevo concluded.
- ☐ **Store privacy labels** match the privacy policy: email, photos, messages and posts, user id;
  all linked to the user; no tracking.

## 3. Open items

1. **Blocker for publishing: access log retention.** The page promises 7 days. `site.caddy` sets
   `roll_size 10MiB` and `roll_keep_for 168h`. As far as we know (not verified), Caddy rolls by size
   and `roll_keep_for` only removes rolled files, so with little traffic the active log could keep
   entries longer. Recommendation: check the oldest entry in `/data/gymbro-access.log` and add
   time-based rotation in a small infra ticket.
2. **Stored data outside the AC-7 list.** Session tokens and email codes (hashed), times, the saved
   deck filter, IP addresses in memory (rate limit) and application logs with internal user ids
   (rotated by size, not by time) are named in the "Technical data" paragraph of Privacy · `data`.
   Check whether that is enough.
3. **Mail provider of the contact address.** Contact mails, deletion requests and report
   notifications reach `k_uebra@live.de` (Microsoft), which the recipients list does not name.
   Recommendation: list it, or use an address on the own domain.
4. **Publish order.** Parts of the texts describe features that are not built yet (see the
   "Implemented by" column). See the rule in section 4.
5. **Not drafted, because no acceptance criterion asks for it:** liability, licence for user content,
   governing law, changes of the terms, objection against moderation decisions (possibly required by
   the EU Digital Services Act), name of the supervisory authority.
6. **Consent for camera and photos.** Whether an iOS permission counts as consent under Art. 6(1)(a)
   GDPR is a legal question.
7. **Reports about a person keep an internal id.** `reports.subject_id` is not cleared when the
   reported person deletes the account (design §4.3); it is deleted with the report after 12 months.
   The page says "ids" but does not explain this case. Check whether it should.
8. **Messages in evidence outlive the account.** If either person in a reported chat deletes the
   account, their messages in the evidence stay, without a user id, while the report is open and for
   30 days after the decision (design §3.3, §4.4). Privacy · `retention` names this as an exception
   in its first list item. Check whether the wording is enough.
9. **Access log content is understated.** Privacy · `data` names IP address, time and path. The log
   holds the full address including the query string (design §2) and probably request headers such as
   the user agent (not verified). Website and API write to the same file (`gymbro_log` in
   `site.caddy`). Recommendation: check a log line on the server and correct both privacy pages
   together with the infra ticket of item 1.
10. **Backup retention counts files, not days.** `backup.sh` keeps the newest 7 dumps and 7 media
    archives. That equals 7 days only with exactly one successful backup per day; after failed runs,
    older data stays longer than the page says. Recommendation: delete by age, in the same ticket.

## 4. Rules for later changes

- **Terms version:** change `CURRENT_TERMS_VERSION` in `packages/shared/src/contracts/common.ts` and
  the version line of both terms pages together. The site check compares them.
- **Data or retention:** any design change that touches stored data or retention must update both
  privacy pages and this file. The retention values are in Privacy · `retention`, once per page; the
  site check asserts them, so a change is always deliberate.
- **Publishing:** publish the site only after the features it describes are deployed.
