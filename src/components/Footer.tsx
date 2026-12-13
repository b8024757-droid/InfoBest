export function Footer() {
  return (
    <footer className="border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container">
      <div className="max-w-6xl mx-auto px-gutter-md sm:px-page-margin py-gutter-lg flex flex-col sm:flex-row items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-sm">
          <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
            InfoBest
          </span>
          <span
            className="text-light-on-surface-variant dark:text-dark-on-surface-variant"
            aria-hidden="true"
          >
            ·
          </span>
          <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Knowledge at your fingertips.
          </span>
        </div>
        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-center sm:text-right">
          Articles and images retrieved directly from{' '}
          <a
            href="https://en.wikipedia.org"
            target="_blank"
            rel="noopener noreferrer"
            className="text-light-primary dark:text-dark-primary hover:underline"
          >
            Wikipedia
          </a>{' '}
          under CC BY-SA 4.0.
        </p>
      </div>
    </footer>
  );
}
