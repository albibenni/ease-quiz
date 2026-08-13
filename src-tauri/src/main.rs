use serde::Serialize;
use std::env;
use std::process::Command;

#[derive(Serialize)]
struct AgyStatus {
    authenticated: bool,
    ghostty_available: bool,
    skills: Vec<String>,
}

fn augmented_path() -> String {
    let home = env::var("HOME").unwrap_or_default();
    let current_path = env::var("PATH").unwrap_or_default();
    format!("{home}/.local/bin:{current_path}")
}

fn shell(command: &str) -> Command {
    #[cfg(target_os = "macos")]
    let mut process = Command::new("/bin/zsh");
    #[cfg(not(target_os = "macos"))]
    let mut process = Command::new("/bin/bash");
    process
        .env("PATH", augmented_path())
        .arg("-lc")
        .arg(command);
    process
}

fn command_for_terminal(command: &str) -> String {
    format!(
        "{command}; exit_code=$?; printf '\\n\\nEase Quiz finished (exit code %s). Press Enter to close.' \"$exit_code\"; read -r"
    )
}

#[tauri::command]
fn agy_status() -> Result<AgyStatus, String> {
    let available = shell("command -v agy >/dev/null 2>&1")
        .status()
        .map_err(|error| error.to_string())?
        .success();
    #[cfg(target_os = "macos")]
    let ghostty_available = shell("test -d /Applications/Ghostty.app")
        .status()
        .map(|status| status.success())
        .unwrap_or(false);
    #[cfg(not(target_os = "macos"))]
    let ghostty_available = shell("command -v ghostty >/dev/null 2>&1")
        .status()
        .map(|status| status.success())
        .unwrap_or(false);
    if !available {
        return Ok(AgyStatus {
            authenticated: false,
            ghostty_available,
            skills: vec![],
        });
    }
    // agy discovers skills from the same locations as an interactive session.
    let skills = shell("find .agents ~/.agents ~/.gemini ~/.codex/skills -type f -name SKILL.md -exec dirname {} \\; 2>/dev/null | xargs -n1 basename | sort -u")
        .output().map_err(|error| error.to_string())?;
    let list = String::from_utf8_lossy(&skills.stdout)
        .lines()
        .map(String::from)
        .collect();
    // `agy agents` exits successfully only after its configured session/auth services can start.
    let authenticated = shell("agy agents >/dev/null 2>&1")
        .status()
        .map(|s| s.success())
        .unwrap_or(false);
    Ok(AgyStatus {
        authenticated,
        ghostty_available,
        skills: list,
    })
}

#[tauri::command]
fn run_in_ghostty(command: String) -> Result<(), String> {
    if (command != "agy" && !command.starts_with("agy "))
        || command.contains('\n')
        || command.contains('\r')
    {
        return Err("Only a single agy command can be opened".into());
    }
    let terminal_command = command_for_terminal(&command);

    #[cfg(target_os = "macos")]
    {
        let status = Command::new("open")
            .args([
                "-na",
                "Ghostty",
                "--args",
                "-e",
                "/bin/zsh",
                "-lc",
                &terminal_command,
            ])
            .status()
            .map_err(|error| format!("Could not open Ghostty: {error}"))?;

        if status.success() {
            return Ok(());
        }
        return Err("Ghostty could not be opened".into());
    }

    #[cfg(not(target_os = "macos"))]
    {
        Command::new("ghostty")
            .env("PATH", augmented_path())
            .args(["-e", "/bin/bash", "-lc", &terminal_command])
            .spawn()
            .map_err(|error| format!("Could not open Ghostty: {error}"))?;
        Ok(())
    }
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![agy_status, run_in_ghostty])
        .run(tauri::generate_context!())
        .expect("error while running Ease Quiz");
}
