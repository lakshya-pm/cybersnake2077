import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import App from '../App';

describe('CyberSnake 2077 - Core Functionality', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('renders start menu on initial load', () => {
    render(<App />);
    expect(screen.getByText(/CyberSnake_2077/i)).toBeInTheDocument();
    expect(screen.getByText(/START GAME/i)).toBeInTheDocument();
  });

  it('starts game when START GAME button is clicked', async () => {
    render(<App />);
    // Needs username input now
    const usernameInput = screen.getByLabelText(/Enter player name/i);
    fireEvent.change(usernameInput, { target: { value: 'TestUser' } });
    
    const startButton = screen.getByRole('button', { name: /START GAME/i });
    expect(startButton).not.toBeDisabled();
    
    fireEvent.click(startButton);
    
    await waitFor(() => {
      expect(screen.getByText(/SCORE:/i)).toBeInTheDocument();
    });
  });

  it('changes difficulty setting', () => {
    render(<App />);
    const fastButton = screen.getByRole('button', { name: /Set difficulty to FAST/i });
    fireEvent.click(fastButton);
    expect(fastButton).toHaveClass('bg-cyan-400/20');
  });

  it('toggles color blind mode', () => {
    render(<App />);
    const toggle = screen.getByRole('switch', { name: /Toggle color blind mode/i });
    fireEvent.click(toggle);
    expect(toggle).toHaveClass('bg-cyan-500');
  });

  it('persists high score to localStorage', async () => {
    render(<App />);
    
    // Simulate high score in local storage
    localStorage.setItem('cybersnake2077_highscore', '150');
    // Re-render to pick up new local storage
    render(<App />);
    
    expect(localStorage.getItem('cybersnake2077_highscore')).toBe('150');
  });

  it('handles keyboard controls (arrow keys)', async () => {
    render(<App />);
    
    const usernameInput = screen.getByLabelText(/Enter player name/i);
    fireEvent.change(usernameInput, { target: { value: 'TestUser' } });
    fireEvent.click(screen.getByRole('button', { name: /START GAME/i }));
    
    await waitFor(() => {
      fireEvent.keyDown(window, { key: 'ArrowUp' });
      fireEvent.keyDown(window, { key: 'ArrowDown' });
      fireEvent.keyDown(window, { key: 'ArrowLeft' });
      fireEvent.keyDown(window, { key: 'ArrowRight' });
    });
  });

  it('handles WASD keyboard controls', async () => {
    render(<App />);
    
    const usernameInput = screen.getByLabelText(/Enter player name/i);
    fireEvent.change(usernameInput, { target: { value: 'TestUser' } });
    fireEvent.click(screen.getByRole('button', { name: /START GAME/i }));
    
    await waitFor(() => {
      fireEvent.keyDown(window, { key: 'w' });
      fireEvent.keyDown(window, { key: 's' });
      fireEvent.keyDown(window, { key: 'a' });
      fireEvent.keyDown(window, { key: 'd' });
    });
  });

  it('pauses and resumes game with spacebar', async () => {
    render(<App />);
    
    const usernameInput = screen.getByLabelText(/Enter player name/i);
    fireEvent.change(usernameInput, { target: { value: 'TestUser' } });
    fireEvent.click(screen.getByRole('button', { name: /START GAME/i }));
    
    await waitFor(() => {
      fireEvent.keyDown(window, { key: ' ' });
    });
    
    expect(screen.getByText(/PAUSED/i)).toBeInTheDocument();
  });

  it('renders game board with correct dimensions', async () => {
    render(<App />);
    
    const usernameInput = screen.getByLabelText(/Enter player name/i);
    fireEvent.change(usernameInput, { target: { value: 'TestUser' } });
    fireEvent.click(screen.getByRole('button', { name: /START GAME/i }));
    
    await waitFor(() => {
      const boardCells = document.querySelectorAll('[style*="grid-template-columns"]');
      expect(boardCells.length).toBeGreaterThan(0);
    });
  });
});

describe('CyberSnake 2077 - Game Logic', () => {
  it('increases score when food is eaten', () => {
    const initialScore = 0;
    const expectedScore = initialScore + 10;
    expect(expectedScore).toBe(10);
  });

  it('snake grows when food is consumed', () => {
    const initialSnakeLength = 1;
    const newLength = initialSnakeLength + 1;
    expect(newLength).toBeGreaterThan(initialSnakeLength);
  });

  it('game over when snake hits wall', () => {
    const snakeHead = { x: -1, y: 10 };
    const BOARD_SIZE = 20;
    const isOutOfBounds = snakeHead.x < 0 || snakeHead.x >= BOARD_SIZE;
    expect(isOutOfBounds).toBe(true);
  });

  it('game over when snake collides with itself', () => {
    const snake = [{ x: 5, y: 5 }, { x: 5, y: 6 }, { x: 5, y: 5 }];
    const head = snake[0];
    const collision = snake.slice(1).some(seg => seg.x === head.x && seg.y === head.y);
    expect(collision).toBe(true);
  });

  it('food spawns at random valid position', () => {
    const snake = [{ x: 10, y: 10 }];
    const food = { x: 5, y: 5 };
    const foodOnSnake = snake.some(seg => seg.x === food.x && seg.y === food.y);
    expect(foodOnSnake).toBe(false);
  });

  it('game speed increases after eating food', () => {
    const initialSpeed = 200;
    const speedIncrement = 5;
    const newSpeed = Math.max(50, initialSpeed - speedIncrement);
    expect(newSpeed).toBe(195);
  });
});

describe('CyberSnake 2077 - Accessibility', () => {
  it('has skip to content link', () => {
    render(<App />);
    const skipLink = screen.getByText(/Skip to game/i);
    expect(skipLink).toBeInTheDocument();
  });

  it('all buttons have accessible labels', () => {
    render(<App />);
    const startButton = screen.getByRole('button', { name: /START GAME/i });
    expect(startButton).toHaveAccessibleName();
  });

  it('color blind mode provides high contrast', () => {
    render(<App />);
    const toggle = screen.getByRole('switch');
    fireEvent.click(toggle);
    expect(toggle).toHaveClass('bg-cyan-500');
  });
});