/**
 * ID Generator Utility
 *
 * Uses UUID v7 for time-ordered, collision-resistant unique identifiers.
 * UUID v7 is superior to Math.random() based IDs because:
 * - Cryptographically secure random component
 * - Time-ordered (improves database index performance)
 * - Standardized format (RFC 9562)
 * - Near-zero collision probability
 */
import { v7 as uuidv7 } from 'uuid';

/**
 * Generates a new UUID v7.
 * UUID v7 is time-ordered, which means IDs generated later
 * will be lexicographically greater than earlier IDs.
 *
 * @returns A new UUID v7 string
 */
export function generateId(): string {
  return uuidv7();
}
