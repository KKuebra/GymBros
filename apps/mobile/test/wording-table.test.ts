// GB-042: the DE texts are normative, verbatim from preview/notes.md (spec "Texts reference").
import { i18n } from "@/shared/i18n";

const TEXTS: readonly (readonly [string, Record<string, unknown>, string])[] = [
  ["common.appName", {}, "GymBro"],
  ["tabs.likes", {}, "Anfragen"],
  ["swipe.likeCaption", {}, "Lass uns trainieren"],
  ["swipe.skipCaption", {}, "Überspringen"],
  ["swipe.more", { name: "Jonas" }, "Mehr zu Jonas"],
  ["swipe.sent", { name: "Jonas" }, "Trainingsanfrage an Jonas geschickt."],
  [
    "swipe.loadError",
    {},
    "Der Stapel konnte nicht geladen werden. Prüfe deine Verbindung.",
  ],
  ["swipe.likedStamp", {}, "Lass uns trainieren"],
  ["swipe.skippedStamp", {}, "NOPE"],
  ["swipe.tutorial.likeTitle", {}, "Lass uns trainieren"],
  ["swipe.tutorial.nopeTitle", {}, "NOPE"],
  ["swipe.tutorial.nopeText", {}, "Nach links wischen: nächste Person"],
  ["likes.title", {}, "Anfragen"],
  ["likes.received.segment", {}, "Erhalten"],
  ["likes.sent.segment", {}, "Gesendet"],
  ["likes.received.likeBack", {}, "Zusagen"],
  ["likes.received.skip", {}, "Nicht jetzt"],
  ["likes.received.empty", {}, "Gerade wartet keine Anfrage auf dich."],
  ["likes.empty", {}, "Du hast keine offene Anfrage."],
  ["likes.waiting", {}, "Wartet auf Antwort"],
  ["likes.matched", {}, "Zugesagt: ihr seid Trainingspartner"],
  ["likes.withdraw", {}, "Anfrage zurückziehen"],
  ["likes.withdrawTitle", {}, "Anfrage zurückziehen?"],
  ["likes.withdrawYes", {}, "Zurückziehen"],
  ["likes.withdrawDone", {}, "Anfrage zurückgezogen."],
  [
    "likes.confirmOpen",
    { name: "Jonas" },
    "Jonas kann danach wieder in deinem Swipe-Stapel auftauchen.",
  ],
  [
    "likes.confirmMatched",
    { name: "Jonas" },
    "Ihr seid dann keine Trainingspartner mehr. Der Chat mit Jonas wird gelöscht. Ihr seht euch danach nicht mehr im Swipe-Stapel.",
  ],
  [
    "likes.loadError",
    {},
    "Die Anfragen konnten nicht geladen werden. Prüfe deine Verbindung.",
  ],
  ["match.found.sport", { sport: "HYROX" }, "Ihr trainiert beide: HYROX"],
  ["match.list.newMatch", {}, "Neuer Trainingspartner"],
  [
    "match.list.empty",
    {},
    "Noch keine Trainingspartner. Schick Anfragen und finde jemanden zum Trainieren.",
  ],
  ["match.list.toSwipe", {}, "Zum Swipen"],
  ["match.chat.empty", {}, "Plant euer erstes Training."],
  [
    "match.chat.unmatchConfirm",
    {},
    "Partnerschaft beenden? Der Chat wird für euch beide gelöscht.",
  ],
  ["match.chat.unmatchYes", {}, "Ja, beenden"],
  ["match.chat.gone", {}, "Dieser Chat ist nicht mehr verfügbar."],
  ["community.loadError", {}, "Die Beiträge konnten nicht geladen werden."],
  ["account.signUp.birthDateHint", {}, "GymBro ist ab 18."],
];

describe("wording table", () => {
  it.each(TEXTS)("has the approved text for %s", (key, values, expected) => {
    expect(i18n.t(key, values)).toBe(expected);
  });
});
