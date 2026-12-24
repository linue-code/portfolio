import { TECH_STACK } from '../config/stack';
import { useLocale } from '../i18n/useLocale';

export function StackSection() {
  const { messages } = useLocale();

  return (
    <section
      id="stack"
      aria-labelledby="stack-title"
      className="scroll-mt-24 flex flex-col gap-gutter-lg"
    >
      <div className="flex flex-col gap-gutter-xs">
        <h2
          id="stack-title"
          className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface"
        >
          {messages.stack.sectionTitle}
        </h2>
        <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-2xl">
          {messages.stack.sectionSubtitle}
        </p>
      </div>

      <div className="rounded-2xl liquid-glass border border-glass-specular/85 dark:border-dark-glass-specular/25 p-gutter-lg md:p-gutter-xl">
        <ul className="flex flex-wrap gap-gutter-sm sm:gap-gutter-md">
          {TECH_STACK.map((item) => (
            <li
              key={item}
              className="rounded-full liquid-glass-inner border border-glass-specular/80 dark:border-dark-glass-specular/25 px-gutter-lg py-gutter-sm font-label text-label-lg text-light-on-surface dark:text-dark-on-surface"
            >
              {item}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
