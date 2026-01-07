# Claude Plans

A lightweight macOS menu bar app for browsing your Claude Code plans.

![Claude Plans Screenshot](https://github.com/user-attachments/assets/placeholder.png)

## Features

- **Menu bar app** - Lives in your toolbar, one click to open
- **Browse plans** - See all your plans from `~/.claude/plans/`
- **Date grouping** - Plans organized by Today, Yesterday, This Week, etc.
- **Markdown rendering** - Full syntax highlighting for code blocks
- **Native feel** - Built with Tauri for a lightweight, fast experience (~10MB)

## Installation

### Download

Download the latest `.dmg` from [Releases](https://github.com/acstener/claude-plans/releases).

### Build from source

Requirements:
- Node.js 18+
- Rust (install via [rustup](https://rustup.rs))

```bash
git clone https://github.com/acstener/claude-plans.git
cd claude-plans
npm install
npm run tauri build
```

The app will be at `src-tauri/target/release/bundle/macos/Claude Plans.app`

## Development

```bash
npm run tauri dev
```

## Tech Stack

- **Tauri 2** - Rust backend, system tray integration
- **React** - Frontend UI
- **Vite** - Build tool
- **react-markdown** - Markdown rendering

## License

MIT
