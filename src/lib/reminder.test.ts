import { describe, expect, it } from "vitest";
import { reminderText, smsLink, whatsappLink } from "./reminder";

const games = ["Fri 5 Dec 18:00 - Hala A", "Fri 12 Dec 18:00 - Hala B"];

describe("reminderText", () => {
  it("lists every unpaid game under the greeting", () => {
    const text = reminderText("Hi Petr, you still owe for:", "Thanks!", games);
    expect(text).toContain("Hi Petr, you still owe for:");
    for (const game of games) expect(text).toContain(game);
    expect(text.endsWith("Thanks!")).toBe(true);
  });

  it("works with a single game", () => {
    expect(reminderText("Hi", "Bye", ["Game"])).toBe("Hi\n- Game\nBye");
  });
});

describe("reminder links", () => {
  const text = "Hi & bye?\n- Game";

  it("encodes the text in the SMS link", () => {
    expect(smsLink("123456789", text)).toBe(`sms:123456789?&body=${encodeURIComponent(text)}`);
  });

  it("adds the Czech prefix to a 9-digit number for WhatsApp", () => {
    expect(whatsappLink("123456789", text)).toBe(
      `https://wa.me/420123456789?text=${encodeURIComponent(text)}`,
    );
  });

  it("drops an existing country code before adding 420", () => {
    expect(whatsappLink("+420 123 456 789", "x")).toBe("https://wa.me/420123456789?text=x");
    expect(whatsappLink("00420123456789", "x")).toBe("https://wa.me/420123456789?text=x");
  });

  it("ignores spaces in a stored phone", () => {
    expect(whatsappLink(" 123 456 789 ", "x")).toBe("https://wa.me/420123456789?text=x");
  });
});
