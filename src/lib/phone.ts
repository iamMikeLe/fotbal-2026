// Phone must be exactly 9 digits, no other characters.
const PHONE_REGEX = /^[0-9]{9}$/;

export function isValidPhone(value: string): boolean {
  return PHONE_REGEX.test(value.trim());
}
