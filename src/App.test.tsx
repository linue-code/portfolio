import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';

describe('Portfolio shell (Header & Hero)', () => {
  beforeEach(() => {
    vi.spyOn(window.navigator, 'language', 'get').mockReturnValue('ru-RU');
  });

  it('displays Linue identity with honest junior DevOps and basic Python positioning and no mockup placeholders', () => {
    render(<App />);

    const header = screen.getByRole('banner');
    expect(within(header).getByText('Linue')).toBeInTheDocument();

    const hero = screen.getByRole('region', { name: 'Linue' });
    const heading = within(hero).getByRole('heading', { level: 1 });
    expect(heading).toHaveTextContent('Linue');
    expect(within(hero).getByText(/начинающий devops/i)).toBeInTheDocument();
    expect(within(hero).getByText(/базовом python/i)).toBeInTheDocument();

    const bodyText = document.body.textContent ?? '';
    expect(bodyText).not.toMatch(/арт[ёе]м соколов/i);
    expect(bodyText).not.toMatch(/artem@sokolov\.infra/i);
    expect(bodyText).not.toMatch(/@asokolov_infra/i);
    expect(bodyText).not.toMatch(/\bsenior\b/i);
  });

  it('renders the floating navigation with four anchor links and a status badge slot without fake metrics', () => {
    render(<App />);

    const nav = screen.getByRole('navigation', { name: 'Основная навигация' });
    const expectedLinks = [
      { name: 'Статус серверов', href: '#status' },
      { name: 'Кейсы', href: '#projects' },
      { name: 'Стек', href: '#stack' },
      { name: 'Контакты', href: '#contact' },
    ];

    for (const item of expectedLinks) {
      const link = within(nav).getByRole('link', { name: item.name });
      expect(link).toHaveAttribute('href', item.href);
    }

    const statusBadge = within(nav).getByRole('status');
    expect(statusBadge).toBeInTheDocument();
    expect(statusBadge.textContent).not.toMatch(/\d+(\.\d+)?%/);
  });

  it('renders custom header status content when provided through the status slot', () => {
    render(<App headerStatusSlot={<span>Все узлы в сети</span>} />);

    const nav = screen.getByRole('navigation', { name: 'Основная навигация' });
    expect(within(nav).getByRole('status')).toHaveTextContent(
      'Все узлы в сети',
    );
  });

  it('provides working Email, Telegram, and GitHub links and a disabled CV button labeled Скоро in Hero and Contact', () => {
    render(<App />);

    const hero = screen.getByRole('region', { name: 'Linue' });
    const contact = screen.getByRole('region', { name: 'Контакты' });

    for (const region of [hero, contact]) {
      const emailLink = within(region).getByRole('link', {
        name: /contact@linue\.ru/i,
      });
      expect(emailLink).toHaveAttribute('href', 'mailto:contact@linue.ru');

      const telegramLink = within(region).getByRole('link', {
        name: /telegram/i,
      });
      expect(telegramLink).toHaveAttribute('href', 'https://t.me/quammax');
      expect(telegramLink).toHaveAttribute('target', '_blank');
      expect(telegramLink).toHaveAttribute('rel', 'noopener noreferrer');

      const githubLink = within(region).getByRole('link', { name: /github/i });
      expect(githubLink).toHaveAttribute(
        'href',
        'https://github.com/linue-code',
      );
      expect(githubLink).toHaveAttribute('target', '_blank');
      expect(githubLink).toHaveAttribute('rel', 'noopener noreferrer');

      const cvButton = within(region).getByRole('button', {
        name: /cv.*скоро/i,
      });
      expect(cvButton).toBeDisabled();
      expect(cvButton).toHaveAttribute('aria-disabled', 'true');
    }

    const allLinks = screen.getAllByRole('link');
    for (const link of allLinks) {
      expect(link.getAttribute('href')).not.toMatch(/\/cv\/cv-(ru|en)\.pdf/i);
    }
  });

  it('uses only local image assets without external URLs', () => {
    render(<App />);

    const images = document.querySelectorAll('img');
    expect(images.length).toBeGreaterThanOrEqual(2);

    for (const img of images) {
      const src = img.getAttribute('src') ?? '';
      expect(src).not.toMatch(/^https?:\/\//i);
    }
  });
});
