(function () {
  'use strict';

  var saveBtn = document.getElementById('saveBtn');
  var statusEl = document.getElementById('status');
  var repoInfoEl = document.getElementById('repoInfo');
  var downloadImagesEl = document.getElementById('downloadImages');
  var openOptionsEl = document.getElementById('openOptions');

  function setStatus(message, isError) {
    statusEl.textContent = message;
    statusEl.style.color = isError ? '#b00020' : '#1b5e20';
  }

  function loadSettings() {
    chrome.storage.sync.get(
      {
        owner: '',
        repo: '',
        branch: '',
        githubToken: '',
        downloadImagesDefault: false
      },
      function (settings) {
        var repoText = settings.owner && settings.repo
          ? settings.owner + '/' + settings.repo + (settings.branch ? ' (' + settings.branch + ')' : '')
          : 'GitHub settings not configured';

        repoInfoEl.textContent = repoText;
        downloadImagesEl.checked = !!settings.downloadImagesDefault;

        if (!settings.githubToken || !settings.owner || !settings.repo) {
          saveBtn.disabled = true;
          setStatus('Please configure GitHub settings first.', true);
        } else {
          saveBtn.disabled = false;
          setStatus('Ready to save.', false);
        }
      }
    );
  }

  function getActiveTab(callback) {
    chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
      callback(tabs && tabs[0]);
    });
  }

  function extractContent(tabId, callback) {
    chrome.tabs.sendMessage(tabId, { type: 'extract' }, function (response) {
      if (chrome.runtime.lastError) {
        callback(null, chrome.runtime.lastError.message);
        return;
      }
      if (!response || !response.ok) {
        callback(null, (response && response.error) || 'Failed to extract content');
        return;
      }
      callback(response.data, null);
    });
  }

  function saveToGithub(payload, callback) {
    chrome.runtime.sendMessage({ type: 'saveToGithub', payload: payload }, function (response) {
      if (chrome.runtime.lastError) {
        callback(null, chrome.runtime.lastError.message);
        return;
      }
      if (!response || !response.ok) {
        callback(null, (response && response.error) || 'Failed to save');
        return;
      }
      callback(response.data, null);
    });
  }

  saveBtn.addEventListener('click', function () {
    setStatus('Extracting page...', false);
    saveBtn.disabled = true;

    getActiveTab(function (tab) {
      if (!tab || !tab.id) {
        setStatus('No active tab found.', true);
        saveBtn.disabled = false;
        return;
      }

      extractContent(tab.id, function (data, err) {
        if (err) {
          setStatus(err, true);
          saveBtn.disabled = false;
          return;
        }

        setStatus('Uploading to GitHub...', false);

        saveToGithub(
          {
            article: data,
            downloadImages: downloadImagesEl.checked
          },
          function (result, saveErr) {
            if (saveErr) {
              setStatus(saveErr, true);
            } else {
              var msg = 'Saved: ' + result.path;
              if (result.imagesUploaded > 0) {
                msg += ' (images: ' + result.imagesUploaded + ')';
              }
              setStatus(msg, false);
            }
            saveBtn.disabled = false;
          }
        );
      });
    });
  });

  openOptionsEl.addEventListener('click', function (event) {
    event.preventDefault();
    chrome.runtime.openOptionsPage();
  });

  document.addEventListener('DOMContentLoaded', loadSettings);
  loadSettings();
})();
