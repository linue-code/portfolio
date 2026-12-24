import type { ReactNode } from 'react';
import { Moon, Sun } from 'lucide-react';
import avatarImg from '../assets/avatar.jpg';
import { SITE_CONFIG } from '../config/site';
import { SUPPORTED_LOCALES } from '../i18n/messages';
import { useLocale } from '../i18n/useLocale';
import { useTheme } from '../theme/useTheme';

export interface HeaderProps {
  statusSlot?: ReactNode;
}

export function Header({ statusSlot }: HeaderProps) {
  const { locale, setLocale, messages } = useLocale();
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <header className="sticky top-0 z-40 px-gutter-md md:px-page-margin pt-gutter-md">
      <nav
        aria-label={messages.header.navLabel}
        className="max-w-6xl mx-auto rounded-xl md:rounded-full liquid-glass-pill border border-glass-specular/80 dark:border-dark-glass-specular/25 px-gutter-md py-gutter-sm flex flex-wrap md:flex-nowrap items-center justify-between gap-gutter-sm md:gap-gutter-md"
      >
        <a
          href="#top"
          className="flex items-center gap-gutter-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary rounded-full pr-gutter-sm shrink-0"
        >
          <img
            src={avatarImg}
            alt={SITE_CONFIG.name}
            width={36}
            height={36}
            className="w-9 h-9 rounded-full object-cover border border-glass-specular dark:border-dark-glass-specular/40"
          />
          <div className="flex flex-col leading-tight">
            <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
              {SITE_CONFIG.name}
            </span>
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {messages.header.roleShort}
            </span>
          </div>
        </a>

        <div className="md:order-3 flex flex-wrap md:flex-nowrap items-center justify-center md:justify-end gap-gutter-xs sm:gap-gutter-sm md:shrink-0 max-w-full">
          <div
            role="group"
            aria-label={messages.header.languageSwitcherLabel}
            className="inline-flex items-center rounded-full liquid-glass-inner border border-glass-specular/70 dark:border-dark-glass-specular/25 p-0.5 shrink-0"
          >
            {SUPPORTED_LOCALES.map((option) => {
              const isActive = locale === option;
              return (
                <button
                  key={option}
                  type="button"
                  lang={option}
                  aria-pressed={isActive}
                  onClick={() => setLocale(option)}
                  className={`rounded-full px-gutter-sm py-0.5 font-label text-label-sm transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary ${
                    isActive
                      ? 'bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary shadow-sm'
                      : 'text-light-on-surface-variant hover:text-light-primary dark:text-dark-on-surface-variant dark:hover:text-dark-primary'
                  }`}
                >
                  {messages.header.languageOptions[option]}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            aria-label={
              isDark
                ? messages.header.themeToggle.toLight
                : messages.header.themeToggle.toDark
            }
            aria-pressed={isDark}
            onClick={toggleTheme}
            className="inline-flex items-center justify-center w-8 h-8 rounded-full liquid-glass-inner border border-glass-specular/70 dark:border-dark-glass-specular/25 text-light-on-surface-variant hover:text-light-primary dark:text-dark-on-surface-variant dark:hover:text-dark-primary transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary shrink-0"
          >
            {isDark ? (
              <Sun className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
          </button>

          <div
            role="status"
            aria-live="polite"
            className="inline-flex items-center gap-gutter-xs rounded-full bg-light-surface-container/75 border border-glass-specular/70 text-light-on-surface-variant dark:bg-dark-surface-container/80 dark:border-dark-glass-specular/20 dark:text-dark-on-surface-variant px-gutter-md py-gutter-xs shrink-0"
          >
            {statusSlot ?? (
              <>
                <span
                  className="w-2 h-2 rounded-full bg-light-outline dark:bg-dark-outline"
                  aria-hidden="true"
                />
                <span className="font-label text-label-sm">
                  <span className="hidden sm:inline">
                    {messages.header.statusPrefix}
                  </span>
                  {messages.header.statusWaiting}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="w-full md:w-auto md:order-2 flex items-center justify-center gap-gutter-md lg:gap-gutter-lg pt-gutter-xs md:pt-0 border-t border-glass-specular/50 dark:border-dark-glass-specular/20 md:border-t-0 flex-wrap">
          {SITE_CONFIG.navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="font-label text-label-md md:text-label-lg text-light-on-surface-variant hover:text-light-primary dark:text-dark-on-surface-variant dark:hover:text-dark-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary rounded-full px-gutter-xs py-0.5 transition-colors duration-state-change ease-state-change whitespace-nowrap"
            >
              {messages.header.nav[item.key]}
            </a>
          ))}
        </div>
      </nav>
    </header>
  );
}
