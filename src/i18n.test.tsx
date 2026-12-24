import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { LOCALE_STORAGE_KEY } from './i18n/locale';

function stubBrowserLanguage(language: string) {
  vi.spyOn(window.navigator, 'language', 'get').mockReturnValue(language);
}

function getMetaDescription(): string | null {
  return (
    document.head
      .querySelector('meta[name="description"]')
      ?.getAttribute('content') ?? null
  );
}

describe('Bilingual RU / EN support', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.documentElement.lang = '';
    document.title = '';
    document.head.querySelector('meta[name="description"]')?.remove();
  });

  it.each(['ru-RU', 'ru-BY'])(
    'auto-detects Russian when browser language is %s and syncs document metadata',
    (browserLanguage) => {
      stubBrowserLanguage(browserLanguage);

      render(<App />);

      expect(document.documentElement.lang).toBe('ru');
      expect(document.title).toContain('Linue');
      expect(document.title).toMatch(/начинающий devops/i);
      expect(getMetaDescription()).toMatch(/начинающий devops/i);

      const header = screen.getByRole('banner');
      expect(within(header).getByText('Linue')).toBeInTheDocument();
      expect(
        within(header).getByRole('link', { name: 'Статус серверов' }),
      ).toBeInTheDocument();
      const cvButtons = screen.getAllByRole('button', { name: /cv.*скоро/i });
      expect(cvButtons).toHaveLength(2);
      for (const button of cvButtons) {
        expect(button).toBeDisabled();
      }
    },
  );

  it.each(['en-US', 'de-DE'])(
    'auto-detects English for non-Russian browser language %s',
    (browserLanguage) => {
      stubBrowserLanguage(browserLanguage);

      render(<App />);

      expect(document.documentElement.lang).toBe('en');
      expect(document.title).toBe('Linue — Junior DevOps Engineer');
      expect(getMetaDescription()).toMatch(/junior devops engineer/i);

      const nav = screen.getByRole('navigation', { name: 'Primary navigation' });
      expect(
        within(nav).getByRole('link', { name: 'Server Status' }),
      ).toBeInTheDocument();
      expect(within(nav).getByRole('link', { name: 'Projects' })).toBeInTheDocument();
      expect(within(nav).getByRole('link', { name: 'Stack' })).toBeInTheDocument();
      expect(within(nav).getByRole('link', { name: 'Contact' })).toBeInTheDocument();
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Linue');
      const cvButtons = screen.getAllByRole('button', { name: /cv.*soon/i });
      expect(cvButtons).toHaveLength(2);
      for (const button of cvButtons) {
        expect(button).toBeDisabled();
      }
    },
  );

  it('switches between RU and EN via header toggle and keyboard, updating copy, metadata, and localStorage', async () => {
    const user = userEvent.setup();
    stubBrowserLanguage('ru-RU');

    render(<App />);

    const switcher = screen.getByRole('group', { name: 'Выбор языка' });
    const ruButton = within(switcher).getByRole('button', { name: 'RU' });
    const enButton = within(switcher).getByRole('button', { name: 'EN' });

    expect(ruButton).toHaveAttribute('aria-pressed', 'true');
    expect(enButton).toHaveAttribute('aria-pressed', 'false');

    await user.click(enButton);

    expect(document.documentElement.lang).toBe('en');
    expect(document.title).toBe('Linue — Junior DevOps Engineer');
    expect(getMetaDescription()).toMatch(/junior devops engineer/i);
    expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('en');

    const enSwitcher = screen.getByRole('group', { name: 'Language selector' });
    expect(within(enSwitcher).getByRole('button', { name: 'EN' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(within(enSwitcher).getByRole('button', { name: 'RU' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Linue');
    expect(screen.getByText(/basic python/i)).toBeInTheDocument();
    for (const button of screen.getAllByRole('button', { name: /cv.*soon/i })) {
      expect(button).toBeDisabled();
    }

    // Switch back to RU using keyboard
    const ruBtnAfter = within(enSwitcher).getByRole('button', { name: 'RU' });
    ruBtnAfter.focus();
    await user.keyboard('{Enter}');

    expect(document.documentElement.lang).toBe('ru');
    expect(document.title).toMatch(/начинающий devops/i);
    expect(getMetaDescription()).toMatch(/начинающий devops/i);
    expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('ru');
    expect(
      screen.getByRole('link', { name: 'Статус серверов' }),
    ).toBeInTheDocument();
    for (const button of screen.getAllByRole('button', { name: /cv.*скоро/i })) {
      expect(button).toBeDisabled();
    }
  });

  it('prefers persisted localStorage choice over browser language on mount', () => {
    stubBrowserLanguage('en-US');
    window.localStorage.setItem(LOCALE_STORAGE_KEY, 'ru');

    const { unmount } = render(<App />);

    expect(document.documentElement.lang).toBe('ru');
    expect(
      screen.getByRole('navigation', { name: 'Основная навигация' }),
    ).toBeInTheDocument();
    for (const button of screen.getAllByRole('button', { name: /cv.*скоро/i })) {
      expect(button).toBeDisabled();
    }

    unmount();

    // Now test persisted EN overriding ru browser language
    vi.restoreAllMocks();
    stubBrowserLanguage('ru-RU');
    window.localStorage.setItem(LOCALE_STORAGE_KEY, 'en');

    render(<App />);

    expect(document.documentElement.lang).toBe('en');
    expect(
      screen.getByRole('navigation', { name: 'Primary navigation' }),
    ).toBeInTheDocument();
    for (const button of screen.getAllByRole('button', { name: /cv.*soon/i })) {
      expect(button).toBeDisabled();
    }
  });

  it('falls back to browser language when localStorage holds an invalid value', () => {
    stubBrowserLanguage('ru-RU');
    window.localStorage.setItem(LOCALE_STORAGE_KEY, 'de');

    render(<App />);

    expect(document.documentElement.lang).toBe('ru');
  });

  it('keeps working if localStorage throws errors', async () => {
    const user = userEvent.setup();
    stubBrowserLanguage('ru-RU');
    vi.spyOn(window.localStorage, 'getItem').mockImplementation(() => {
      throw new Error('Storage blocked');
    });
    vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => {
      throw new Error('Storage blocked');
    });

    render(<App />);
    expect(document.documentElement.lang).toBe('ru');

    await user.click(screen.getByRole('button', { name: 'EN' }));
    expect(document.documentElement.lang).toBe('en');
    for (const button of screen.getAllByRole('button', { name: /cv.*soon/i })) {
      expect(button).toBeDisabled();
    }
  });
});
