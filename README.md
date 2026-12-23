# Robo-H

Cross-platform (Windows/Linux/macOS) Robot Framework workspace app (Tauri v2 + React).

Website: **https://haitham-al-mughrabi.github.io/Robo-H/** · Downloads: https://github.com/haitham-al-mughrabi/Robo-H/releases
Template source of truth: `/Users/TKM-h.almughrabi-c/Downloads/musaned_trainings_automation`.

Main library: **Browser** (not Selenium).

## Author & contact

**Haitham Al Mughrabi** — <haitham.m.almughrabi@gmail.com>

© 2026 Haitham Al Mughrabi. All rights reserved.

## Legal

- License: see [`LICENSE`](./LICENSE) (Proprietary — All Rights Reserved).
- Privacy: see [`PRIVACY.md`](./PRIVACY.md).
- Terms: see [`TERMS.md`](./TERMS.md).
- Trademark: see [`TRADEMARK.md`](./TRADEMARK.md).
- In-app: open **About Robo-H** (top-bar ⓘ button, welcome-screen footer,
  or ⌘K → "About Robo-H…") for the author, license, privacy, terms,
  trademark, and third-party credits — works offline in English and Arabic.

## Layout

- `templates/new_project/` — new-project skeleton. Mirrors musaned:
  `POM/{Locators,Keywords/UI/{Generic,Pages,Modules},Keywords/API/{Calls,Actions},Keywords/DB}`,
  `Libraries/{Keywords,Utilities,Variables,Scripts}`,
  `Resources/{Variables/{Endpoints,Constants,Assertions,Validations,FilePaths},Configurations,DataSources,Setup,Downloads,Uploads}`,
  `Utilities/`, `Tests/`, `Results/Reports/`, `robot.toml`, `robot.args`.
  All RF imports are **root-relative** (`POM/...`, `Libraries/...`, `Resources/...`).
- `crates/easyrf-core/` — Rust core: RF settings/keyword parser, layer validator
  (`Generic -> Pages -> Modules`, `Calls -> Actions`, `Tests <- Modules/Actions` only),
  drag-drop auto-import resolver (`*.resource`->`Resource`, data `*.py`->`Variables`,
  keyword `*.py`->`Library`).

## Open in Robo-H

OS integration in the style of VS Code's "Open with Code":

- **Project folders, `.robot` and `.resource` files** are declared as Robo-H
  documents (`bundle.fileAssociations` + `src-tauri/Info.plist` for Finder's
  project folders). Opening a file resolves its nearest Robot Framework
  project root (`robot.toml`, `robot.args`, `easyrf.toml`, `.git`) and opens
  both the workspace and the file.
- **File manager**: Finder → Open With → Robo-H on macOS; Explorer and Linux
  file managers add an "Open in Robo-H" entry (Windows NSIS installer +
  Settings → System integration; Linux Nautilus/KDE + MIME/desktop entries).
- **CLI**: `Robo-H <folder|file>` (or `roboh <folder|file>` after installing
  the command in Settings → System integration). Relative paths resolve
  against the working directory; a second launch forwards its path to the
  already-running window instead of starting another copy.

## Verify

```sh
cargo test
python3 -m robot --log NONE --report NONE --output NONE templates/new_project/Tests/Smoke.robot  # needs RF installed
```
