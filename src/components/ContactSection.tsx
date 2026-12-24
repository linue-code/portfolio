import { ArrowUpRight, FileText, Github, Mail, Send } from 'lucide-react';
import { SITE_CONFIG, type CvConfig } from '../config/site';
import { useLocale } from '../i18n/useLocale';

export interface ContactSectionProps {
  cv?: CvConfig;
}

export function ContactSection({ cv = SITE_CONFIG.cv }: ContactSectionProps) {
  const { locale, messages } = useLocale();

  const contactLinks = [
    {
      key: 'email',
      title: messages.contact.emailTitle,
      description: messages.contact.emailDescription,
      value: SITE_CONFIG.email,
      href: `mailto:${SITE_CONFIG.email}`,
      external: false,
      Icon: Mail,
    },
    {
      key: 'telegram',
      title: messages.contact.telegramTitle,
      description: messages.contact.telegramDescription,
      value: '@quammax',
      href: SITE_CONFIG.telegramUrl,
      external: true,
      Icon: Send,
    },
    {
      key: 'github',
      title: messages.contact.githubTitle,
      description: messages.contact.githubDescription,
      value: 'linue-code',
      href: SITE_CONFIG.githubUrl,
      external: true,
      Icon: Github,
    },
  ] as const;

  return (
    <section
      id="contact"
      aria-labelledby="contact-title"
      className="scroll-mt-24 flex flex-col gap-gutter-lg"
    >
      <div className="flex flex-col gap-gutter-xs">
        <h2
          id="contact-title"
          className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface"
        >
          {messages.contact.sectionTitle}
        </h2>
        <p className="font-body text-body-lg text-light-on-surface-variant max-w-2xl">
          {messages.contact.sectionSubtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        {contactLinks.map(
          ({ key, title, description, value, href, external, Icon }) => (
            <a
              key={key}
              href={href}
              {...(external
                ? { target: '_blank', rel: 'noopener noreferrer' }
                : {})}
              className="group rounded-2xl liquid-glass border border-glass-specular/85 p-gutter-lg flex flex-col justify-between gap-gutter-md hover:border-light-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors duration-state-change ease-state-change"
            >
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl liquid-glass-inner border border-glass-specular/75 text-light-primary">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </span>
                  {external && (
                    <ArrowUpRight
                      className="w-4 h-4 text-light-on-surface-variant group-hover:text-light-primary transition-colors duration-state-change ease-state-change"
                      aria-hidden="true"
                    />
                  )}
                </div>

                <h3 className="font-title text-title-md text-light-on-surface">
                  {title}
                </h3>

                <p className="font-body text-body-md text-light-on-surface-variant">
                  {description}
                </p>
              </div>

              <span className="font-mono text-mono-sm text-light-primary break-all">
                {value}
              </span>
            </a>
          ),
        )}

        {cv.available ? (
          <a
            href={cv.files[locale]}
            target="_blank"
            rel="noopener noreferrer"
            className="group rounded-2xl liquid-glass border border-glass-specular/85 p-gutter-lg flex flex-col justify-between gap-gutter-md hover:border-light-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors duration-state-change ease-state-change"
          >
            <div className="flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl liquid-glass-inner border border-glass-specular/75 text-light-primary">
                  <FileText className="w-5 h-5" aria-hidden="true" />
                </span>
                <ArrowUpRight
                  className="w-4 h-4 text-light-on-surface-variant group-hover:text-light-primary transition-colors duration-state-change ease-state-change"
                  aria-hidden="true"
                />
              </div>

              <h3 className="font-title text-title-md text-light-on-surface">
                {messages.contact.cvTitle}
              </h3>

              <p className="font-body text-body-md text-light-on-surface-variant">
                {messages.contact.cvDescription}
              </p>
            </div>

            <span className="font-mono text-mono-sm text-light-primary break-all">
              {cv.files[locale]}
            </span>
          </a>
        ) : (
          <button
            type="button"
            disabled
            aria-disabled="true"
            className="text-left rounded-2xl liquid-glass-inner border border-glass-specular/60 p-gutter-lg flex flex-col justify-between gap-gutter-md opacity-75 cursor-not-allowed"
          >
            <div className="flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-light-surface-container/80 border border-glass-specular/60 text-light-on-surface-variant">
                  <FileText className="w-5 h-5" aria-hidden="true" />
                </span>
                <span className="rounded-full bg-light-surface-container/90 px-gutter-sm py-0.5 font-label text-label-sm text-light-on-surface-variant">
                  {messages.contact.cvSoon}
                </span>
              </div>

              <h3 className="font-title text-title-md text-light-on-surface">
                {messages.contact.cvTitle}
              </h3>

              <p className="font-body text-body-md text-light-on-surface-variant">
                {messages.contact.cvDescription}
              </p>
            </div>

            <span className="font-label text-label-sm text-light-on-surface-variant">
              PDF
            </span>
          </button>
        )}
      </div>
    </section>
  );
}
