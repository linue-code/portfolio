import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';
import { Hero } from './components/Hero';
import { ProjectsSection } from './components/ProjectsSection';
import { StackSection } from './components/StackSection';
import { SITE_CONFIG } from './config/site';
import { LocaleProvider } from './i18n/LocaleContext';

function renderWithLocale(ui: React.ReactElement, language = 'ru-RU') {
  vi.spyOn(window.navigator, 'language', 'get').mockReturnValue(language);
  return render(<LocaleProvider>{ui}</LocaleProvider>);
}

describe('ProjectsSection', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders Reels Save as a single hero card with its real DevOps stack and GitHub link, with no placeholders', () => {
    renderWithLocale(<ProjectsSection />);

    const section = screen.getByRole('region', { name: 'Практические кейсы' });
    expect(section).toHaveAttribute('id', 'projects');

    const articles = within(section).getAllByRole('article');
    expect(articles).toHaveLength(1);

    const card = articles[0];
    expect(
      within(card).getByRole('heading', { name: 'Reels Save' }),
    ).toBeInTheDocument();

    const repoLink = within(card).getByRole('link', {
      name: /открыть на github/i,
    });
    expect(repoLink).toHaveAttribute(
      'href',
      'https://github.com/linue-code/reels-bot',
    );
    expect(repoLink).toHaveAttribute('target', '_blank');
    expect(repoLink).toHaveAttribute('rel', 'noopener noreferrer');

    const text = card.textContent ?? '';
    expect(text).toMatch(/Docker Compose/);
    expect(text).toMatch(/Ansible/);
    expect(text).toMatch(/Nginx/);
    expect(text).toMatch(/TLS/);
    expect(text).toMatch(/Prometheus/);
    expect(text).toMatch(/Grafana/);
    expect(text).toMatch(/Alertmanager/);
    expect(text).toMatch(/PostgreSQL/);
    expect(text).toMatch(/GitHub Actions/);

    expect(section.textContent ?? '').not.toMatch(/\bскоро\b|\bsoon\b/i);
  });

  it('switches to a responsive multi-column grid when two or more projects are provided', () => {
    const sampleProjects = [
      {
        id: 'alpha',
        repoUrl: 'https://github.com/linue-code/alpha',
        stack: ['Docker', 'Nginx'],
        copy: {
          ru: {
            eyebrow: 'Кейс',
            title: 'Alpha Infra',
            summary: 'Первый тестовый проект.',
            highlights: ['Docker Compose'],
            ctaLabel: 'Открыть Alpha',
          },
          en: {
            eyebrow: 'Case Study',
            title: 'Alpha Infra',
            summary: 'First sample project.',
            highlights: ['Docker Compose'],
            ctaLabel: 'View Alpha',
          },
        },
      },
      {
        id: 'beta',
        repoUrl: 'https://github.com/linue-code/beta',
        stack: ['Ansible', 'Prometheus'],
        copy: {
          ru: {
            eyebrow: 'Кейс',
            title: 'Beta Monitor',
            summary: 'Второй тестовый проект.',
            highlights: ['Alertmanager'],
            ctaLabel: 'Открыть Beta',
          },
          en: {
            eyebrow: 'Case Study',
            title: 'Beta Monitor',
            summary: 'Second sample project.',
            highlights: ['Alertmanager'],
            ctaLabel: 'View Beta',
          },
        },
      },
      {
        id: 'gamma',
        repoUrl: 'https://github.com/linue-code/gamma',
        stack: ['PostgreSQL', 'GitHub Actions'],
        copy: {
          ru: {
            eyebrow: 'Кейс',
            title: 'Gamma Backup',
            summary: 'Третий тестовый проект.',
            highlights: ['CI/CD'],
            ctaLabel: 'Открыть Gamma',
          },
          en: {
            eyebrow: 'Case Study',
            title: 'Gamma Backup',
            summary: 'Third sample project.',
            highlights: ['CI/CD'],
            ctaLabel: 'View Gamma',
          },
        },
      },
    ] as const;

    const { unmount } = renderWithLocale(
      <ProjectsSection projects={sampleProjects.slice(0, 2)} />,
    );

    const sectionTwo = screen.getByRole('region', {
      name: 'Практические кейсы',
    });
    const twoArticles = within(sectionTwo).getAllByRole('article');
    expect(twoArticles).toHaveLength(2);
    expect(twoArticles[0].parentElement).toHaveClass('grid', 'md:grid-cols-2');
    expect(twoArticles[0].parentElement).not.toHaveClass('lg:grid-cols-3');
    expect(
      within(sectionTwo).getByRole('link', { name: /открыть alpha/i }),
    ).toHaveAttribute('href', 'https://github.com/linue-code/alpha');
    expect(
      within(sectionTwo).getByRole('link', { name: /открыть beta/i }),
    ).toHaveAttribute('href', 'https://github.com/linue-code/beta');
    expect(sectionTwo.textContent ?? '').not.toMatch(/\bскоро\b|\bsoon\b/i);

    unmount();

    renderWithLocale(<ProjectsSection projects={sampleProjects} />);
    const sectionThree = screen.getByRole('region', {
      name: 'Практические кейсы',
    });
    const threeArticles = within(sectionThree).getAllByRole('article');
    expect(threeArticles).toHaveLength(3);
    expect(threeArticles[0].parentElement).toHaveClass(
      'grid',
      'md:grid-cols-2',
      'lg:grid-cols-3',
    );
  });

  it('renders nothing when project list is empty', () => {
    const { container } = renderWithLocale(<ProjectsSection projects={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('StackSection', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders exactly the 12 honest DevOps tech stack pills', () => {
    renderWithLocale(<StackSection />);

    const section = screen.getByRole('region', { name: 'Стек и инструменты' });
    expect(section).toHaveAttribute('id', 'stack');

    const pills = within(section).getAllByRole('listitem');
    expect(pills.map((el) => el.textContent)).toEqual([
      'Linux',
      'Docker',
      'Docker Compose',
      'Nginx',
      'GitHub Actions',
      'Ansible',
      'Prometheus',
      'Grafana',
      'PostgreSQL',
      'Bash',
      'Python',
      'Git',
    ]);
  });
});

describe('ContactSection and centralized CV config', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('defines centralized CV PDF paths with availability disabled by default', () => {
    expect(SITE_CONFIG.cv).toEqual({
      available: false,
      files: {
        ru: '/cv/cv-ru.pdf',
        en: '/cv/cv-en.pdf',
      },
    });
  });

  it('renders Email, Telegram, GitHub links and a disabled CV button labeled Скоро with no 404 href', () => {
    renderWithLocale(<ContactSection />, 'ru-RU');

    const section = screen.getByRole('region', { name: 'Контакты' });
    expect(section).toHaveAttribute('id', 'contact');

    expect(
      within(section).getByRole('link', { name: /contact@linue\.ru/i }),
    ).toHaveAttribute('href', 'mailto:contact@linue.ru');

    const telegramLink = within(section).getByRole('link', {
      name: /telegram/i,
    });
    expect(telegramLink).toHaveAttribute('href', 'https://t.me/quammax');
    expect(telegramLink).toHaveAttribute('target', '_blank');
    expect(telegramLink).toHaveAttribute('rel', 'noopener noreferrer');

    const githubLink = within(section).getByRole('link', { name: /github/i });
    expect(githubLink).toHaveAttribute('href', 'https://github.com/linue-code');
    expect(githubLink).toHaveAttribute('target', '_blank');
    expect(githubLink).toHaveAttribute('rel', 'noopener noreferrer');

    const cvButton = within(section).getByRole('button', {
      name: /cv.*скоро/i,
    });
    expect(cvButton).toBeDisabled();
    expect(cvButton).toHaveAttribute('aria-disabled', 'true');

    for (const link of within(section).getAllByRole('link')) {
      expect(link.getAttribute('href')).not.toMatch(/\/cv\/cv-(ru|en)\.pdf/i);
    }
  });

  it('activates locale-specific CV links in Hero and ContactSection when CV is available', () => {
    const enabledCv = {
      available: true,
      files: {
        ru: '/cv/cv-ru.pdf',
        en: '/cv/cv-en.pdf',
      },
    };

    const { unmount } = renderWithLocale(
      <>
        <Hero cv={enabledCv} />
        <ContactSection cv={enabledCv} />
      </>,
      'ru-RU',
    );

    expect(
      within(screen.getByRole('region', { name: 'Linue' })).getByRole('link', {
        name: /cv/i,
      }),
    ).toHaveAttribute('href', '/cv/cv-ru.pdf');
    expect(
      within(screen.getByRole('region', { name: 'Контакты' })).getByRole(
        'link',
        { name: /cv/i },
      ),
    ).toHaveAttribute('href', '/cv/cv-ru.pdf');

    unmount();

    renderWithLocale(
      <>
        <Hero cv={enabledCv} />
        <ContactSection cv={enabledCv} />
      </>,
      'en-US',
    );

    expect(
      within(screen.getByRole('region', { name: 'Linue' })).getByRole('link', {
        name: /cv/i,
      }),
    ).toHaveAttribute('href', '/cv/cv-en.pdf');
    expect(
      within(screen.getByRole('region', { name: 'Contact' })).getByRole('link', {
        name: /cv/i,
      }),
    ).toHaveAttribute('href', '/cv/cv-en.pdf');
  });
});

describe('Footer and App content sections integration', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders the footer note and source code link', () => {
    renderWithLocale(<Footer />, 'ru-RU');

    const footer = screen.getByRole('contentinfo');
    expect(footer).toHaveTextContent(
      'Linue · Построено без фейковых метрик и внешних CDN.',
    );

    const sourceLink = within(footer).getByRole('link', {
      name: /исходный код/i,
    });
    expect(sourceLink).toHaveAttribute(
      'href',
      'https://github.com/linue-code/portfolio',
    );
    expect(sourceLink).toHaveAttribute('target', '_blank');
    expect(sourceLink).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('wires Projects, Stack, Contact, and Footer into App and switches all copy between RU and EN', async () => {
    const user = userEvent.setup();
    vi.spyOn(window.navigator, 'language', 'get').mockReturnValue('ru-RU');

    render(<App />);

    // Russian initial state
    expect(
      screen.getByRole('region', { name: 'Практические кейсы' }),
    ).toHaveAttribute('id', 'projects');
    expect(
      screen.getByRole('region', { name: 'Стек и инструменты' }),
    ).toHaveAttribute('id', 'stack');
    expect(screen.getByRole('region', { name: 'Контакты' })).toHaveAttribute(
      'id',
      'contact',
    );
    expect(screen.getByRole('contentinfo')).toHaveTextContent(
      /без фейковых метрик/i,
    );

    // Switch to English
    await user.click(screen.getByRole('button', { name: 'EN' }));

    const projects = screen.getByRole('region', { name: 'Featured Projects' });
    expect(
      within(projects).getByRole('heading', { name: 'Reels Save' }),
    ).toBeInTheDocument();
    expect(
      within(projects).getByRole('link', { name: /view on github/i }),
    ).toHaveAttribute('href', 'https://github.com/linue-code/reels-bot');

    const stack = screen.getByRole('region', { name: 'Tech Stack' });
    expect(within(stack).getAllByRole('listitem')).toHaveLength(12);

    const contact = screen.getByRole('region', { name: 'Contact' });
    expect(
      within(contact).getByRole('link', { name: /contact@linue\.ru/i }),
    ).toHaveAttribute('href', 'mailto:contact@linue.ru');
    expect(
      within(contact).getByRole('link', { name: /telegram/i }),
    ).toHaveAttribute('href', 'https://t.me/quammax');
    expect(
      within(contact).getByRole('link', { name: /github/i }),
    ).toHaveAttribute('href', 'https://github.com/linue-code');
    expect(
      within(contact).getByRole('button', { name: /cv.*soon/i }),
    ).toHaveAttribute('aria-disabled', 'true');

    const footer = screen.getByRole('contentinfo');
    expect(footer).toHaveTextContent(/built without fake metrics/i);
    expect(
      within(footer).getByRole('link', { name: /source code/i }),
    ).toHaveAttribute('href', 'https://github.com/linue-code/portfolio');
  });
});
