/**
 * The URL the link navigates to: `href` resolved against `baseURI`, or null when `href` is null, does not parse, or
 * resolves to a protocol other than `http:`, `https:` or `documentProtocol`.
 */
export declare function navigationTarget(href: string | null, baseURI: string, documentProtocol: string): string | null;
