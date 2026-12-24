import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { THEME_STORAGE_KEY } from './theme/theme';

function stubMatchMedia(prefersDark: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query === '(prefers-color-scheme: dark)' ? prefersDark : false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

function stubBrowserLanguage(language: string) {
  vi.spyOn(window.navigator, 'language', 'get').mockReturnValue(language);
}

describe('Light and dark glassmorphism themes', () => {
  const originalMatchMedia = window.matchMedia;

  afterEach(() => {
    vi.restoreAllMocks();
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: originalMatchMedia,
    });
    document.documentElement.classList.remove('dark');
    document.documentElement.lang = '';
  });

  it('initializes dark theme from prefers-color-scheme when localStorage is empty', () => {
    stubBrowserLanguage('ru-RU');
    stubMatchMedia(true);

    render(<App />);

    expect(document.documentElement).toHaveClass('dark');
    const toggle = screen.getByRole('button', {
      name: 'Включить светлую тему',
    });
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
  });

  it('initializes light theme from prefers-color-scheme when localStorage is empty', () => {
    stubBrowserLanguage('ru-RU');
    stubMatchMedia(false);

    render(<App />);

    expect(document.documentElement).not.toHaveClass('dark');
    const toggle = screen.getByRole('button', {
      name: 'Включить тёмную тему',
    });
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
  });

  it('defaults to light theme when matchMedia is unavailable', () => {
    stubBrowserLanguage('en-US');
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: undefined,
    });

    render(<App />);

    expect(document.documentElement).not.toHaveClass('dark');
    const toggle = screen.getByRole('button', {
      name: 'Switch to dark theme',
    });
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
  });

  it('toggles .dark on <html> via click and keyboard and persists choice to localStorage', async () => {
    const user = userEvent.setup();
    stubBrowserLanguage('ru-RU');
    stubMatchMedia(false);

    render(<App />);

    const toDarkButton = screen.getByRole('button', {
      name: 'Включить тёмную тему',
    });
    await user.click(toDarkButton);

    expect(document.documentElement).toHaveClass('dark');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');

    const toLightButton = screen.getByRole('button', {
      name: 'Включить светлую тему',
    });
    expect(toLightButton).toHaveAttribute('aria-pressed', 'true');

    // Toggle back using keyboard Enter
    toLightButton.focus();
    await user.keyboard('{Enter}');

    expect(document.documentElement).not.toHaveClass('dark');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
    expect(
      screen.getByRole('button', { name: 'Включить тёмную тему' }),
    ).toHaveAttribute('aria-pressed', 'false');

    // Toggle to dark using keyboard Space
    const toggleAfterEnter = screen.getByRole('button', {
      name: 'Включить тёмную тему',
    });
    toggleAfterEnter.focus();
    await user.keyboard(' ');

    expect(document.documentElement).toHaveClass('dark');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
  });

  it('syncs theme toggle accessible label with RU / EN locale changes', async () => {
    const user = userEvent.setup();
    stubBrowserLanguage('ru-RU');
    stubMatchMedia(false);

    render(<App />);

    expect(
      screen.getByRole('button', { name: 'Включить тёмную тему' }),
    ).toHaveAttribute('aria-pressed', 'false');

    await user.click(screen.getByRole('button', { name: 'EN' }));

    const enToggle = screen.getByRole('button', {
      name: 'Switch to dark theme',
    });
    expect(enToggle).toHaveAttribute('aria-pressed', 'false');

    await user.click(enToggle);

    expect(document.documentElement).toHaveClass('dark');
    expect(
      screen.getByRole('button', { name: 'Switch to light theme' }),
    ).toHaveAttribute('aria-pressed', 'true');

    await user.click(screen.getByRole('button', { name: 'RU' }));

    expect(
      screen.getByRole('button', { name: 'Включить светлую тему' }),
    ).toHaveAttribute('aria-pressed', 'true');
  });

  it('prefers persisted localStorage theme over prefers-color-scheme on mount', () => {
    stubBrowserLanguage('en-US');
    stubMatchMedia(false);
    window.localStorage.setItem(THEME_STORAGE_KEY, 'dark');

    const { unmount } = render(<App />);

    expect(document.documentElement).toHaveClass('dark');
    expect(
      screen.getByRole('button', { name: 'Switch to light theme' }),
    ).toHaveAttribute('aria-pressed', 'true');

    unmount();

    stubMatchMedia(true);
    window.localStorage.setItem(THEME_STORAGE_KEY, 'light');

    render(<App />);

    expect(document.documentElement).not.toHaveClass('dark');
    expect(
      screen.getByRole('button', { name: 'Switch to dark theme' }),
    ).toHaveAttribute('aria-pressed', 'false');
  });

  it('falls back to prefers-color-scheme when localStorage holds an invalid value', () => {
    stubBrowserLanguage('en-US');
    stubMatchMedia(true);
    window.localStorage.setItem(THEME_STORAGE_KEY, 'sepia');

    render(<App />);

    expect(document.documentElement).toHaveClass('dark');
  });

  it('keeps working if localStorage throws errors', async () => {
    const user = userEvent.setup();
    stubBrowserLanguage('en-US');
    stubMatchMedia(false);
    vi.spyOn(window.localStorage, 'getItem').mockImplementation(() => {
      throw new Error('Storage blocked');
    });
    vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => {
      throw new Error('Storage blocked');
    });

    render(<App />);

    expect(document.documentElement).not.toHaveClass('dark');
    await user.click(
      screen.getByRole('button', { name: 'Switch to dark theme' }),
    );
    expect(document.documentElement).toHaveClass('dark');
  });

  it('wires distinct local light and dark backdrop assets without external URLs', () => {
    stubBrowserLanguage('ru-RU');
    stubMatchMedia(false);

    render(<App />);

    const backdropContainer = document.querySelector('[aria-hidden="true"]');
    const backdropImages = backdropContainer?.querySelectorAll('img') ?? [];

    expect(backdropImages).toHaveLength(2);

    const sources = Array.from(backdropImages).map(
      (img) => img.getAttribute('src') ?? '',
    );
    expect(sources[0]).not.toBe('');
    expect(sources[1]).not.toBe('');
    expect(sources[0]).not.toBe(sources[1]);
    for (const src of sources) {
      expect(src).not.toMatch(/^https?:\/\//i);
    }
    expect(backdropImages[0]).toHaveClass('block', 'dark:hidden');
    expect(backdropImages[1]).toHaveClass('hidden', 'dark:block');
  });

  it('wires dark-mode palette token classes across Projects, Stack, Contact, and Footer', () => {
    stubBrowserLanguage('ru-RU');
    stubMatchMedia(true);

    render(<App />);

    const projects = screen.getByRole('region', { name: 'Практические кейсы' });
    expect(
      within(projects).getByRole('heading', { name: 'Практические кейсы' }),
    ).toHaveClass('dark:text-dark-on-surface');
    expect(within(projects).getByRole('article')).toHaveClass(
      'dark:border-dark-glass-specular/25',
    );
    expect(
      within(projects).getByRole('link', { name: /открыть на github/i }),
    ).toHaveClass('dark:bg-dark-primary', 'dark:text-dark-on-primary');

    const stack = screen.getByRole('region', { name: 'Стек и инструменты' });
    expect(
      within(stack).getByRole('heading', { name: 'Стек и инструменты' }),
    ).toHaveClass('dark:text-dark-on-surface');
    const stackItems = within(stack).getAllByRole('listitem');
    expect(stackItems[0]).toHaveClass(
      'dark:border-dark-glass-specular/25',
      'dark:text-dark-on-surface',
    );

    const contact = screen.getByRole('region', { name: 'Контакты' });
    expect(
      within(contact).getByRole('heading', { name: 'Контакты' }),
    ).toHaveClass('dark:text-dark-on-surface');
    expect(
      within(contact).getByRole('link', { name: /contact@linue\.ru/i }),
    ).toHaveClass('dark:border-dark-glass-specular/25');
    const disabledCv = within(contact).getByRole('button', {
      name: /cv.*скоро/i,
    });
    expect(disabledCv).toHaveClass('dark:border-dark-glass-specular/15');
    expect(within(disabledCv).getByText('Скоро')).toHaveClass(
      'dark:bg-dark-surface-container-high/90',
      'dark:text-dark-on-surface-variant',
    );

    const footer = screen.getByRole('contentinfo');
    expect(footer.firstElementChild).toHaveClass(
      'dark:border-dark-glass-specular/25',
    );
    expect(
      within(footer).getByRole('link', { name: /исходный код/i }),
    ).toHaveClass(
      'dark:text-dark-on-surface-variant',
      'dark:hover:text-dark-primary',
    );
  });
});
