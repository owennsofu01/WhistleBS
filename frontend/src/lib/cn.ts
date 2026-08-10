import clsx, { type ClassValue } from 'clsx';

/**
 * Conditional class names. Used instead of template-string concatenation so
 * falsy branches disappear cleanly rather than leaving stray whitespace or the
 * literal string "false" in the class attribute.
 */
export const cn = (...inputs: ClassValue[]): string => clsx(inputs);
