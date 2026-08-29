# Ease Quiz

A Tauri wrapper for `agy`, Codex, and Ghostty. Select an AI tool and skill, describe the quiz in plain language, choose an output directory, and launch the resulting command in Ghostty.

## Start

```sh
pnpm install
pnpm tauri dev
```

The selected AI tool (`agy` or the Codex CLI) and Ghostty must already be installed. Linux runs Ghostty with `/bin/bash`; macOS uses `/bin/zsh`. If authentication is required, use the matching **Sign in** action to open its normal interactive flow in Ghostty.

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

`ghostty` and `agy` are optional runtime dependencies: Ease Quiz starts, but
needs both to launch quiz-generation requests.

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
