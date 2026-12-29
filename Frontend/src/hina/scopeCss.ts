// Puts a rule under Sensei's own element, so nothing reaches Hina's pages.
export function scope(selector: string, root = "#sensei-root") {
  const page = /^(html|body|:root)(?![\w-])/;
  return page.test(selector) ? selector.replace(page, root) : `${root} ${selector}`;
}
