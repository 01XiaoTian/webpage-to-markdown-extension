// Minimal Turndown-style HTML to Markdown converter.
// Provides a compatible TurndownService API for this extension.

(function () {
  'use strict';

  function isBlock(tag) {
    return [
      'address', 'article', 'aside', 'blockquote', 'canvas', 'dd', 'div', 'dl',
      'dt', 'fieldset', 'figcaption', 'figure', 'footer', 'form', 'h1', 'h2',
      'h3', 'h4', 'h5', 'h6', 'header', 'hr', 'li', 'main', 'nav', 'ol', 'p',
      'pre', 'section', 'table', 'tbody', 'thead', 'tfoot', 'tr', 'td', 'th',
      'ul'
    ].indexOf(tag) !== -1;
  }

  function escapeMarkdown(text) {
    return text
      .replace(/\\/g, '\\\\')
      .replace(/`/g, '\\`')
      .replace(/\*/g, '\\*')
      .replace(/_/g, '\\_')
      .replace(/\[/g, '\\[')
      .replace(/\]/g, '\\]')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function normalizeWhitespace(text) {
    return text.replace(/\s+/g, ' ');
  }

  function TurndownService(options) {
    this.options = options || {};
    this.options.codeBlockStyle = this.options.codeBlockStyle || 'fenced';
    this.options.headingStyle = this.options.headingStyle || 'atx';
    this.options.bulletListMarker = this.options.bulletListMarker || '-';
  }

  TurndownService.prototype.toMarkdown = function (input) {
    var doc;
    if (typeof input === 'string') {
      doc = new DOMParser().parseFromString(input, 'text/html');
    } else if (input && input.ownerDocument) {
      doc = input.ownerDocument;
    } else {
      return '';
    }

    var root = typeof input === 'string' ? doc.body : input;
    if (!root) return '';

    // Strip scripts and styles.
    var scripts = root.querySelectorAll('script, style, noscript');
    scripts.forEach(function (el) { el.remove(); });

    var md = this._convertChildren(root).trim();
    return md + (md ? '\n' : '');
  };

  TurndownService.prototype._convertChildren = function (node) {
    var out = '';
    var childNodes = Array.prototype.slice.call(node.childNodes || []);
    for (var i = 0; i < childNodes.length; i++) {
      out += this._convertNode(childNodes[i]);
    }
    return out;
  };

  TurndownService.prototype._convertNode = function (node) {
    if (node.nodeType === Node.TEXT_NODE) {
      return escapeMarkdown(normalizeWhitespace(node.nodeValue || ''));
    }

    if (node.nodeType !== Node.ELEMENT_NODE) {
      return '';
    }

    var tag = node.tagName.toLowerCase();
    var content = this._convertChildren(node);

    switch (tag) {
      case 'h1':
      case 'h2':
      case 'h3':
      case 'h4':
      case 'h5':
      case 'h6': {
        var level = parseInt(tag.charAt(1), 10);
        var prefix = new Array(level + 1).join('#');
        return '\n\n' + prefix + ' ' + content.trim() + '\n\n';
      }
      case 'p':
        return '\n\n' + content.trim() + '\n\n';
      case 'br':
        return '  \n';
      case 'strong':
      case 'b':
        return '**' + content + '**';
      case 'em':
      case 'i':
        return '*' + content + '*';
      case 'code': {
        if (node.parentElement && node.parentElement.tagName.toLowerCase() === 'pre') {
          return content;
        }
        var codeText = (node.textContent || '').replace(/`/g, '\\`');
        return '`' + codeText + '`';
      }
      case 'pre': {
        var preText = node.textContent || '';
        return '\n\n```\n' + preText.replace(/\n$/, '') + '\n```\n\n';
      }
      case 'a': {
        var href = node.getAttribute('href') || '';
        var text = content.trim() || href;
        return '[' + text + '](' + href + ')';
      }
      case 'img': {
        var alt = node.getAttribute('alt') || '';
        var src = node.getAttribute('src') || '';
        return '![' + escapeMarkdown(alt) + '](' + src + ')';
      }
      case 'ul':
        return '\n' + this._convertList(node, false) + '\n';
      case 'ol':
        return '\n' + this._convertList(node, true) + '\n';
      case 'li':
        return content.trim() + '\n';
      case 'blockquote': {
        var lines = content.trim().split(/\n/).map(function (line) {
          return '> ' + line;
        });
        return '\n\n' + lines.join('\n') + '\n\n';
      }
      case 'hr':
        return '\n\n---\n\n';
      case 'table':
        return '\n\n' + this._convertTable(node) + '\n\n';
      case 'thead':
      case 'tbody':
      case 'tfoot':
      case 'tr':
      case 'td':
      case 'th':
        return content;
      default:
        if (isBlock(tag)) {
          return '\n' + content + '\n';
        }
        return content;
    }
  };

  TurndownService.prototype._convertList = function (listNode, ordered) {
    var items = Array.prototype.slice.call(listNode.children || []);
    var marker = this.options.bulletListMarker;
    var out = '';
    for (var i = 0; i < items.length; i++) {
      if (items[i].tagName.toLowerCase() !== 'li') continue;
      var itemContent = this._convertChildren(items[i]).trim();
      var prefix = ordered ? (i + 1) + '. ' : marker + ' ';
      out += prefix + itemContent + '\n';
    }
    return out.trim();
  };

  TurndownService.prototype._convertTable = function (table) {
    var rows = Array.prototype.slice.call(table.querySelectorAll('tr'));
    if (rows.length === 0) return '';

    var headerCells = Array.prototype.slice.call(rows[0].querySelectorAll('th, td'));
    var header = headerCells.map(function (cell) {
      return (cell.textContent || '').trim();
    });

    var lines = [];
    lines.push('| ' + header.join(' | ') + ' |');
    lines.push('| ' + header.map(function () { return '---'; }).join(' | ') + ' |');

    for (var i = 1; i < rows.length; i++) {
      var cells = Array.prototype.slice.call(rows[i].querySelectorAll('td, th'));
      var line = cells.map(function (cell) {
        return (cell.textContent || '').trim();
      });
      lines.push('| ' + line.join(' | ') + ' |');
    }

    return lines.join('\n');
  };

  // Expose globally.
  window.TurndownService = TurndownService;
})();
