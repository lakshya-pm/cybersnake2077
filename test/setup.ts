import { expect, afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
import '@testing-library/jest-dom';

afterEach(() => {
  cleanup();
});

// Mock Firebase for testing
vi.mock('../firebase.config', () => ({
  GoogleServicesAPI: {
    saveScore: vi.fn(() => Promise.resolve({ success: true, message: 'Test save' })),
    getLeaderboard: vi.fn(() => Promise.resolve([])),
    logAnalyticsEvent: vi.fn()
  }
}));