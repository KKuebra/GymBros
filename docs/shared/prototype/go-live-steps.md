# Go-live: die nächsten Schritte (Stand 2026-12-20)

> Kurzfassung von [deploy-test-group.md](deploy-test-group.md) (Aufgaben 2.x = Kübra, T1–T11 = Team).
> Reihenfolge nach Priorität: was am meisten freischaltet, längste Wartezeit zuerst.

**Stand:** Apple-Developer-Zugang ist freigeschaltet (Schritt 1), Team-Start ist freigegeben (Schritt 2).
Code-Aufgaben T1, T2, T3, T4, T5, T6, T9, T10 sind fertig (committed auf `feat/prototype`).
T7 (Bootstrap/Deploy-Skripte) und T8 (Backups) sind seit 2026-12-23 als Skripte fertig (Server: dein netcup-VPS mit dem gemeinsamen Caddy, Domain `gymbro.korkmaz-apps.de`; lokal geprüft, noch nicht auf dem Server gelaufen). **Stand 2026-12-24:** Server ist seit 2026-12-23 deployt (Health OK); der erste iOS-Build ist am 2026-12-24 in App Store Connect hochgeladen. Offen: T11 (Datenschutz-Link in der App, nice-to-have) und die Platzhalter
(Domain, App-ID, Gyms, Daten der Datenschutzseite).

**Entscheidung 2026-12-24 (Kübra):** iOS-Testgruppe über TestFlight **externes Testen mit öffentlichem Link** (Freunde sollen ihn weiterleiten). Das ersetzt die frühere Regel „kein öffentlicher Link, nur Personen, die Kübra kennt“. Der Link bekommt ein Tester-Limit (Empfehlung 100) und lässt sich jederzeit deaktivieren. Folge: es gibt noch keine Melden-/Blockieren-Funktion; ein Nutzer wird per `ops:delete-user` entfernt.

**Entscheidung 2026-12-20:** Anzeigename der App für die Testgruppe ist der Arbeitstitel „GymBro“. Der endgültige
öffentliche Name ist offen und kann sich später ändern (Store-Name und Anzeigename wechseln mit dem nächsten Build).
Offen: genaue Schreibweise (GymBro oder GymBros).

| # | Schritt | Wer | Hängt ab von | Aufwand / Wartezeit | Status |
|---|---|---|---|---|---|
| 1 | Apple Developer Program: Freigabe (2.1) | Kübra | – | Zugang ist da | done |
| 2 | Freigabe, dass das Team die Code-Aufgaben startet | Kübra | – | erledigt | done |
| 3 | Entscheiden: Domain-Name und Bundle ID / Package Name (siehe Hinweis unten, später praktisch nicht änderbar) | Kübra | – | ca. 15 Min | open |
| 4 | Entscheiden: Gym-Liste für den Seed (Name, Stadt, Wellpass ja/nein) und Android nur Internal Testing (empfohlen) | Kübra | – | ca. 10 Min | open |
| 5 | Code-Aufgaben T1, T2, T3, T4, T5, T6, T9, T10 | Team | – | fertig; Platzhalter (Domain, App-ID, Gyms) warten auf 3 und 4 | done |
| 6 | Domain kaufen, Hetzner-Server (Backups, Firewall, SSH-Key), DNS-Einträge, Brevo-Konto samt Domain-Authentifizierung, Google Play (25 USD) und Expo-Konto anlegen (2.2–2.5, 2.7) | Kübra | 3 (Domain); Konten und Server ohne 3 möglich | ca. 2–3 h; DNS/Brevo bis 48 h; Hetzner CPX12 evtl. nicht bestellbar (Fallback CX23) | open |
| 7 | Server-Bootstrap, Deploy-Skript (T7), Backup (T8), Smoke Test und Restore-Check | Team | 6 (Server-IP, Domain) | M + S, ca. 2 Tage | Skripte fertig (2026-12-23, an den gemeinsamen Caddy und den Nutzer `kuebra` ohne root angepasst, nur lokal getestet); Ausführen auf dem Server offen, siehe unten und `infra/README.md` |
| 8 | SMTP-Key auf dem Server setzen (`set-secret.sh`), Datenschutztext freigeben, Review-Account in der App anlegen (2.6, 2.8) | Kübra | 7, Brevo aus 6 | ca. 1 h | open |
| 9 | iOS: erster `eas build`, `eas submit`, TestFlight, externe Gruppe, Beta App Review (2.7) | Kübra | 3, 8 | ca. 1–2 h aktiv, danach Wartezeit auf Apples Review (Dauer nicht belegt) | open |
| 10 | Android: `eas build -p android`, `.aab` in Play Console nach Internal Testing hochladen | Team (Build), Kübra (Upload) | 6 (Play-Konto), 8 | Build ca. 1 h, Upload Minuten, Internal Testing in Minuten verfügbar | open |

## Was du jetzt schon ohne Namen und Domain tun kannst

- App Store Connect: Vereinbarungen (Agreements, Business) annehmen.
- Google-Play-Console-Konto anlegen; die Identitätsprüfung kann Tage dauern, also früh starten.
- Expo-Konto anlegen.
- Hetzner-Konto und Server anlegen (dafür reicht die IP; Backups, Firewall, SSH-Key wie in 2.4).
- Brevo-Konto anlegen (Domain-Authentifizierung folgt, sobald die Domain da ist).
- Gym-Liste zusammenstellen (Name, Stadt, Wellpass ja/nein).
- Tester-Mail-Adressen sammeln (Apple-IDs für iOS, Gmail-Adressen für Android).
- Persönliche Daten für die Datenschutzseite bereithalten (Verantwortliche Person, Kontakt).

## Hinweis zu Domain, Bundle ID und Namen

- **Bundle ID / Package Name und Domain sind praktisch dauerhaft und unabhängig vom App-Namen.** Neutrale Werte wählen,
  z. B. eine Domain auf Basis deines Namens und eine ID wie `de.<dein-name>.gymbro`. Dann bleibt alles gültig, auch wenn
  die App später anders heißt.
- **Eine Domain brauchst du schon für die Testgruppe:**
  - iOS (App Transport Security) verlangt HTTPS für die API; das Zertifikat bekommt Caddy per Let's Encrypt nur für eine Domain.
  - Brevo liefert Mails nur zuverlässig mit authentifizierter Domain aus (DKIM, DMARC).
  - TestFlight (externe Tester) verlangt eine Datenschutz-URL.
- **Domain und Server dürfen von verschiedenen Anbietern sein** (z. B. Domain bei INWX oder Strato, Server bei Hetzner).
  Verbindung über A-Records für `@` und `api` auf die Server-IP plus die DNS-Einträge von Brevo. Die Domain bei Hetzner zu
  kaufen geht auch, bringt aber keinen echten Vorteil.
- **Namens-Check vor dem endgültigen öffentlichen Namen** (keine Rechtsberatung):
  - Domain: denic.de
  - Marken: DPMAregister und TMview; auf DE/EU filtern, Status „eingetragen“ oder „angemeldet“, Nizza-Klassen 9, 42, 45 und ggf. 41
  - App-Stores: Name in App Store und Google Play suchen
  - Das Unternehmensregister zeigt keine Marken.

## Server einrichten (netcup, alles vom Mac aus über `netcup`)

Es läuft alles als Nutzer `kuebra`, ohne root und ohne sudo. Der gemeinsame Caddy (`/opt/proxy`) und die anderen Projekte
werden nicht angefasst. GymBro liegt unter `~/apps/gymbro`.

Vorher (einmalig, nur du):

1. DNS: `A`-Records `gymbro` und `api.gymbro` auf `202.61.237.139` (optional `AAAA` auf `2a03:4000:5c:5e8:e8db:89ff:fe49:3d1c`).
2. netcup Server Control Panel: die Firewall-Richtlinie „netcup Mail Block“ entfernen (sonst blockiert netcup SMTP, und die
   API kann über Brevo, Port 587, keine Mails senden).
3. Die echten Gyms in `apps/api/src/database/seed/gyms.production.ts` eintragen und committen (solange der Platzhalter
   drinsteht, bricht der Migrationsschritt absichtlich ab).

Dann, im Repo-Root, mit sauberem Git-Stand:

```sh
infra/scripts/bootstrap-remote.sh gymbro.korkmaz-apps.de
ssh -t netcup apps/gymbro/scripts/set-secret.sh SMTP_USER
ssh -t netcup apps/gymbro/scripts/set-secret.sh SMTP_KEY
infra/scripts/deploy.sh
ssh netcup docker exec gymbro-backup-1 /scripts/backup.sh
ssh netcup apps/gymbro/scripts/restore-check.sh
```

Danach wöchentlich die Backups auf den Mac ziehen: `rsync -av --delete netcup:apps/gymbro/backups/ ~/Backups/gymbro/`.

## Kübra's part

1. Erledigt: Apple-Zugang.
2. Erledigt: Freigabe für die Code-Aufgaben.
3. Domain-Name und Bundle ID / Package Name festlegen (neutral, siehe Hinweis); Schreibweise des Anzeigenamens (GymBro oder GymBros) bestätigen.
4. Gym-Liste liefern und bestätigen: Android nur Internal Testing.
6. Domain, Hetzner-Server, DNS, Brevo, Google Play und Expo einrichten; Server-IP ans Team geben.
8. SMTP-Key per `ssh` auf den Server legen, Datenschutztext freigeben, Review-Account anlegen.
9. iOS-Build und Submit selbst starten, TestFlight-Gruppe und Beta-App-Review-Angaben ausfüllen.
10. Die `.aab` in Play Console hochladen und die Testerliste mit Google-Mail-Adressen anlegen.

## Team part

5. Erledigt: T1, T2, T3, T4, T5, T6, T9, T10 (T6 hat den Datenschutztext-Entwurf für Kübra geliefert).
7. T7/T8-Skripte fertig; offen: Ausführen auf dem Server (Befehle siehe „Server einrichten“ unten), Smoke Test und Restore-Check.
11. Offen, nice-to-have: Datenschutz-Link in der App.
10. Android-Build mit `eas build -p android --profile production` starten.

## Danach

Testerinnen und Tester einladen: iOS über TestFlight mit öffentlichem Link (Tester-Limit 100, Link abschaltbar; Entscheidung 2026-12-24), Android per E-Mail-Liste und Opt-in-Link.
