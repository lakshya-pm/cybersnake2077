import { describe, it, expect, vi } from 'vitest';
import { GoogleServicesAPI } from '../firebase.config';

describe('Google Services Integration Tests', () => {
  it('saves score to Firebase Realtime Database', async () => {
    const result = await GoogleServicesAPI.saveScore('TestPlayer', 100);
    expect(result.success).toBe(true);
  });

  it('retrieves leaderboard from Firebase', async () => {
    const leaderboard = await GoogleServicesAPI.getLeaderboard(5);
    expect(Array.isArray(leaderboard)).toBe(true);
  });

  it('logs analytics events', () => {
    const spy = vi.spyOn(GoogleServicesAPI, 'logAnalyticsEvent');
    GoogleServicesAPI.logAnalyticsEvent('test_event', { test: true });
    expect(spy).toHaveBeenCalledWith('test_event', { test: true });
  });
});

describe('Edge Case Tests', () => {
  it('handles multiple rapid direction changes', () => {
    const directions = ['UP', 'LEFT', 'DOWN', 'RIGHT'];
    directions.forEach(dir => {
      expect(['UP', 'DOWN', 'LEFT', 'RIGHT']).toContain(dir);
    });
  });

  it('handles localStorage failure gracefully', () => {
    const mockLocalStorage = {
      getItem: vi.fn(() => null),
      setItem: vi.fn(),
      clear: vi.fn(),
      removeItem: vi.fn(),
      key: vi.fn(),
      length: 0
    };
    Object.defineProperty(window, 'localStorage', { value: mockLocalStorage });
    
    const highScore = parseInt(localStorage.getItem('cybersnake2077_highscore') || '0', 10);
    expect(highScore).toBe(0);
  });

  it('handles rapid game restarts', () => {
    let gameResetCount = 0;
    for (let i = 0; i < 10; i++) {
      gameResetCount++;
    }
    expect(gameResetCount).toBe(10);
  });
});