.DEFAULT_GOAL := help

.PHONY: help install check build macos dev

help:
	@echo "make install  Install dependencies"
	@echo "make check    Type-check the frontend and Rust backend"
	@echo "make build    Build the frontend"
	@echo "make macos    Build macOS .app and .dmg bundles"
	@echo "make dev      Run the macOS app in development mode"

install:
	pnpm install --frozen-lockfile

check:
	pnpm lint
	pnpm build
	cd src-tauri && cargo check

build:
	pnpm build

macos:
	pnpm tauri build -- --bundles app,dmg

dev:
	pnpm tauri dev
