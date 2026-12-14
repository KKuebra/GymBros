import type { MailMessage } from "../../../common/mail/mailer";

type Template = Omit<MailMessage, "to">;

/** German texts; drafted for the prototype, to be reviewed by Kübra. */
export function verificationCodeMail(code: string): Template {
  return {
    subject: "Dein GymBros-Bestätigungscode",
    text: [
      "Hallo,",
      "",
      `dein Bestätigungscode für GymBros lautet: ${code}`,
      "Er ist 15 Minuten gültig.",
      "",
      "Wenn du dich nicht registriert hast, kannst du diese E-Mail ignorieren.",
    ].join("\n"),
  };
}

export function alreadyRegisteredMail(): Template {
  return {
    subject: "Du hast schon ein GymBros-Konto",
    text: [
      "Hallo,",
      "",
      "für diese E-Mail-Adresse gibt es bereits ein GymBros-Konto.",
      "Bitte melde dich mit deinem Passwort an.",
    ].join("\n"),
  };
}
