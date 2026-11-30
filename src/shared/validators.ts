import {
  MAX_MESSAGE_LENGTH,
  MIN_FULL_NAME_LENGTH,
  MIN_PASSWORD_LENGTH,
} from './constants';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HTTP_URL_REGEX = /^https?:\/\/[^\s]+$/i;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return EMAIL_REGEX.test(normalizeEmail(email));
}

export function isValidPassword(password: string): boolean {
  return password.length >= MIN_PASSWORD_LENGTH;
}

export function isValidFullName(fullName: string): boolean {
  return fullName.trim().length >= MIN_FULL_NAME_LENGTH;
}

export function isValidImageUrl(url: string): boolean {
  return HTTP_URL_REGEX.test(url.trim());
}

export function sanitizeMessageContent(content: string): string {
  return content.trim();
}

export function isWithinMessageLimit(content: string): boolean {
  return sanitizeMessageContent(content).length <= MAX_MESSAGE_LENGTH;
}
