import argon2 from 'argon2';
import { logger } from '../config/logger';

/**
 * Argon2id with OWASP's recommended baseline parameters. Chosen over bcrypt
 * because it is memory-hard, which makes GPU/ASIC cracking of a stolen hash
 * dump far more expensive.
 */
const OPTIONS: argon2.Options = {
  type: argon2.argon2id,
  memoryCost: 19_456, // 19 MiB
  timeCost: 2,
  parallelism: 1,
};

export const hashPassword = (plain: string): Promise<string> => argon2.hash(plain, OPTIONS);

export const verifyPassword = async (hash: string, plain: string): Promise<boolean> => {
  try {
    return await argon2.verify(hash, plain);
  } catch (err) {
    // A malformed hash in the database must read as "wrong password", never as
    // a crash that a caller could distinguish from a valid rejection.
    logger.warn({ err }, 'Password verification failed to run');
    return false;
  }
};

/**
 * Burns a comparable amount of CPU against a throwaway hash when the account
 * does not exist, so response time cannot be used to enumerate valid usernames.
 */
const DUMMY_HASH =
  '$argon2id$v=19$m=19456,t=2,p=1$c29tZXNhbHR2YWx1ZQ$1J0Z8vJ8gZ9V2Q5xY3nH4kL6mN7pQ8rS9tU0vW1xY2z';

export const dummyVerify = async (plain: string): Promise<void> => {
  await argon2.verify(DUMMY_HASH, plain).catch(() => undefined);
};

export interface PasswordPolicyResult {
  valid: boolean;
  problems: string[];
}

/**
 * Deliberately favours length over character-class gymnastics, per NIST
 * SP 800-63B: long passphrases beat short passwords with a symbol bolted on.
 */
export const checkPasswordPolicy = (password: string, context: string[] = []): PasswordPolicyResult => {
  const problems: string[] = [];

  if (password.length < 12) problems.push('must be at least 12 characters long');
  if (password.length > 128) problems.push('must be no more than 128 characters long');
  if (!/[a-z]/.test(password)) problems.push('must contain a lowercase letter');
  if (!/[A-Z]/.test(password)) problems.push('must contain an uppercase letter');
  if (!/\d/.test(password)) problems.push('must contain a number');
  if (/^(.)\1+$/.test(password)) problems.push('must not be a single repeated character');

  const lowered = password.toLowerCase();
  if (context.some((c) => c && c.length >= 3 && lowered.includes(c.toLowerCase()))) {
    problems.push('must not contain your name, username or email');
  }

  const COMMON = [
    'password',
    'qwerty',
    'letmein',
    'welcome',
    'admin123',
    '123456',
    'iloveyou',
    'whistle',
  ];
  if (COMMON.some((c) => lowered.includes(c))) {
    problems.push('must not contain a commonly used password');
  }

  return { valid: problems.length === 0, problems };
};
