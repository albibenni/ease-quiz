# Ease Quiz

A macOS Tauri wrapper for `agy` and Ghostty. Select a skill, describe the quiz in plain language, choose an output directory, and launch the resulting `agy --add-dir <directory> --prompt "/<skill> <request>"` command in Ghostty.

## Start

```sh
pnpm install
pnpm tauri dev
```

`agy` and Ghostty must already be installed. If authentication is required, use **Sign in with agy** to open its normal interactive flow in Ghostty.

## Local macOS tools

```sh
make install  # install locked dependencies
make check    # frontend build + Rust check
make dev      # run the app
make macos    # generate .app and .dmg under src-tauri/target/release/bundle/
```

## Git flow and releases

- Create a `feat/<name>` or `fix/<name>` branch from `main`.
- Run `make check`, push, and open a pull request. The **CI** workflow validates macOS, TypeScript, and Rust on every PR and push to `main`.
- Merge to `main` after CI is green.
- Update the version in `package.json` and `src-tauri/tauri.conf.json`, then create and push a matching tag: `git tag v0.1.0 && git push origin v0.1.0`.
- The **Release macOS** workflow builds the `.app` and `.dmg`, then attaches them to the GitHub Release.

The initial release is unsigned. For a smooth first-launch experience outside the App Store, add Apple Developer signing and notarization credentials to GitHub Actions before distributing publicly.
