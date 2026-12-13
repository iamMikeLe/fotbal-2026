// Reminder message and the links that open it in SMS or WhatsApp.
// Stored phones are 9 digits; WhatsApp needs the Czech country code in front.

export function reminderText(intro: string, outro: string, games: string[]): string {
  return [intro, ...games.map((game) => `- ${game}`), outro].join("\n");
}

// Keeps the digits only and drops a leading Czech country code ("+420", "00420").
function nineDigitNumber(phone: string): string {
  const digitsOnly = phone.replace(/\D/g, "");
  if (digitsOnly.length <= 9) return digitsOnly;
  const withoutPrefix = digitsOnly.replace(/^(00420|420)/, "");
  return withoutPrefix.length >= 9 ? withoutPrefix : digitsOnly;
}

// "?&body=" is read by both iOS and Android.
export function smsLink(phone: string, text: string): string {
  return `sms:${nineDigitNumber(phone)}?&body=${encodeURIComponent(text)}`;
}

export function whatsappLink(phone: string, text: string): string {
  return `https://wa.me/420${nineDigitNumber(phone)}?text=${encodeURIComponent(text)}`;
}
