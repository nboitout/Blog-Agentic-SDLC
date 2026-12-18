// Retain the slide structure, source code and diagrams when switching languages.
(function () {
  const keys = window.lessonCopy;
  const entries = [];
  const nodes = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (nodes.nextNode()) {
    const node = nodes.currentNode;
    if (node.parentElement.closest('script,style,pre,code,.controls')) continue;
    const key = node.data.trim().replace(/\s+/g, ' ');
    if (keys.fr[key] || keys.ro[key]) entries.push({ node, key, original: node.data });
  }
  const title = document.title;
  window.academyDeckLocales = {};
  for (const code of ['fr','ro']) {
    window.academyDeckLocales[code] = { title: keys[code][title] || title, content: {} };
  }
  window.translateSlideText = function (code) {
    for (const {node, key, original} of entries) {
      const replacement = keys[code]?.[key];
      node.data = replacement ? original.replace(original.trim(), () => replacement) : original;
    }
  };
})();
