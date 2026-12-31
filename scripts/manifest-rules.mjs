// The manifest gate's two event rules (029 research R12), as pure functions with no top-level side effects (no file or
// process access, no module-level state), so `scripts/check-manifest.test.mjs` can import them; `check-manifest.mjs`
// runs the gate itself and calls these.
//  - eventPrefixProblem: the prefix rule for a declared element event (`sk-` or `studio-`).
//  - scanDispatches: the literal-dispatch rule. Every dispatchEvent reference (property, string element access, bare
//    identifier, bind/call alias) must be the direct callee of X.dispatchEvent(new CustomEvent('<literal>', ...)).
import ts from 'typescript';

/**
 * The problem of an element event's name, or `null` when the name is allowed: it starts with `sk-` or, for the Studio
 * elements and their 030 intents, `studio-` (constitution VI; 029 research R12).
 */
export function eventPrefixProblem(elementName, eventName) {
  return /^(sk|studio)-/.test(eventName) ? null : `${elementName}: event '${eventName}' must start with 'sk-' or 'studio-'`;
}

const isDispatchName = (n) => ts.isIdentifier(n) && n.text === 'dispatchEvent';
const isStringLit = (n) => n !== undefined && (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n));

/**
 * Scans one source text. Returns `{ names, problems }`: the literal CustomEvent names dispatched directly, each with
 * its `file:line`, and the literal-dispatch problems (a non-literal name, a dispatchEvent reference that is not the
 * direct callee, `new Event`, a CustomEvent used any other way).
 */
export function scanDispatches(file, sourceText) {
  const names = [];
  const problems = [];
  const sf = ts.createSourceFile(file, sourceText, ts.ScriptTarget.Latest, true);
  const where = (node) => `${file}:${sf.getLineAndCharacterOfPosition(node.getStart()).line + 1}`;
  const unwrap = (n) => {
    let cur = n;
    while (cur && (ts.isParenthesizedExpression(cur) || ts.isAsExpression(cur) || ts.isNonNullExpression(cur) || ts.isSatisfiesExpression(cur) || ts.isTypeAssertionExpression(cur))) cur = cur.expression;
    return cur;
  };
  const allowedRefs = new Set(); // dispatchEvent names that are direct callees
  const allowedNews = new Set(); // CustomEvent constructions passed directly to such a call
  const visit = (node) => {
    if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && isDispatchName(node.expression.name)) {
      const arg = node.arguments.length === 1 ? unwrap(node.arguments[0]) : undefined;
      const callee = arg !== undefined && ts.isNewExpression(arg) ? unwrap(arg.expression) : undefined;
      if (callee !== undefined && ts.isIdentifier(callee) && callee.text === 'CustomEvent' && isStringLit(arg.arguments?.[0])) {
        allowedRefs.add(node.expression.name);
        allowedNews.add(arg);
        names.push({ name: arg.arguments[0].text, at: where(arg) });
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  const visitRefs = (node) => {
    const stringAccess = ts.isElementAccessExpression(node) && isStringLit(node.argumentExpression) && node.argumentExpression.text === 'dispatchEvent';
    if ((isDispatchName(node) && !allowedRefs.has(node)) || stringAccess) {
      problems.push(`${where(node)}: dispatchEvent must only be called as X.dispatchEvent(new CustomEvent('<string literal>', ...))`);
    }
    if (ts.isNewExpression(node)) {
      const callee = unwrap(node.expression);
      if (ts.isIdentifier(callee) && callee.text === 'Event') problems.push(`${where(node)}: new Event is forbidden; use a directly dispatched new CustomEvent('<literal>')`);
      if (ts.isIdentifier(callee) && callee.text === 'CustomEvent' && !allowedNews.has(node)) {
        problems.push(`${where(node)}: new CustomEvent must be passed directly to X.dispatchEvent(...) with a string literal name`);
      }
    } else if (ts.isIdentifier(node) && node.text === 'CustomEvent' && !ts.isTypeReferenceNode(node.parent) && !ts.isExpressionWithTypeArguments(node.parent)) {
      const parentNew = ts.isNewExpression(node.parent) || ts.isParenthesizedExpression(node.parent) || ts.isAsExpression(node.parent) || ts.isNonNullExpression(node.parent);
      if (!parentNew) problems.push(`${where(node)}: CustomEvent may only be used as new CustomEvent('<literal>') passed directly to dispatchEvent`);
    }
    ts.forEachChild(node, visitRefs);
  };
  visitRefs(sf);
  return { names, problems };
}
