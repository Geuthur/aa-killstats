<div align="center">

# 🎯 AA Killstats

**Killboard statistics for Corporations and Alliances for [Alliance Auth](https://gitlab.com/allianceauth/allianceauth).**
See kills, losses, ISK efficiency, Hall of Fame, Hall of Shame and the Top 10 pilots of your corporation or alliance, per year or month.

[![Release](https://img.shields.io/pypi/v/aa-killstats?label=release)](https://pypi.org/project/aa-killstats/)
[![Python](https://img.shields.io/pypi/pyversions/aa-killstats)](https://pypi.org/project/aa-killstats/)
[![Django](https://img.shields.io/pypi/frameworkversions/django/aa-killstats.svg?label=django)](https://pypi.org/project/aa-killstats/)
[![License](https://img.shields.io/github/license/geuthur/aa-killstats)](LICENSE)
<br>
[![Checks](https://github.com/Geuthur/aa-killstats/actions/workflows/autotester.yml/badge.svg)](https://github.com/Geuthur/aa-killstats/actions/workflows/autotester.yml)
[![codecov](https://codecov.io/gh/Geuthur/aa-killstats/graph/badge.svg?token=jRicu5enZF)](https://codecov.io/gh/Geuthur/aa-killstats)
[![pre-commit.ci status](https://results.pre-commit.ci/badge/github/Geuthur/aa-killstats/master.svg)](https://results.pre-commit.ci/latest/github/Geuthur/aa-killstats/master)
[![Translation status](https://weblate.geuthur.de/widget/allianceauth/aa-killstats/svg-badge.svg)](https://weblate.geuthur.de/engage/allianceauth/)
[![Discord](https://img.shields.io/discord/337275567487320064?label=discord)](https://discord.gg/WrHzA4rnxA)

[Features](#-features) · [Screenshots](#-screenshots) · [Installation](#-installation) · [Permissions](#-permissions) · [Settings](#%EF%B8%8F-settings) · [Updating](#-updating) · [Translations](#-translations)

![Killboard](https://raw.githubusercontent.com/geuthur/aa-killstats/master/docs/img/killstats.png)

</div>

______________________________________________________________________

## ✨ Features

|     | Area              | What you get                                                                                                        |
| :-: | :---------------- | :------------------------------------------------------------------------------------------------------------------ |
| 📊  | **Statistics**    | Total kills, active PvP pilots, ISK destroyed, ISK lost and efficiency for a corporation or alliance                |
| ⚔️  | **Killmails**     | Kills and losses in a table with ship, victim, final blow, location, pilots and ISK value, with links to zKillboard |
| 🏆  | **Hall of Fame**  | The most valuable kills of your pilots, with the best attacker of your side                                         |
| 💀  | **Hall of Shame** | The most valuable losses of your pilots                                                                             |
| 🥇  | **Top 10 pilots** | Top 10 attackers by kills and top 10 victims by losses, with the main character of alts                             |
| 🏢  | **Overview**      | All tracked corporations and alliances at a glance, with a filter by name or ID                                     |

**Everywhere**

- 📅 Filter by year and month, or show all time
- 🔄 Killmails arrive from zKillboard automatically; missing killmails are imported in the background
- ⚡ API responses of the statistics are cached for 5 minutes
- 🌍 Translated into several languages via Weblate

## 📸 Screenshots

<table>
  <tr>
    <td align="center"><img src="https://raw.githubusercontent.com/geuthur/aa-killstats/master/docs/img/killstats.png" alt="Killboard" width="400"><br><b>Killboard</b></td>
    <td align="center"><img src="https://raw.githubusercontent.com/geuthur/aa-killstats/master/docs/img/overview.png" alt="Overview" width="400"><br><b>Overview</b></td>
  </tr>
</table>

## 📦 Installation

> [!IMPORTANT]
> **Requirements:** Alliance Auth **5.2** or newer, Python 3.12 to 3.14.
> AA Killstats uses [django-eveonline-sde](https://pypi.org/project/django-eveonline-sde/) for EVE static data; it is installed automatically.

### 1. Install the package

Activate the virtual environment of your Alliance Auth, then:

```shell
pip install aa-killstats
```

### 2. Add the apps to `local.py`

```python
INSTALLED_APPS += [
    "eve_sde",  # skip if already installed
    "killstats",
]

# Required by eve_sde, skip if already present
INSTALLED_APPS = ["modeltranslation"] + INSTALLED_APPS
```

### 3. Add the scheduled tasks to `local.py`

```python
if "killstats" in INSTALLED_APPS:
    CELERYBEAT_SCHEDULE["Killstats :: Check for Killmails"] = {
        "task": "killstats.tasks.run_tracker_zkb",
        "schedule": crontab(minute="*/1"),  # every minute
    }
    CELERYBEAT_SCHEDULE["Killstats :: Check for Missing Killmail Data"] = {
        "task": "killstats.tasks.run_tracker_missing_data",
        "schedule": crontab(minute="*/15"),  # every 15 minutes
    }

# Skip if you already have it
if "eve_sde" in INSTALLED_APPS:
    CELERYBEAT_SCHEDULE["EVE SDE :: Check for SDE Updates"] = {
        "task": "eve_sde.tasks.check_for_sde_updates",
        "schedule": crontab(minute="0", hour="12"),  # daily 12:00 UTC
    }
```

### 4. Migrate, load the SDE and collect static files

```shell
python manage.py migrate
python manage.py esde_load_sde   # once, skip if already loaded
python manage.py collectstatic --noinput
```

### 5. Restart Alliance Auth

Restart your supervisor services (or containers) so the workers pick up the new tasks.

### 6. Give permissions and add corporations

Give your members `killstats.basic_access` (see [Permissions](#-permissions)). A user with `admin_access` adds a corporation or alliance with **Add Corporation** or **Add Alliance** in the Killstats menu and logs in with the character that belongs to it.

<details>
<summary><b>Optional: own log file</b></summary>

Make sure Alliance Auth can write to the `log` folder.

```python
LOGGING["handlers"]["killstats_file"] = {
    "level": "DEBUG",
    "class": "logging.handlers.RotatingFileHandler",
    "filename": os.path.join(BASE_DIR, "log/killstats.log"),
    "formatter": "verbose",
    "maxBytes": 1024 * 1024 * 5,
    "backupCount": 5,
}
LOGGING["loggers"]["extensions.killstats"] = {
    "handlers": ["killstats_file"],
    "level": "DEBUG",
}
```

</details>

## 🔐 Permissions

> [!NOTE]
> All permissions belong to the app `killstats`. Every API URL of the app requires `basic_access`.

| Permission     | Who should get it | Grants                                                                                                                       |
| :------------- | :---------------- | :--------------------------------------------------------------------------------------------------------------------------- |
| `basic_access` | All members       | Use the app. The overview shows only the tracked corporation and alliance of the user's main character                       |
| `admin_access` | Administrators    | Add corporations and alliances (needs `basic_access` as well) and see all tracked corporations and alliances in the overview |

## ⚙️ Settings

All settings are optional and go into `local.py`.

| Setting                        | Default       | Description                                                                                                   |
| :----------------------------- | :------------ | :------------------------------------------------------------------------------------------------------------ |
| `KILLSTATS_APP_NAME`           | `"Killstats"` | Name of the app in the menu                                                                                   |
| `KILLSTATS_STORAGE_LIFETIME`   | `259200`      | Seconds a received killmail stays in the temporary storage (3 days)                                           |
| `KILLSTATS_BULK_BATCH_SIZE`    | `500`         | Database rows per batch. Lower it (e.g. `250`) on `max_allowed_packet` errors                                 |
| `KILLSTATS_API_CACHE_LIFETIME` | `10`          | Defined as API cache lifetime in minutes, but not used by the code at the moment                              |
| `KILLSTATS_TASKS_TIME_LIMIT`   | `1800`        | Time limit of the tasks in seconds                                                                            |
| `KILLSTATS_TASKS_TIMEOUT`      | `600`         | Hard timeout of the tasks in seconds                                                                          |
| `KILLSTATS_ZKB_RATE_TIMEOUT`   | `10`          | Seconds a request to zKillboard may wait for a free rate slot, `0` means do not wait                          |
| `KILLSTATS_MAX_ZKB_PER_SEC`    | `2`           | Maximum requests per second to zKillboard across all workers                                                  |
| `KILLSTATS_ESI_BUCKET`         | `600`         | Remaining ESI killmail bucket tokens at or below which the command `killstats_sync_killmails` waits 5 minutes |

## 🔄 Updating

```shell
pip install -U aa-killstats
python manage.py migrate
python manage.py collectstatic --noinput
```

Then restart Alliance Auth. Check the [CHANGELOG](CHANGELOG.md) for breaking changes first.

## 🌍 Translations

[![Translations](https://weblate.geuthur.de/widget/allianceauth/aa-killstats/multi-auto.svg)](https://weblate.geuthur.de/engage/allianceauth/)

Help translate AA Killstats into your language on [Weblate](https://weblate.geuthur.de/engage/allianceauth/).

## 🤝 Contributing

Bug reports and ideas are welcome in the [issues](https://github.com/Geuthur/aa-killstats/issues). Before a pull request, please read the [contribution guidelines](CONTRIBUTING.md).

If you like the app, you can support it here:

[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/W7W810Q5J4)
