/**
 * Security utilities for input validation and sanitization
 */

// Sanitize username to prevent XSS and injection attacks
export const sanitizeUsername = (input: string): string => {
  if (!input) return '';
  
  // Remove any HTML tags
  let sanitized = input.replace(/<[^>]*>/g, '');
  
  // Remove special characters that could be used in attacks
  sanitized = sanitized.replace(/[<>\"'`]/g, '');
  
  // Remove SQL injection attempts
  sanitized = sanitized.replace(/(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|EXECUTE|SCRIPT|UNION|DECLARE)\b)/gi, '');
  
  // Trim and limit length
  sanitized = sanitized.trim().substring(0, 20);
  
  return sanitized;
};

// Validate score to prevent tampering
export const validateScore = (score: number): boolean => {
  // Score must be a number
  if (typeof score !== 'number' || isNaN(score)) return false;
  
  // Score must be non-negative
  if (score < 0) return false;
  
  // Score must be a multiple of 10 (SCORE_INCREMENT)
  if (score % 10 !== 0) return false;
  
  // Score must be reasonable (max 10000 for a game)
  if (score > 10000) return false;
  
  return true;
};

// Secure localStorage wrapper with encryption simulation
export class SecureStorage {
  private static encode(value: string): string {
    // Simple base64 encoding (in production use proper encryption)
    try {
      return btoa(encodeURIComponent(value));
    } catch {
      return value;
    }
  }

  private static decode(value: string): string {
    try {
      return decodeURIComponent(atob(value));
    } catch {
      return value;
    }
  }

  static setItem(key: string, value: string): void {
    try {
      const encoded = this.encode(value);
      localStorage.setItem(key, encoded);
    } catch (error) {
      console.error('[SecureStorage] Error setting item:', error);
    }
  }

  static getItem(key: string): string | null {
    try {
      const encoded = localStorage.getItem(key);
      if (!encoded) return null;
      return this.decode(encoded);
    } catch (error) {
      console.error('[SecureStorage] Error getting item:', error);
      return null;
    }
  }

  static removeItem(key: string): void {
    try {
      localStorage.removeItem(key);
    } catch (error) {
      console.error('[SecureStorage] Error removing item:', error);
    }
  }
}

// Rate limiting for API calls
export class RateLimiter {
  private static attempts: Map<string, number[]> = new Map();
  private static readonly MAX_ATTEMPTS = 5;
  private static readonly WINDOW_MS = 60000; // 1 minute

  static canAttempt(key: string): boolean {
    const now = Date.now();
    const attempts = this.attempts.get(key) || [];
    
    // Remove old attempts outside the time window
    const recentAttempts = attempts.filter(time => now - time < this.WINDOW_MS);
    
    if (recentAttempts.length >= this.MAX_ATTEMPTS) {
      return false;
    }
    
    recentAttempts.push(now);
    this.attempts.set(key, recentAttempts);
    return true;
  }

  static reset(key: string): void {
    this.attempts.delete(key);
  }
}