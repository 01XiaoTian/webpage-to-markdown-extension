# Webpage to Markdown -> GitHub (Chrome Extension)

Save the current webpage as Markdown and push it to a GitHub repository with one click. The extension extracts the main content, converts HTML to Markdown, and optionally downloads images into the repository.

## Features

- One-click save of the current page as Markdown.
- Readability-style content extraction.
- HTML to Markdown conversion.
- Optional image downloading and rewriting of Markdown links.
- Automatic GitHub repository creation (user or org).
- Automatic README.md index generation.

## How It Works

1. `content.js` extracts the page content in the active tab and converts it to Markdown.
2. `background.js` handles GitHub API calls, creates or updates files, and refreshes `README.md`.
3. `popup.html` provides the one-click save UI.
4. `options.html` stores GitHub credentials and repository settings.

## Install (Developer Mode)

1. Open Chrome and go to `chrome://extensions`.
2. Enable **Developer mode**.
3. Click **Load unpacked** and select this project folder.
4. Open the extension options to configure your GitHub token and repository.

## GitHub Token Requirements

Create a Personal Access Token (classic) with:

- `repo` scope for private repositories.
- `public_repo` scope for public repositories.

If you want the extension to create repositories for an organization, the token must also have permission to do so.

## File Structure

- `manifest.json`
- `popup.html`, `popup.js`, `popup.css`
- `options.html`, `options.js`, `options.css`
- `content.js`
- `background.js`
- `lib/Readability.js` (simplified readability-style extractor)
- `lib/turndown.js` (minimal HTML to Markdown converter)

## Notes

- Image downloads require broad host permissions (`http://*/*`, `https://*/*`).
- Some sites block image downloads. Failed images are skipped and original URLs remain.

## Troubleshooting

- If the popup says “Please configure GitHub settings first”, open the options page and save your token/owner/repo.
- On restricted pages (`chrome://`, Chrome Web Store), content scripts do not run and extraction will fail.
