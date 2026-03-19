(function () {
  'use strict';

  var tokenEl = document.getElementById('githubToken');
  var ownerEl = document.getElementById('owner');
  var repoEl = document.getElementById('repo');
  var branchEl = document.getElementById('branch');
  var ownerTypeEl = document.getElementById('ownerType');
  var repoVisibilityEl = document.getElementById('repoVisibility');
  var downloadImagesEl = document.getElementById('downloadImagesDefault');
  var saveBtn = document.getElementById('saveBtn');
  var statusEl = document.getElementById('status');

  function setStatus(message, isError) {
    statusEl.textContent = message;
    statusEl.style.color = isError ? '#b00020' : '#1b5e20';
  }

  function loadSettings() {
    chrome.storage.sync.get(
      {
        githubToken: '',
        owner: '',
        repo: '',
        branch: '',
        ownerType: 'user',
        repoVisibility: 'private',
        downloadImagesDefault: false
      },
      function (settings) {
        tokenEl.value = settings.githubToken || '';
        ownerEl.value = settings.owner || '';
        repoEl.value = settings.repo || '';
        branchEl.value = settings.branch || '';
        ownerTypeEl.value = settings.ownerType || 'user';
        repoVisibilityEl.value = settings.repoVisibility || 'private';
        downloadImagesEl.checked = !!settings.downloadImagesDefault;
      }
    );
  }

  function saveSettings() {
    var settings = {
      githubToken: tokenEl.value.trim(),
      owner: ownerEl.value.trim(),
      repo: repoEl.value.trim(),
      branch: branchEl.value.trim(),
      ownerType: ownerTypeEl.value,
      repoVisibility: repoVisibilityEl.value,
      downloadImagesDefault: downloadImagesEl.checked
    };

    chrome.storage.sync.set(settings, function () {
      setStatus('Settings saved.', false);
    });
  }

  saveBtn.addEventListener('click', function () {
    if (!tokenEl.value.trim()) {
      setStatus('Token is required.', true);
      return;
    }
    if (!ownerEl.value.trim() || !repoEl.value.trim()) {
      setStatus('Owner and repository are required.', true);
      return;
    }
    saveSettings();
  });

  document.addEventListener('DOMContentLoaded', loadSettings);
  loadSettings();
})();
