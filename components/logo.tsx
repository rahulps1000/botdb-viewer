const WIDTH_PER_HEIGHT = 298 / 64;

/** CSS picks the right file, so the wrong one never shows while the page loads. */
export function Logo({ alt, height, className }: { alt: string; height: number; className?: string }) {
  const size = { height, width: Math.round(height * WIDTH_PER_HEIGHT) };
  return (
    <span className={className}>
      {/* eslint-disable @next/next/no-img-element -- small SVGs gain nothing from image optimization */}
      <img src="/logo/logo-light-theme.svg" alt={alt} {...size} className="dark:hidden" />
      <img src="/logo/logo-dark-theme.svg" alt={alt} {...size} className="hidden dark:block" />
      {/* eslint-enable @next/next/no-img-element */}
    </span>
  );
}
