// Simplified Readability-style extractor.
// Provides a compatible interface for this extension without bundling the full library.
// It selects the most text-dense element as the main content.

(function () {
  'use strict';

  function getMetaContent(doc, name) {
    var meta = doc.querySelector('meta[name="' + name + '"]') || doc.querySelector('meta[property="' + name + '"]');
    return meta ? meta.getAttribute('content') : '';
  }

  function isVisible(node) {
    if (!node || node.nodeType !== 1) return false;
    var style = node.ownerDocument.defaultView.getComputedStyle(node);
    return style && style.display !== 'none' && style.visibility !== 'hidden';
  }

  function textLength(el) {
    if (!el) return 0;
    var text = el.textContent || '';
    return text.replace(/\s+/g, ' ').trim().length;
  }

  function linkDensity(el) {
    var text = el.textContent || '';
    var linkText = '';
    var links = el.querySelectorAll('a');
    links.forEach(function (a) {
      linkText += ' ' + (a.textContent || '');
    });
    var textLen = text.replace(/\s+/g, ' ').trim().length;
    var linkLen = linkText.replace(/\s+/g, ' ').trim().length;
    if (textLen === 0) return 0;
    return linkLen / textLen;
  }

  function scoreElement(el) {
    if (!isVisible(el)) return 0;
    var len = textLength(el);
    if (len < 200) return 0;
    var tagBoost = 0;
    var tag = el.tagName ? el.tagName.toLowerCase() : '';
    if (tag === 'article') tagBoost = 200;
    if (tag === 'main') tagBoost = 150;
    if (tag === 'section') tagBoost = 50;
    var densityPenalty = Math.max(0, linkDensity(el) - 0.1) * 300;
    return len + tagBoost - densityPenalty;
  }

  function Readability(doc) {
    this._doc = doc;
  }

  Readability.prototype.parse = function () {
    var doc = this._doc;
    if (!doc || !doc.body) return null;

    var candidates = doc.querySelectorAll('article, main, section, div');
    var best = doc.body;
    var bestScore = 0;

    candidates.forEach(function (el) {
      var score = scoreElement(el);
      if (score > bestScore) {
        bestScore = score;
        best = el;
      }
    });

    // Fallback: if best is too short, use body.
    if (textLength(best) < 200) {
      best = doc.body;
    }

    var title = (doc.title || '').trim();
    var byline = getMetaContent(doc, 'author') || '';
    var excerpt = (best.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 200);

    return {
      title: title,
      byline: byline,
      content: best.innerHTML,
      textContent: best.textContent || '',
      length: textLength(best),
      excerpt: excerpt
    };
  };

  // Expose globally (content script environment).
  window.Readability = Readability;
})();
