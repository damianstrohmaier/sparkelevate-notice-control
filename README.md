# SparkElevate Notice Control

**Snooze and hide WordPress admin notices — for yourself, specific roles, specific users, or the whole site.**

[![WordPress Plugin](https://img.shields.io/badge/WordPress.org-sparkelevate--notice--control-21759b?logo=wordpress)](https://wordpress.org/plugins/sparkelevate-notice-control/)
[![License: GPL v2 or later](https://img.shields.io/badge/License-GPL%20v2%2B-blue.svg)](LICENSE)
![Requires WordPress 6.6+](https://img.shields.io/badge/WordPress-6.6%2B-21759b)
![Requires PHP 7.4+](https://img.shields.io/badge/PHP-7.4%2B-777bb4)

![Settings dashboard](https://ps.w.org/sparkelevate-notice-control/assets/screenshot-1.png)

Most notice plugins give you an on/off switch. Notice Control is built around the two questions that actually come up on a real site: **for how long** should a notice disappear, and **for whom**.

## Features

- **Snooze instead of delete** — 7 days, 30 days, until a chosen date, or permanently. When the time is up, the notice comes back on its own.
- **Scopes** — by default a snooze only affects your own account. Administrators can additionally hide a notice for specific roles, specific users (live search), or the whole site.
- **Preview before restore** — every hidden notice is stored with its original markup and shown exactly as it stood in the backend before you bring it back.
- **Undo everything** — hiding, editing, restoring and restore-all each show a toast with an Undo button.
- **Core notices stay protected** — failed updates, security and maintenance messages from WordPress itself can't be hidden. Extend the list via the `sparkelevate_notice_control_is_protected` filter.
- **Dashboard** under *Settings → SparkElevate Notice Control*: every hidden notice as a card with source plugin, excerpt, remaining time and scope; filter, edit, restore individually or all at once.
- **Built for real sites** — no custom tables, one non-autoloaded option, nothing on the front end, assets only in the admin, self-cleaning expiry, full cleanup on uninstall (Multisite included).
- **No external services** — no data is sent anywhere, no tracking, no remote code.

## Installation

From your WordPress admin: *Plugins → Add New*, search for **SparkElevate Notice Control**, install and activate.

Or install from this repository: download the latest release ZIP and upload it via *Plugins → Add New → Upload Plugin*.

## Development

The PHP side lives in `includes/`; the admin UI (notice control and dashboard) is built with `@wordpress/scripts` from `src/` into `build/`.

```bash
npm install
npm run start     # watch mode
npm run build     # production build into build/
npm run lint:js
npm run makepot   # regenerate languages/sparkelevate-notice-control.pot
```

`build/` is committed on purpose: WordPress.org ships the compiled assets, and the human-readable source in `src/` ships alongside them as the directory guidelines require.

### Project layout

```
sparkelevate-notice-control.php   Plugin bootstrap and autoloader
uninstall.php                     Removes all plugin data (Multisite-aware)
includes/                         PHP classes (interceptor, scope, repository, REST, settings, i18n)
src/                              JavaScript/SCSS source for the admin UI
build/                            Compiled assets (committed)
languages/                        POT template and source .po files
bin/                              i18n tooling (not shipped)
readme.txt                        WordPress.org readme
```

### Translations

The plugin is translated through [translate.wordpress.org](https://translate.wordpress.org/projects/wp-plugins/sparkelevate-notice-control/). The `.po` files in `languages/` are the source that gets uploaded there; they are not shipped in the package.

## Contributing

Issues and pull requests are welcome. For bug reports, please include your WordPress and PHP version and, if possible, the plugin that produced the notice in question.

## License

GPL-2.0-or-later. See [LICENSE](LICENSE) and [LICENSE.txt](LICENSE.txt) for bundled third-party resources (Tabler Icons, MIT; Inter, SIL OFL 1.1).

---

Made by [Damian Strohmaier](https://sparkelevatelabs.com) · [Support forum](https://wordpress.org/support/plugin/sparkelevate-notice-control/) · [Buy me a coffee](https://buymeacoffee.com/damianstrohmaier)
