// The stack section of a specialist's agent file, or implementer-ivan's general notes section, and its hash
// (research R11, R13). One module for the router (route.json profile_section) and, later, the scorecard (amendment
// windows), so both hash the same bytes:
//   profileSection(text)  the section from its heading line ("## Stack: ..." or "## General notes") up to the line
//                         before the next top-level "## " heading or the shared-contract begin marker, or to the end
//                         of the file; null when the file has no such section
//   sectionHash(text)     "sha256:" + hex of those bytes (UTF-8), or null
// Node built-ins only.
import { createHash } from 'node:crypto';

// The same lines as /^## (?:Stack: .*|General notes)\s*$/ without its backtracking: after "Stack: ", any run of
// characters that are not line terminators, then optionally one line terminator followed by whitespace only.
const SECTION_HEADING = /^## (?:Stack: [^\n\r\u2028\u2029]*(?:[\n\r\u2028\u2029]\s*)?|General notes\s*)$/;
const BEGIN_MARKER = '<!-- shared-contract:begin -->';

export function profileSection(text) {
  const lines = String(text).split(/(?<=\n)/);
  const start = lines.findIndex((l) => SECTION_HEADING.test(l.replace(/\n$/, '')));
  if (start < 0) return null;
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    const l = lines[i].replace(/\n$/, '');
    if (l.startsWith('## ') || l.trim() === BEGIN_MARKER) {
      end = i;
      break;
    }
  }
  return lines.slice(start, end).join('');
}

export function sectionHash(text) {
  const section = profileSection(text);
  return section === null ? null : `sha256:${createHash('sha256').update(section, 'utf8').digest('hex')}`;
}
