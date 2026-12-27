# Wohnungs-Watch

A generic template for monitoring the public Berlin state-owned housing portal and sending new matching listings to Telegram or ntfy. The tracked configuration is neutral, and the listing and Telegram state files are empty.

## Privacy model

This repository is a template, not a configured instance. Use a **private working fork** for personal searches.

- Filters in `config.json` can reveal housing preferences.
- `seen.json` contains listing IDs and timestamps and can reveal search activity.
- Notification messages and operational metadata can contain individual information.
- The Actions workflow commits `seen.json`, `telegram.json`, and `options.json` after a run. Do not run it in a public fork unless you are comfortable publishing that state.
- Keep bot tokens, chat IDs, ntfy topics, personal access tokens, and passwords in environment variables or platform secret settings. Never commit them.

The scraper does not create Telegram invite links. Its logs exclude tokens, chat IDs, notification bodies, and raw request URLs.

## Components

| Component | Purpose |
|---|---|
| `scraper.py` | Fetches public listing pages, applies filters, tracks seen listings, and sends notifications. |
| `.github/workflows/watch.yml` | Runs the scraper manually or through an external workflow dispatch. |
| `admin/` | Optional password-protected filter editor. |
| `netlify/functions/gh.js` | Optional server-side GitHub API proxy for the admin UI. |
| `scheduler.gs` | Optional Google Apps Script scheduler for workflow dispatches. |

## 1. Configure the search

Edit `config.json` before the first run:

- Set room, area, rent, and floor limits under `filters`.
- Optionally select `districts`, `companies`, and `ortsteile`.
- Use `query` for additional raw query parameters supported by the listing site.
- Adjust `max_pages` and `page_delay_seconds` to limit request volume.
- Keep `notify_on_first_run` set to `false` unless initial notifications are wanted.

Empty filters match all listings. The default configuration is intentionally neutral and contains no account or channel identifiers.

## 2. Run locally

Python 3.10 or newer is required.

```bash
python3 -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
```

Configure Telegram through environment variables:

```bash
export TELEGRAM_BOT_TOKEN="replace-with-bot-token"
export TELEGRAM_CHAT_ID="replace-with-chat-id"
python3 scraper.py
```

For ntfy instead, leave the Telegram variables unset and configure:

```bash
export NTFY_TOPIC="replace-with-a-private-topic"
python3 scraper.py
```

Telegram takes precedence when both notification methods are configured. Configure at least one method before running so new listings are not marked as seen without a notification.

Local runs update `seen.json`, `telegram.json`, and `options.json`. Review those changes carefully before committing anything.

## 3. Run with GitHub Actions

Use a private working fork for personal configuration and state.

1. Open the working repository's **Settings → Secrets and variables → Actions**.
2. Add `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID`. Add `NTFY_TOPIC` only if using ntfy instead.
3. Open **Actions → Wohnungs-Watch → Run workflow**.

The workflow has no automatic trigger. An external scheduler can dispatch it with:

```bash
gh workflow run watch.yml --repo OWNER/REPOSITORY
```

Replace `OWNER/REPOSITORY` with the private working repository. After each run, the workflow commits the runtime state files. Keep that behavior in mind before enabling it in any public repository.

## Optional admin site

The admin UI edits `config.json` through a Netlify Function. Set these Netlify environment variables:

| Variable | Value |
|---|---|
| `GITHUB_REPO` | The working repository in `OWNER/REPOSITORY` form. |
| `GITHUB_PAT` | A fine-grained PAT limited to that repository, with Contents read/write and Actions read. |
| `ADMIN_PASS` | A strong, unique admin password. |

Deploy the repository with Netlify. `netlify.toml` sets `admin/` as the publish directory and `netlify/functions/` as the functions directory.

The function accepts only the routes used by the admin UI. For an internet-facing deployment, also add rate limiting or stronger authentication such as Netlify Identity. Admin changes are committed to the working repository, so keep that repository private when the filters are personal.

## Optional Apps Script scheduler

1. Create a Google Sheet and open **Extensions → Apps Script**.
2. Copy `scheduler.gs` into the project.
3. In `setup()`, replace `PASTE_YOUR_PAT_HERE` and `OWNER/REPOSITORY` with values for the private working repository. The PAT needs Actions read/write on that repository only.
4. Run `setup()` once. Alternatively, set the `GH_PAT` and `GITHUB_REPO` script properties directly.
5. Set the project timezone and add a time-driven trigger for `run()` every five minutes.

The script dispatches only during its configured weekday window and peak times. Adjust `PEAKS` and the time checks in `run()` to suit the working instance. Script properties are secrets; do not share the script project or its property values.

## Runtime files

| File | Contents | Public-safe initial value |
|---|---|---|
| `config.json` | Search filters and request settings | Neutral defaults |
| `seen.json` | Listing IDs and first-seen timestamps | Empty object |
| `telegram.json` | Non-sensitive notification status | Empty object |
| `options.json` | Public district, company, and attribute labels | Generated public metadata |

## Validation

```bash
python3 -m py_compile scraper.py gen_ortsteile.py
node --check admin/app.js
node --check netlify/functions/gh.js
```
