.DEFAULT_GOAL := help

.PHONY: help install check build arch arch-install linux macos dev

help:
	@echo "make install  Install dependencies"
	@echo "make check    Type-check the frontend and Rust backend"
	@echo "make build    Build the frontend"
	@echo "make arch     Build an Arch Linux package with makepkg"
	@echo "make arch-install  Build and install the Arch package with pacman"
	@echo "make linux    Build Linux .deb and AppImage bundles"
	@echo "make macos    Build macOS .app and .dmg bundles (macOS only)"
	@echo "make dev      Run the app in development mode"

install:
	pnpm install --frozen-lockfile

check:
	pnpm lint
	pnpm build
	cd src-tauri && cargo check

build:
	pnpm build

arch:
	tar --exclude='./.git' --exclude='./aur' --exclude='*/node_modules' --exclude='*/dist' --exclude='*/target' --transform='s,^\.,ease-quiz-0.1.0,' -czf /tmp/ease-quiz-0.1.0.tar.gz .
	mv /tmp/ease-quiz-0.1.0.tar.gz aur/
	cd aur && makepkg --force --cleanbuild

arch-install:
	tar --exclude='./.git' --exclude='./aur' --exclude='*/node_modules' --exclude='*/dist' --exclude='*/target' --transform='s,^\.,ease-quiz-0.1.0,' -czf /tmp/ease-quiz-0.1.0.tar.gz .
	mv /tmp/ease-quiz-0.1.0.tar.gz aur/
	cd aur && makepkg --syncdeps --install --force --cleanbuild

linux:
	pnpm exec tauri build --bundles deb appimage

macos:
	pnpm exec tauri build

dev:
	pnpm tauri dev
