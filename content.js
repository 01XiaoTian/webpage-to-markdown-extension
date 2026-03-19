(function () {
  'use strict';

  function absoluteUrl(url) {
    if (!url) return '';
    try {
      return new URL(url, window.location.href).toString();
    } catch (e) {
      return url;
    }
  }

  function normalizeHtml(html) {
    var doc = new DOMParser().parseFromString(html, 'text/html');
    var images = [];
    var seen = {};

    doc.querySelectorAll('a[href]').forEach(function (a) {
      a.setAttribute('href', absoluteUrl(a.getAttribute('href')));
    });

    doc.querySelectorAll('img').forEach(function (img) {
      var src = img.getAttribute('src') || '';
      if (!src) {
        var srcset = img.getAttribute('srcset') || '';
        if (srcset) {
          src = srcset.split(',')[0].trim().split(' ')[0];
        }
      }
      var abs = absoluteUrl(src);
      if (abs) {
        img.setAttribute('src', abs);
        if (!seen[abs]) {
          images.push({ url: abs, alt: img.getAttribute('alt') || '' });
          seen[abs] = true;
        }
      }
    });

    // Remove scripts and styles in extracted content.
    doc.querySelectorAll('script, style, noscript').forEach(function (el) {
      el.remove();
    });

    return {
      html: doc.body ? doc.body.innerHTML : html,
      images: images
    };
  }

  function extractArticle() {
    // Clone the document so we can safely parse without touching the live page.
    var cloned = document.cloneNode(true);
    var reader = new Readability(cloned);
    var article = reader.parse();

    var title = (article && article.title) ? article.title : (document.title || 'Untitled');
    var byline = (article && article.byline) ? article.byline : '';
    var excerpt = (article && article.excerpt) ? article.excerpt : '';
    var contentHtml = (article && article.content) ? article.content : document.body.innerHTML;

    var normalized = normalizeHtml(contentHtml);

    var turndownService = new TurndownService({
      headingStyle: 'atx',
      codeBlockStyle: 'fenced'
    });

    var markdown = turndownService.toMarkdown(normalized.html);

    return {
      title: title,
      byline: byline,
      excerpt: excerpt,
      url: window.location.href,
      markdown: markdown,
      images: normalized.images
    };
  }

  chrome.runtime.onMessage.addListener(function (message, sender, sendResponse) {
    if (!message || message.type !== 'extract') return;

    try {
      var data = extractArticle();
      sendResponse({ ok: true, data: data });
    } catch (err) {
      sendResponse({ ok: false, error: err && err.message ? err.message : 'Extraction failed' });
    }

    return true;
  });
})();
