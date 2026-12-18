// Translate text only. Preserve links, source code, form values and navigation keys.
(function () {
  const language = new URL(location.href).searchParams.get("lang");
  const lang = language === "fr" || language === "ro" ? language : "en";
  const copy = window.lessonCopy[lang] || {};
  const t = value => {
    const key = value.trim().replace(/\s+/g, " ");
    if (typeof copy[key] !== "string") return value;
    return value.replace(value.trim(), () => copy[key]);
  };
  function localize(root) {
    if (lang === "en") return;
    const nodes = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (nodes.nextNode()) {
      const node = nodes.currentNode;
      if (!node.parentElement.closest("script, style, pre, code, textarea")) node.data = t(node.data);
    }
    for (const el of root.querySelectorAll("[aria-label],[title],[placeholder],[alt]")) {
      for (const attr of ["aria-label","title","placeholder","alt"]) {
        if (el.hasAttribute(attr)) el.setAttribute(attr, t(el.getAttribute(attr)));
      }
    }
  }
  document.documentElement.lang = lang;
  localize(document.documentElement);
  const nav = document.createElement("nav");
  nav.setAttribute("aria-label", ({ en: "Language", fr: "Langue", ro: "Limbă" })[lang]);
  nav.style.cssText = "display:flex;justify-content:center;gap:8px;padding:8px;font:600 14px system-ui;position:relative;z-index:3";
  for (const code of ["en","fr","ro"]) {
    const link = document.createElement("a");
    const target = new URL(location.href);
    target.searchParams.set("lang",code);
    link.href = target.href;
    link.hreflang = code;
    link.textContent = code.toUpperCase();
    link.style.cssText = "padding:5px 10px;color:inherit;border-radius:6px";
    link.onclick = () => { target.hash = location.hash; link.href = target.href; };
    if (code === lang) {
      link.setAttribute("aria-current","page");
      link.style.outline = "1px solid currentColor";
    }
    nav.append(link);
  }
  document.body.prepend(nav);
  window.lessonLanguage = { lang, t, localize, nav };
})();

for (const link of document.querySelectorAll('a[href="./"]')) {
  if (document.documentElement.lang !== 'en') link.href = '../' + document.documentElement.lang + '/academy/';
}
for (const sheet of document.querySelectorAll(".sheet")) {
  sheet.dataset.search = sheet.textContent.toLowerCase();
}
