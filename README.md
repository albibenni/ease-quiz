# Ease Quiz

A Tauri wrapper for `agy` and Codex. Select an AI tool and skill, describe the quiz in plain language, choose an output directory, and launch the resulting command in the system terminal.

## Start

```sh
pnpm install
pnpm tauri dev
```

The selected AI tool (`agy` or the Codex CLI) must already be installed. Ease Quiz uses Terminal on macOS and `x-terminal-emulator` on Linux. If authentication is required, use the matching **Sign in** action to open its normal interactive flow in that terminal.

## Local build tools

```sh
make install  # install locked dependencies
make check    # frontend build + Rust check
make dev      # run the app
make arch     # create a local Arch package with makepkg
make arch-install # create it and install it with pacman
make linux    # generate .deb and AppImage bundles on Linux
make macos    # generate .app and .dmg under src-tauri/target/release/bundle/
```

## Arch Linux / AUR-style package

The project includes [aur/PKGBUILD](aur/PKGBUILD) for a local, AUR-style
package. `make arch` packages the current local checkout (including uncommitted
changes) without installing it. `make arch-install` also installs build
dependencies and the resulting package through `pacman`. The package is in
`aur/`.

`agy` and the Codex CLI are optional runtime dependencies: Ease Quiz starts, but
needs one of them to launch quiz-generation requests. A Linux terminal emulator
that provides `x-terminal-emulator` is also required.

Install the build prerequisites once:

```sh
sudo pacman -S --needed base-devel rust nodejs pnpm
```

## Git flow and releases

- Create a `feat/<name>` or `fix/<name>` branch from `main`.
- Run `make check`, push, and open a pull request. The **CI** workflow validates macOS, TypeScript, and Rust on every PR and push to `main`.
- Merge to `main` after CI is green.
- Update the version in `package.json` and `src-tauri/tauri.conf.json`, then create and push a matching tag: `git tag v0.1.0 && git push origin v0.1.0`.
- The **Release macOS** workflow builds the `.app` and `.dmg`, then attaches them to the GitHub Release.

The initial release is unsigned. For a smooth first-launch experience outside the App Store, add Apple Developer signing and notarization credentials to GitHub Actions before distributing publicly.
