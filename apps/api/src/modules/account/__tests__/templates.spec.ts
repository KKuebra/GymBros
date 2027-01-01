import { alreadyRegisteredMail, verificationCodeMail } from "../mail/templates";

const CODE = "482913";

describe("verificationCodeMail", () => {
  it("writes the German text", () => {
    expect(verificationCodeMail("de", CODE)).toEqual({
      subject: "Dein GymBro-Bestätigungscode",
      text:
        "Hallo,\n\ndein Bestätigungscode für GymBro lautet: 482913\n" +
        "Er ist 15 Minuten gültig.\n\n" +
        "Wenn du dich nicht registriert hast, kannst du diese E-Mail ignorieren.",
    });
  });

  it("writes the English text", () => {
    expect(verificationCodeMail("en", CODE)).toEqual({
      subject: "Your GymBro verification code",
      text:
        "Hi,\n\nyour GymBro verification code is: 482913\n" +
        "It is valid for 15 minutes.\n\n" +
        "If you did not sign up, you can ignore this email.",
    });
  });

  it.each(["de", "en"] as const)(
    "contains the code exactly once (%s)",
    (locale) => {
      const { subject, text } = verificationCodeMail(locale, CODE);

      expect(`${subject}\n${text}`.split(CODE)).toHaveLength(2);
    },
  );
});

describe("alreadyRegisteredMail", () => {
  it("writes the German text", () => {
    expect(alreadyRegisteredMail("de")).toEqual({
      subject: "Du hast schon ein GymBro-Konto",
      text:
        "Hallo,\n\nfür diese E-Mail-Adresse gibt es bereits ein GymBro-Konto.\n" +
        "Bitte melde dich mit deinem Passwort an.",
    });
  });

  it("writes the English text", () => {
    expect(alreadyRegisteredMail("en")).toEqual({
      subject: "You already have a GymBro account",
      text:
        "Hi,\n\nthere is already a GymBro account for this email address.\n" +
        "Please sign in with your password.",
    });
  });
});

describe("product name", () => {
  const all = [
    verificationCodeMail("de", CODE),
    verificationCodeMail("en", CODE),
    alreadyRegisteredMail("de"),
    alreadyRegisteredMail("en"),
  ];

  it.each(all)("says GymBro and never GymBros: $subject", (mail) => {
    expect(mail.subject).toContain("GymBro");
    expect(mail.text).toContain("GymBro");
    expect(`${mail.subject}\n${mail.text}`).not.toContain("GymBros");
  });
});
