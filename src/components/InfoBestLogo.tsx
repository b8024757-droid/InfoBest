import React from 'react';

interface InfoBestLogoProps {
  onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
}

export function InfoBestLogo({ onClick }: InfoBestLogoProps) {
  return (
    <a
      href="/"
      onClick={onClick}
      className="inline-flex items-center gap-gutter-sm group focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary rounded-sm shrink-0"
    >
      <span className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container border border-light-outline-variant dark:border-dark-outline-variant">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M4 5.5C4 4.67157 4.67157 4 5.5 4H11V19.5C11 19.5 8.5 18.5 5.5 18.5C4.67157 18.5 4 17.8284 4 17V5.5Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M20 5.5C20 4.67157 19.3284 4 18.5 4H13V19.5C13 19.5 15.5 18.5 18.5 18.5C19.3284 18.5 20 17.8284 20 17V5.5Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M15.5 4V10.5L17.25 9.25L19 10.5V4" fill="currentColor" />
        </svg>
      </span>
      <span className="flex flex-col">
        <span className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface leading-none whitespace-nowrap">
          InfoBest
        </span>
      </span>
    </a>
  );
}
