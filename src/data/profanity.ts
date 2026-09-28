/**
 * Profanity and inappropriate username terms filter for SÖGA Comics
 */
export const BANNED_USERNAME_TERMS: string[] = [
  'admin',
  'administrator',
  'moderator',
  'mod',
  'root',
  'soga_admin',
  'sogacomics',
  'staff',
  'system',
  'puta',
  'caralho',
  'porra',
  'foder',
  'foda',
  'arrombado',
  'buceta',
  'piroca',
  'viado',
  'cu',
  'merda',
  'bosta',
  'nazista',
  'hitler',
  'nazi',
  'fascista',
  'pedofilo',
  'estupro',
  'fuck',
  'shit',
  'bitch',
  'cunt',
  'dick',
  'asshole',
  'nigger',
  'slut',
  'whore'
];

export function containsProfanity(text: string): boolean {
  if (!text) return false;
  const clean = text.toLowerCase().replace(/[^a-z0-9]/g, '');
  return BANNED_USERNAME_TERMS.some((term) => clean.includes(term));
}
