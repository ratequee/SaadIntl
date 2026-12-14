/* eslint-disable @next/next/no-img-element -- also printed on documents */

/*
 * SAAD International logo (round "SD" mark), used in the system's sidebar, sign-in page
 * and printed documents. `mark` is kept for call sites that used the compact variant.
 */
export function BrandLogo({ className, title }: { className?: string; title?: string; mark?: boolean }) {
  return <img className={className} src="/brand/logo-sd-256.png" alt={title ?? ""} aria-hidden={title ? undefined : true} />;
}
