# Releasing Robo-H (auto-updates)

Robo-H uses the Tauri v2 updater plugin. Versions after the first release that
includes the updater install in place from **Settings → Updates** or from the
startup update banner — users do not reinstall.

## One-time setup

### 1. Updater signing key

A signing keypair was generated at:

- Private: `~/.tauri/roboh-updater.key` (**secret — never commit**)
- Public: `~/.tauri/roboh-updater.key.pub` (embedded in `app/src-tauri/tauri.conf.json`)

Back up the private key somewhere safe. If it is lost, already-installed apps
cannot verify or install future updates. The key is passwordless by default; if
you add a password, update `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` too.

### 2. GitHub Actions secrets

In `haitham-al-mughrabi/EasyRF` → Settings → Secrets and variables → Actions:

- `TAURI_SIGNING_PRIVATE_KEY` — contents of `~/.tauri/roboh-updater.key`
- `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` — password, or leave empty/omit if passwordless

Or with the GitHub CLI:

```bash
gh secret set TAURI_SIGNING_PRIVATE_KEY < ~/.tauri/roboh-updater.key
```

macOS builds use **ad-hoc signing** by default (`bundle.macOS.signingIdentity:
"-"`). This avoids Apple Silicon treating downloaded builds as damaged, but
macOS Gatekeeper still shows an "unidentified developer" warning until the user
allows the app in **System Settings → Privacy & Security** (or right-click →
Open). Ad-hoc signing is free and works with auto-updates.

Do not add `APPLE_CERTIFICATE` / `APPLE_SIGNING_IDENTITY` to the workflow env
unless the secrets actually exist — empty strings make Tauri attempt a
certificate import and fail the macOS build.

Optional for removing the Gatekeeper warning — add these to the workflow's
`Build and publish release` env once you have a paid Apple Developer ID
certificate and notarization credentials:

- `APPLE_CERTIFICATE` → `env: APPLE_CERTIFICATE: ${{ secrets.APPLE_CERTIFICATE }}`
- `APPLE_CERTIFICATE_PASSWORD` → `env: APPLE_CERTIFICATE_PASSWORD: ${{ secrets.APPLE_CERTIFICATE_PASSWORD }}`
- `APPLE_SIGNING_IDENTITY` → `env: APPLE_SIGNING_IDENTITY: ${{ secrets.APPLE_SIGNING_IDENTITY }}`
- `APPLE_ID` → `env: APPLE_ID: ${{ secrets.APPLE_ID }}`
- `APPLE_PASSWORD` → `env: APPLE_PASSWORD: ${{ secrets.APPLE_PASSWORD }}`
- `APPLE_TEAM_ID` → `env: APPLE_TEAM_ID: ${{ secrets.APPLE_TEAM_ID }}`

## Release flow

```bash
cd app
npm run version:bump -- 0.2.0
cd ..
git add -A
git commit -m "chore(release): v0.2.0"
git tag v0.2.0
git push origin main v0.2.0
```

Pushing the `v*` tag runs `.github/workflows/release.yml`, which builds
macOS (Apple Silicon + Intel), Linux and Windows bundles, signs the updater
artifacts, and publishes `latest.json` on the GitHub Release. Release asset
names are human-readable by OS/architecture, for example:
`Robo-H-0.2.3-macOS-Apple-Silicon-aarch64.dmg`,
`Robo-H-0.2.3-macOS-Intel-x64.dmg`,
`Robo-H-0.2.3-Windows-x64-Setup.exe`,
`Robo-H-0.2.3-Linux-amd64.AppImage`. Windows releases only build NSIS (the
updater uses it); `.sig` files are not uploaded separately because signatures
are embedded in `latest.json`. Installed apps poll:

`https://github.com/haitham-al-mughrabi/EasyRF/releases/latest/download/latest.json`

The first build containing the updater must be installed manually once. Every
later release updates in place and restarts the app.

## Manual verification

- Build locally with signing env set:
  ```bash
  export TAURI_SIGNING_PRIVATE_KEY="$HOME/.tauri/roboh-updater.key"
  export TAURI_SIGNING_PRIVATE_KEY_PASSWORD=""
  cd app && npm run tauri build
  ```
- The bundle directory should contain the updater artifact and `.sig` files
  (for example `Robo-H.app.tar.gz` + `.sig` on macOS, `*-setup.exe` + `.sig` on
  Windows, `*.AppImage` + `.sig` on Linux).
- In the installed app: **Settings → Updates → Check for updates**.
