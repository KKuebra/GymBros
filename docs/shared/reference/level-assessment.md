# Jim Bro · Trainingslevel im Onboarding

Die HTML-Datei ist ein klickbarer Prototyp. Öffne sie im Browser und wähle zuerst *Bodybuilding / Muskelaufbau*, um die Einstufung auszuprobieren. Die Texte für alle Sportarten und die Auswertungsfunktion assess stehen in derselben Datei.

## Ablauf in der App

1. Die Person wählt, für welche Sportart sie einen Trainingspartner sucht. Dieser Schritt kommt vor den Level-Fragen.
2. Bei Kampfsport und Ausdauer erscheint ein weiteres Dropdown für die Disziplin. Bei Kampfsport ändert sich die Frage zu den Partnerübungen je nach Disziplin.
3. Es folgen drei Dropdowns zur Trainingspraxis. Die zweite Frage erfasst jeweils, wie selbstständig die Person in der gewählten Sportart trainiert.
4. Die App wertet die Antworten aus und zeigt bei Bedarf eine vierte Frage an. Beim Wechsel der Sportart oder Disziplin werden die sichtbaren Antworten zurückgesetzt.
5. Das Ergebnis gehört zur gewählten Sportart beziehungsweise Disziplin. In der App kann derselbe Ablauf für jede weitere Sportart wiederholt werden.

## Regeln für die Einstufung

Jede Antwortoption erhält intern einen Wert von 1 bis 3. „Trifft auf mein Training nicht zu“ wird als fehlende Angabe behandelt. Die Sportart und die Disziplin geben den Kontext vor und fließen ohne Punktwert ins Matching ein.

| Fall | Ergebnis |
|---|---|
| Bei der Frage zur Selbstständigkeit wählt die Person „Ich brauche meistens Hilfe“ | Anfänger, auch wenn andere Antworten höhere Werte haben |
| Drei Antworten decken höchstens zwei Stufen ab | Der mittlere Wert der drei Antworten |
| Drei Antworten decken alle drei Stufen ab oder zwei gültige Antworten unterscheiden sich | Vierte Frage anzeigen |
| Drei Antworten hatten alle drei Stufen | Die vierte Antwort entscheidet den Gleichstand |
| Zwei gültige Antworten unterschieden sich | Der mittlere Wert der zwei Antworten und der Zusatzantwort |
| Zwei gültige Antworten stimmen überein | Die gemeinsame Stufe |
| Weniger als zwei gültige Antworten ohne ausdrückliche Anfängerangabe zur Selbstständigkeit oder die Zusatzfrage wird übersprungen | Level offen |

*Stufen* · 1 Anfänger · 2 Mit Trainingserfahrung · 3 Fortgeschritten

## Übernahme in die App

Speichere die Einstufung pro Person und Sportart, bei Bedarf zusätzlich pro Disziplin. Verwende stabile IDs für Sportart, Disziplin und Antwortoptionen. Beim Matching verwendet Jim Bro die Einstufung für die Sportart, für die die Person gerade einen Trainingspartner sucht. Ein offenes Level kann als leeres Feld übernommen werden.

Die Fragen und Schwellen sind Produktentscheidungen für den ersten Prototyp. Die HTML-Datei enthält die Oberfläche und Auswertung. Nutzerprofile, Datenspeicherung und das Matching werden in der eigentlichen App angebunden.

## Beispiele zum Prüfen

| Auswahl | Antworten in Reihenfolge | Erwartung |
|---|---|---|
| Bodybuilding | 1 · 1 · 2 | Anfänger |
| Bodybuilding | 2 · 2 · 1 | Mit Trainingserfahrung |
| Bodybuilding | 3 · 3 · 2 | Fortgeschritten |
| Bodybuilding | 1 · 2 · 3, danach 1 | Zusatzfrage, danach Anfänger |
| Bodybuilding | 1 · 2 · 3, danach 3 | Zusatzfrage, danach Fortgeschritten |
| Bodybuilding | 1 · 2 · 3, Zusatzfrage überspringen | Level offen |
| Kampfsport → BJJ / Grappling | Disziplin wählen | Frage zu Übungsrunden erscheint |
| Kampfsport → Boxen | Nach Auswahl von BJJ zu Boxen wechseln | Frage zu Partnerübungen erscheint, frühere Antworten sind zurückgesetzt |
