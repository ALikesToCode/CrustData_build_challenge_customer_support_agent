import FingerprintJS, { Agent } from '@fingerprintjs/fingerprintjs';

export interface RateLimitResponse {
  success: boolean;
  remaining: number;
  reset: number;
  error?: string;
}

class RateLimitService {
  private fpPromise: Promise<Agent> | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      this.fpPromise = FingerprintJS.load();
    }
  }

  private async getFingerprint(): Promise<string> {
    try {
      if (!this.fpPromise) {
        return 'server-side';
      }
      const fp = await this.fpPromise;
      const result = await fp.get();
      return result.visitorId;
    } catch (error) {
      console.error('Error getting fingerprint:', error);
      return 'fallback-fingerprint';
    }
  }

  async checkRateLimit(): Promise<{ remaining: number; total: number; isLimited: boolean }> {
    try {
      const fingerprint = await this.getFingerprint();
      const response = await fetch('/api/rate-limit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ fingerprint }),
      });

      if (!response.ok) {
        throw new Error('Failed to check rate limit');
      }

      const data = await response.json();
      return {
        remaining: data.remaining,
        total: data.total,
        isLimited: data.isLimited,
      };
    } catch (error) {
      console.error('Rate limit check failed, using default values:', error);
      return {
        remaining: 25,
        total: 25,
        isLimited: false,
      };
    }
  }

  async incrementUsage(): Promise<{ remaining: number; total: number; isLimited: boolean }> {
    try {
      const fingerprint = await this.getFingerprint();
      const response = await fetch('/api/rate-limit/increment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ fingerprint }),
      });

      if (!response.ok) {
        throw new Error('Failed to increment rate limit');
      }

      const data = await response.json();
      return {
        remaining: data.remaining,
        total: data.total,
        isLimited: data.isLimited,
      };
    } catch (error) {
      console.error('Rate limit increment failed, using default values:', error);
      return {
        remaining: 24,
        total: 25,
        isLimited: false,
      };
    }
  }
}

export const rateLimitService = new RateLimitService();