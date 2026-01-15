/**
 * Sanitize search input to prevent injection attacks
 * Escapes special characters and trims whitespace
 */
export function sanitizeSearchInput(input: string): string {
  return (
    input
      .trim()
      .substring(0, 100) // Limit to 100 characters
      .replace(/[<>'"]/g, '') // Remove dangerous characters
  );
}

/**
 * Check if a string is a valid number
 */
export function isValidNumber(value: string | number): boolean {
  const num = typeof value === 'string' ? parseFloat(value) : value;
  return !isNaN(num) && isFinite(num);
}
