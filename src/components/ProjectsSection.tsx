import { ArrowUpRight, CheckCircle2, Github } from 'lucide-react';
import {
  PROJECTS,
  type ProjectCopy,
  type ProjectEntry,
} from '../config/projects';
import type { Locale, Messages } from '../i18n/messages';
import { useLocale } from '../i18n/useLocale';

export interface ProjectsSectionProps {
  projects?: readonly ProjectEntry[];
}

function resolveProjectCopy(
  project: ProjectEntry,
  locale: Locale,
  messages: Messages,
): ProjectCopy {
  if (project.copyKey) {
    return messages.projects[project.copyKey];
  }
  return project.copy[locale];
}

export function ProjectsSection({ projects = PROJECTS }: ProjectsSectionProps) {
  const { locale, messages } = useLocale();

  if (projects.length === 0) {
    return null;
  }

  const isSingleHero = projects.length === 1;
  const gridClassName =
    projects.length >= 3
      ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg'
      : 'grid grid-cols-1 md:grid-cols-2 gap-gutter-lg';

  return (
    <section
      id="projects"
      aria-labelledby="projects-title"
      className="scroll-mt-24 flex flex-col gap-gutter-lg"
    >
      <div className="flex flex-col gap-gutter-xs">
        <h2
          id="projects-title"
          className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface"
        >
          {messages.projects.sectionTitle}
        </h2>
        <p className="font-body text-body-lg text-light-on-surface-variant max-w-2xl">
          {messages.projects.sectionSubtitle}
        </p>
      </div>

      {isSingleHero ? (
        (() => {
          const project = projects[0];
          const copy = resolveProjectCopy(project, locale, messages);
          return (
            <article className="rounded-2xl liquid-glass border border-glass-specular/85 p-gutter-lg md:p-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg lg:gap-gutter-xl items-start">
              <div className="lg:col-span-6 flex flex-col gap-gutter-md">
                <span className="self-start inline-flex items-center rounded-full liquid-glass-inner border border-glass-specular/75 px-gutter-md py-gutter-xs font-label text-label-sm text-light-primary">
                  {copy.eyebrow}
                </span>

                <h3 className="font-headline text-headline-md md:text-headline-lg text-light-on-surface">
                  {copy.title}
                </h3>

                <p className="font-body text-body-lg text-light-on-surface-variant">
                  {copy.summary}
                </p>

                <ul className="flex flex-wrap gap-gutter-sm pt-gutter-xs">
                  {project.stack.map((tech) => (
                    <li
                      key={tech}
                      className="rounded-full liquid-glass-inner border border-glass-specular/75 px-gutter-md py-gutter-xs font-mono text-mono-sm text-light-on-surface"
                    >
                      {tech}
                    </li>
                  ))}
                </ul>

                <div className="pt-gutter-sm">
                  <a
                    href={project.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-gutter-sm rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-3 font-label text-label-lg hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors duration-state-change ease-state-change shadow-sm"
                  >
                    <Github className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{copy.ctaLabel}</span>
                    <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </a>
                </div>
              </div>

              <div className="lg:col-span-6 rounded-xl liquid-glass-inner border border-glass-specular/75 p-gutter-lg">
                <ul className="flex flex-col gap-gutter-sm">
                  {copy.highlights.map((highlight) => (
                    <li
                      key={highlight}
                      className="flex items-start gap-gutter-sm font-body text-body-md text-light-on-surface"
                    >
                      <CheckCircle2
                        className="w-4 h-4 shrink-0 text-light-primary mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{highlight}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          );
        })()
      ) : (
        <div className={gridClassName}>
          {projects.map((project) => {
            const copy = resolveProjectCopy(project, locale, messages);
            return (
              <article
                key={project.id}
                className="rounded-2xl liquid-glass border border-glass-specular/85 p-gutter-lg flex flex-col justify-between gap-gutter-md h-full"
              >
                <div className="flex flex-col gap-gutter-md">
                  <span className="self-start inline-flex items-center rounded-full liquid-glass-inner border border-glass-specular/75 px-gutter-md py-gutter-xs font-label text-label-sm text-light-primary">
                    {copy.eyebrow}
                  </span>

                  <h3 className="font-headline text-headline-md text-light-on-surface">
                    {copy.title}
                  </h3>

                  <p className="font-body text-body-md text-light-on-surface-variant">
                    {copy.summary}
                  </p>

                  <ul className="flex flex-wrap gap-gutter-sm">
                    {project.stack.map((tech) => (
                      <li
                        key={tech}
                        className="rounded-full liquid-glass-inner border border-glass-specular/75 px-gutter-md py-gutter-xs font-mono text-mono-sm text-light-on-surface"
                      >
                        {tech}
                      </li>
                    ))}
                  </ul>

                  <ul className="flex flex-col gap-gutter-xs pt-gutter-xs">
                    {copy.highlights.map((highlight) => (
                      <li
                        key={highlight}
                        className="flex items-start gap-gutter-sm font-body text-body-md text-light-on-surface"
                      >
                        <CheckCircle2
                          className="w-4 h-4 shrink-0 text-light-primary mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{highlight}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-gutter-sm">
                  <a
                    href={project.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-gutter-sm rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-3 font-label text-label-lg hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors duration-state-change ease-state-change shadow-sm"
                  >
                    <Github className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{copy.ctaLabel}</span>
                    <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
