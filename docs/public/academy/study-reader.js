/* Mobile enhancement of the original reference sheets. The existing checkboxes
   remain the source of truth, including their per-tier localStorage handlers. */
(function () {
  'use strict';

  var lang = document.documentElement.lang;
  function local(en, fr, ro) { return lang === 'fr' ? fr : lang === 'ro' ? ro : en; }
  var media = window.matchMedia('(max-width: 760px)');
  var domains = Array.from(document.querySelectorAll('.domain')).map(function (section) {
    return {
      id: section.id,
      title: section.querySelector('h2').textContent,
      description: section.querySelector('.domain-heading p').textContent,
      topics: Array.from(section.querySelectorAll('.sheet')).map(function (sheet) {
        return {
          code: sheet.dataset.code,
          title: sheet.querySelector('.sheet-title').textContent,
          sheet: sheet,
          checkbox: sheet.querySelector('input[type="checkbox"]'),
          search: sheet.textContent.toLowerCase(),
          domain: section.id,
          parent: sheet.parentNode,
          next: sheet.nextSibling
        };
      })
    };
  });
  if (!domains.length) return;
  var topics = domains.flatMap(function (domain) { return domain.topics; });
  var tier = /associate/i.test(location.pathname) ? 'Associate' : /developer/i.test(location.pathname) ? 'Developer' : 'Architect';
  var lastKey = 'academy-study-reader-last:' + location.pathname;
  var currentTopic = null;
  var route = { kind: 'overview' };

  function element(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function button(text, action, className) {
    var node = element('button', className || 'reader-button', text);
    node.type = 'button';
    node.addEventListener('click', action);
    return node;
  }
  function reviewed(topic) { return topic.checkbox.checked; }
  function count(items) { return items.filter(reviewed).length; }
  function domainFor(topic) { return domains.find(function (domain) { return domain.id === topic.domain; }); }
  function readRoute() {
    var hash;
    try { hash = decodeURIComponent(location.hash.slice(1)); } catch (_) { hash = ''; }
    var topic = topics.find(function (item) { return 's-' + item.code === hash; });
    if (topic) return { kind: 'topic', topic: topic };
    var domain = domains.find(function (item) { return item.id === hash; });
    if (domain) return { kind: 'domain', domain: domain };
    if (hash.startsWith('search=')) return { kind: 'search', query: hash.slice(7) };
    return { kind: 'overview' };
  }
  function navigate(hash) {
    history.pushState(null, '', location.pathname + location.search + (hash ? '#' + hash : ''));
    render(true);
  }
  function openTopic(topic) { navigate('s-' + topic.code); }
  function restoreTopic() {
    if (!currentTopic) return;
    currentTopic.parent.insertBefore(currentTopic.sheet, currentTopic.next);
    currentTopic = null;
  }

  var reader = element('main', 'study-reader');
  reader.hidden = true;
  var header = element('nav', 'reader-header');
  header.setAttribute('aria-label', local("Study map navigation", "Navigation dans le plan de révision", "Navigare în planul de studiu"));
  var academy = element('a', '', local("← Academy", "← Académie", "← Academia"));
  academy.href = lang === 'en' ? './' : '../' + lang + '/academy/';
  var back = button(local("← All domains", "← Tous les domaines", "← Toate domeniile"), function () {
    navigate(route.kind === 'topic' ? route.topic.domain : '');
  }, 'reader-back');
  header.append(academy, back);
  var content = element('div', 'reader-content');
  var title = element('h1', 'reader-title');
  title.tabIndex = -1;
  var subtitle = element('p', 'reader-subtitle');
  var overview = element('section', 'reader-overview');
  var progressText = element('p', 'reader-progress-text');
  var progress = element('progress', 'reader-progress');
  progress.max = topics.length;
  progress.setAttribute('aria-label', local("Topics reviewed", "Sujets révisés", "Subiecte recapitulate"));
  var searchLabel = element('label', 'reader-search-label', local("Search all topics", "Rechercher dans tous les sujets", "Caută în toate subiectele"));
  var search = element('input', 'reader-search');
  search.id = 'reader-search';
  search.type = 'search';
  search.placeholder = local("Search topics, tools, or concepts", "Rechercher un sujet, un outil ou un concept", "Caută subiecte, instrumente sau concepte");
  searchLabel.htmlFor = search.id;
  var continueButton = button(local("Continue reviewing →", "Poursuivre les révisions →", "Continuă recapitularea →"), function () {
    var last;
    try { last = localStorage.getItem(lastKey); } catch (_) {}
    var candidate = topics.find(function (topic) { return topic.code === last && !reviewed(topic); });
    openTopic(candidate || topics.find(function (topic) { return !reviewed(topic); }) || topics[0]);
  }, 'reader-button reader-primary reader-continue');
  var settings = element('details', 'reader-settings');
  settings.append(element('summary', '', local("About & settings", "À propos et paramètres", "Despre și setări")));
  var explanation = document.querySelector('.legend');
  if (explanation) settings.append(element('p', '', explanation.textContent.trim()));
  settings.append(element('p', '', local("Review marks are saved in this browser. You can mark or unmark any topic.", "Votre progression est enregistrée dans ce navigateur. Cochez ou décochez les sujets à votre convenance.", "Progresul este salvat în acest browser. Poți bifa sau debifa orice subiect.")));
  settings.append(button(local("Reset this map’s progress", "Réinitialiser la progression", "Resetează progresul"), function () {
    if (!window.confirm(local("Reset all review marks for this study map? This cannot be undone.", "Effacer définitivement toutes les marques de révision de ce plan ?", "Ștergi definitiv toate marcajele de recapitulare din acest plan?"))) return;
    document.getElementById('resetBtn').click();
    updateProgress();
    renderList();
  }, 'reader-button reader-reset'));
  overview.append(progressText, progress, searchLabel, search, continueButton, settings);

  var listHeading = element('h2', 'reader-list-heading');
  var resultStatus = element('p', 'reader-result-status');
  resultStatus.setAttribute('role', 'status');
  var list = element('div', 'reader-list');
  var topicPane = element('div', 'reader-topic');
  var topicActions = element('div', 'reader-topic-actions');
  var reviewButton = button(local("Mark as reviewed", "Marquer comme révisé", "Marchează ca recapitulat"), function () {
    route.topic.checkbox.click();
    updateProgress();
  }, 'reader-button reader-primary reader-review');
  var pageNav = element('nav', 'reader-topic-nav');
  pageNav.setAttribute('aria-label', local("Topic navigation", "Navigation entre les sujets", "Navigare între subiecte"));
  var previous = button(local("← Previous topic", "← Sujet précédent", "← Subiectul precedent"), function () {
    openTopic(topics[topics.indexOf(route.topic) - 1]);
  });
  var next = button(local("Next topic →", "Sujet suivant →", "Următorul subiect →"), function () {
    var index = topics.indexOf(route.topic);
    if (index < topics.length - 1) openTopic(topics[index + 1]);
    else navigate('');
  });
  pageNav.append(previous, next);
  topicActions.append(reviewButton, pageNav);
  content.append(title, subtitle, overview, listHeading, resultStatus, list, topicPane, topicActions);
  reader.append(header, content);
  document.body.append(reader);

  function updateProgress() {
    var total = count(topics);
    progressText.textContent = total + local(" of ", " sur ", " din ") + topics.length + local(" topics reviewed", " sujets révisés", " subiecte recapitulate");
    progress.value = total;
    continueButton.textContent = total === topics.length ? local("Review again →", "Réviser à nouveau →", "Reia recapitularea →") : local("Continue reviewing →", "Poursuivre les révisions →", "Continuă recapitularea →");
    if (route.kind === 'topic') {
      var done = reviewed(route.topic);
      reviewButton.textContent = done ? local("✓ Reviewed — mark as unreviewed", "✓ Révisé · annuler", "✓ Recapitulat · anulează") : local("Mark as reviewed", "Marquer comme révisé", "Marchează ca recapitulat");
      reviewButton.setAttribute('aria-pressed', String(done));
    }
  }
  function row(titleText, detail, hash, done) {
    var link = element('a', 'reader-row');
    link.href = '#' + hash;
    var words = element('span', 'reader-row-words');
    words.append(element('strong', '', titleText), element('span', 'reader-row-detail', detail));
    var arrow = element('span', 'reader-row-arrow', '→');
    arrow.setAttribute('aria-hidden', 'true');
    link.append(words, arrow);
    if (done) link.classList.add('is-reviewed');
    link.addEventListener('click', function (event) {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      navigate(hash);
    });
    return link;
  }
  function renderList() {
    list.replaceChildren();
    resultStatus.textContent = '';
    if (route.kind === 'topic') return;
    if (route.kind === 'overview') {
      listHeading.textContent = local("Domains", "Domaines", "Domenii");
      domains.forEach(function (domain) {
        list.append(row(domain.title, count(domain.topics) + ' / ' + domain.topics.length + local(" reviewed", " révisés", " recapitulate"), domain.id));
      });
      return;
    }
    var matches = route.kind === 'domain' ? route.domain.topics : topics.filter(function (topic) {
      var terms = route.query.toLowerCase().trim().split(/\s+/);
      var text = topic.search + ' ' + domainFor(topic).title.toLowerCase();
      return terms.every(function (term) { return text.includes(term); });
    });
    listHeading.textContent = route.kind === 'search' ? local("Search results", "Résultats de recherche", "Rezultatele căutării") : local("Topics", "Sujets", "Subiecte");
    if (route.kind === 'search') resultStatus.textContent = matches.length ? matches.length + local(" matching topics", " sujets trouvés", " subiecte găsite") : local("No matching topics. Try another word or clear the search.", "Aucun résultat. Essayez un autre mot ou effacez la recherche.", "Niciun rezultat. Încearcă alt cuvânt sau golește câmpul de căutare.");
    matches.forEach(function (topic) {
      var detail = (reviewed(topic) ? local("✓ Reviewed", "✓ Révisé", "✓ Recapitulat") : local("Not reviewed", "À réviser", "De recapitulat")) + (route.kind === 'search' ? ' · ' + domainFor(topic).title : '');
      list.append(row(topic.code + ' · ' + topic.title, detail, 's-' + topic.code, reviewed(topic)));
    });
  }
  function render(focus) {
    if (!media.matches) return;
    restoreTopic();
    route = readRoute();
    var isTopic = route.kind === 'topic';
    var isOverview = route.kind === 'overview' || route.kind === 'search';
    back.hidden = route.kind === 'overview';
    back.textContent = isTopic ? '← ' + domainFor(route.topic).title : local("← All domains", "← Tous les domaines", "← Toate domeniile");
    overview.hidden = !isOverview;
    listHeading.hidden = isTopic;
    list.hidden = isTopic;
    resultStatus.hidden = isTopic;
    topicPane.hidden = !isTopic;
    topicActions.hidden = !isTopic;
    title.textContent = isTopic ? route.topic.title : route.kind === 'domain' ? route.domain.title : tier + local(" study map", " · Plan de révision", " · Plan de studiu");
    subtitle.textContent = isTopic ? route.topic.code + ' · ' + domainFor(route.topic).title : route.kind === 'domain' ? route.domain.description : domains.length + local(" domains · Review one topic at a time", " domaines · Révisez un sujet à la fois", " domenii · Recapitulează câte un subiect");
    search.value = route.kind === 'search' ? route.query : '';
    if (isTopic) {
      currentTopic = route.topic;
      topicPane.append(currentTopic.sheet);
      previous.disabled = topics.indexOf(currentTopic) === 0;
      next.textContent = topics.indexOf(currentTopic) === topics.length - 1 ? local("Back to overview →", "Retour au sommaire →", "Înapoi la cuprins →") : local("Next topic →", "Sujet suivant →", "Următorul subiect →");
      try { localStorage.setItem(lastKey, currentTopic.code); } catch (_) {}
    }
    renderList();
    updateProgress();
    if (focus) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      title.focus({ preventScroll: true });
    }
  }
  search.addEventListener('input', function () {
    var query = search.value;
    route = query.trim() ? { kind: 'search', query: query } : { kind: 'overview' };
    history.replaceState(null, '', location.pathname + location.search + (query.trim() ? '#search=' + encodeURIComponent(query) : ''));
    back.hidden = route.kind === 'overview';
    renderList();
  });
  // Native checkbox listeners run first and save to the original storage keys.
  document.addEventListener('change', function (event) {
    if (event.target.matches('.review-toggle input')) updateProgress();
  });
  function syncLayout() {
    restoreTopic();
    // A desktop search must not leave the mobile reader's source sheets hidden.
    var originalSearch = document.getElementById('searchInput');
    originalSearch.value = '';
    originalSearch.dispatchEvent(new Event('input'));
    document.body.classList.toggle('reader-active', media.matches);
    reader.hidden = !media.matches;
    if (media.matches) render(false);
    else {
      var destination = readRoute();
      if (destination.kind === 'topic') destination.topic.sheet.scrollIntoView({ block: 'start' });
    }
  }
  media.addEventListener('change', syncLayout);
  window.addEventListener('popstate', function () { render(true); });
  window.addEventListener('hashchange', function () { render(true); });
  syncLayout();
})();
