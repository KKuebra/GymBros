# Go-live: die nächsten 10 Schritte (Stand 2026-12-15)

> Kurzfassung von [deploy-test-group.md](deploy-test-group.md) (Aufgaben 2.x = Kübra, T1–T11 = Team).
> Reihenfolge nach Priorität: was am meisten freischaltet, längste Wartezeit zuerst.

| # | Schritt | Wer | Hängt ab von | Aufwand / Wartezeit | Status |
|---|---|---|---|---|---|
| 1 | Apple Developer Program: Freigabe abwarten (2.1) | Kübra | – | Apple prüft Identität, Rückmeldung oft innerhalb von 24 h, sonst Apple kontaktieren | waiting |
| 2 | Freigabe, dass das Team die Code-Aufgaben startet | Kübra | – | 1 Minute | open |
| 3 | Entscheiden: Domain-Name und Bundle ID / Package Name (z. B. `de.<name>.gymbros`, später nicht änderbar) | Kübra | – | ca. 15 Min | open |
| 4 | Entscheiden: Gym-Liste für den Seed (Name, Stadt, Wellpass ja/nein) und Android nur Internal Testing (empfohlen) | Kübra | – | ca. 10 Min | open |
| 5 | Code-Aufgaben T1 (SMTP), T2 (Gym-Seed), T3 (Rate Limits), T4 (Dockerfile), T6 (Caddy + Datenschutzseite), T9 (EAS/App-Config) | Team | 2; T2 braucht 4, T9 braucht 3 | je S, parallel, ca. 1–2 Tage | open |
| 6 | Domain kaufen, Hetzner-Server (Backups, Firewall, SSH-Key), DNS-Einträge, Brevo-Konto samt Domain-Authentifizierung, Google Play (25 USD) und Expo-Konto anlegen (2.2–2.5, 2.7) | Kübra | 3 | ca. 2–3 h; DNS/Brevo bis 48 h; Hetzner CPX12 evtl. nicht bestellbar (Fallback CX23) | open |
| 7 | Prod-Compose, Server-Bootstrap, Deploy-Skript, Backup (T5, T7, T8), Smoke Test und Restore-Check | Team | 5, 6 (Server-IP, Domain) | S + M + S, ca. 2 Tage | open |
| 8 | SMTP-Key auf dem Server setzen (`set-secret.sh`), Datenschutztext freigeben, Review-Account in der App anlegen (2.6, 2.8) | Kübra | 5 (T6-Text), 7, Brevo aus 6 | ca. 1 h | open |
| 9 | iOS: erster `eas build`, `eas submit`, TestFlight, externe Gruppe, Beta App Review (2.7) | Kübra | 1, 5 (T9), 8 | ca. 1–2 h aktiv, danach Wartezeit auf Apples Review (Dauer nicht belegt) | open |
| 10 | Android: `eas build -p android`, `.aab` in Play Console nach Internal Testing hochladen | Team (Build), Kübra (Upload) | 5 (T9), 6 (Play-Konto), 8 | Build ca. 1 h, Upload Minuten, Internal Testing in Minuten verfügbar | open |

## Kübra's part

1. Apple-Freigabe abwarten; meldet sich Apple nach 24 h nicht, Apple kontaktieren.
2. Dem Team die Freigabe für die Code-Aufgaben geben.
3. Domain-Name und Bundle ID / Package Name festlegen.
4. Gym-Liste liefern und bestätigen: Android nur Internal Testing.
6. Domain, Hetzner-Server, DNS, Brevo, Google Play und Expo einrichten; Server-IP ans Team geben.
8. SMTP-Key per `ssh` auf den Server legen, Datenschutztext freigeben, Review-Account anlegen.
9. iOS-Build und Submit selbst starten, TestFlight-Gruppe und Beta-App-Review-Angaben ausfüllen.
10. Die `.aab` in Play Console hochladen und die Testerliste mit Google-Mail-Adressen anlegen.

## Team part

5. T1, T2, T3, T4, T6, T9 umsetzen (T6 liefert den Datenschutztext-Entwurf für Kübra).
7. T5, T7, T8: Compose, Bootstrap, Deploy, Backup; Smoke Test und Restore-Check.
10. Android-Build mit `eas build -p android --profile production` starten.

## Danach

Testerinnen und Tester einladen: iOS per E-Mail über TestFlight, Android per E-Mail-Liste und Opt-in-Link, nur Personen, die Kübra persönlich kennt (kein öffentlicher Link).
