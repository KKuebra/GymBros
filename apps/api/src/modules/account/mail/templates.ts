import type { AppLocale } from "@gymbro/shared";
import type { MailMessage } from "../../../common/mail/mailer";

type Template = Omit<MailMessage, "to">;

/** Texts per locale (spec GB-032, design.md §8); a missing locale is a compile error. */
const VERIFICATION_CODE: Record<AppLocale, (code: string) => Template> = {
  de: (code) => ({
    subject: "Dein GymBro-Bestätigungscode",
    text: [
      "Hallo,",
      "",
      `dein Bestätigungscode für GymBro lautet: ${code}`,
      "Er ist 15 Minuten gültig.",
      "",
      "Wenn du dich nicht registriert hast, kannst du diese E-Mail ignorieren.",
    ].join("\n"),
  }),
  en: (code) => ({
    subject: "Your GymBro verification code",
    text: [
      "Hi,",
      "",
      `your GymBro verification code is: ${code}`,
      "It is valid for 15 minutes.",
      "",
      "If you did not sign up, you can ignore this email.",
    ].join("\n"),
  }),
};

const ALREADY_REGISTERED: Record<AppLocale, Template> = {
  de: {
    subject: "Du hast schon ein GymBro-Konto",
    text: [
      "Hallo,",
      "",
      "für diese E-Mail-Adresse gibt es bereits ein GymBro-Konto.",
      "Bitte melde dich mit deinem Passwort an.",
    ].join("\n"),
  },
  en: {
    subject: "You already have a GymBro account",
    text: [
      "Hi,",
      "",
      "there is already a GymBro account for this email address.",
      "Please sign in with your password.",
    ].join("\n"),
  },
};

export function verificationCodeMail(
  locale: AppLocale,
  code: string,
): Template {
  return VERIFICATION_CODE[locale](code);
}

export function alreadyRegisteredMail(locale: AppLocale): Template {
  return ALREADY_REGISTERED[locale];
}
