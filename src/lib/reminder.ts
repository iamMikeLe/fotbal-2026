// Reminder message and the links that open it in SMS or WhatsApp.
// Stored phones are 9 digits; WhatsApp needs the Czech country code in front.

export function reminderText(intro: string, outro: string, games: string[]): string {
  return [intro, ...games.map((game) => `- ${game}`), outro].join("\n");
}

function digits(phone: string): string {
  return phone.replace(/\s/g, "");
}

export function smsLink(phone: string, text: string): string {
  return `sms:${digits(phone)}?body=${encodeURIComponent(text)}`;
}

export function whatsappLink(phone: string, text: string): string {
  return `https://wa.me/420${digits(phone)}?text=${encodeURIComponent(text)}`;
}
