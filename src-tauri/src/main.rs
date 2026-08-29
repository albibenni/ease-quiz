use serde::Serialize;
use std::env;
use std::process::Command;

#[derive(Serialize)]
struct AgyStatus {
    agy_available: bool,
    authenticated: bool,
    terminal_available: bool,
    skills: Vec<String>,
    codex_available: bool,
    codex_authenticated: bool,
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

fn is_supported_command(command: &str) -> bool {
    command == "agy"
        || command.starts_with("agy ")
        || command == "codex login"
        || command.starts_with("codex exec ")
}

#[cfg(target_os = "macos")]
fn terminal_script(command: &str) -> String {
    let escaped_command = command.replace('\\', "\\\\").replace('"', "\\\"");
    format!(
        "tell application \"Terminal\"\nactivate\ndo script \"{escaped_command}\"\nend tell"
    )
}

#[tauri::command]
fn engine_status() -> Result<AgyStatus, String> {
    let available = shell("command -v agy >/dev/null 2>&1")
        .status()
        .map_err(|error| error.to_string())?
        .success();
    #[cfg(target_os = "macos")]
    let terminal_available = shell("test -d /System/Applications/Utilities/Terminal.app || test -d /Applications/Utilities/Terminal.app")
        .status()
        .map(|status| status.success())
        .unwrap_or(false);
    #[cfg(not(target_os = "macos"))]
    let terminal_available = shell("command -v x-terminal-emulator >/dev/null 2>&1")
        .status()
        .map(|status| status.success())
        .unwrap_or(false);
    let codex_available = shell("command -v codex >/dev/null 2>&1")
        .status()
        .map(|status| status.success())
        .unwrap_or(false);
    let codex_authenticated = codex_available
        && shell("codex login status >/dev/null 2>&1")
            .status()
            .map(|status| status.success())
            .unwrap_or(false);
    // agy discovers skills from the same locations as an interactive session.
    let skills = shell("find .agents ~/.agents ~/.gemini ~/.codex/skills -type f -name SKILL.md -exec dirname {} \\; 2>/dev/null | xargs -n1 basename | sort -u")
        .output().map_err(|error| error.to_string())?;
    let list = String::from_utf8_lossy(&skills.stdout)
        .lines()
        .map(String::from)
        .collect();
    // `agy agents` exits successfully only after its configured session/auth services can start.
    let authenticated = available
        && shell("agy agents >/dev/null 2>&1")
            .status()
            .map(|s| s.success())
            .unwrap_or(false);
    Ok(AgyStatus {
        agy_available: available,
        authenticated,
        terminal_available,
        skills: list,
        codex_available,
        codex_authenticated,
    })
}

#[tauri::command]
fn run_in_terminal(command: String) -> Result<(), String> {
    if !is_supported_command(&command)
        || command.contains('\n')
        || command.contains('\r')
    {
        return Err("Only a single supported AI command can be opened".into());
    }
    let terminal_command = command_for_terminal(&command);

    #[cfg(target_os = "macos")]
    {
        let script = terminal_script(&terminal_command);
        let status = Command::new("osascript")
            .args(["-e", &script])
            .status()
            .map_err(|error| format!("Could not open Terminal: {error}"))?;

        if status.success() {
            return Ok(());
        }
        return Err("Terminal could not be opened".into());
    }

    #[cfg(not(target_os = "macos"))]
    {
        Command::new("x-terminal-emulator")
            .env("PATH", augmented_path())
            .args(["-e", "/bin/bash", "-lc", &terminal_command])
            .spawn()
            .map_err(|error| format!("Could not open the terminal: {error}"))?;
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::is_supported_command;

    #[cfg(target_os = "macos")]
    use super::terminal_script;

    #[test]
    fn accepts_only_supported_ai_engine_commands() {
        assert!(is_supported_command("agy --prompt 'Create a quiz'"));
        assert!(is_supported_command("codex exec 'Create a quiz'"));
        assert!(is_supported_command("codex login"));
        assert!(!is_supported_command("rm -rf /"));
    }

    #[cfg(target_os = "macos")]
    #[test]
    fn launches_the_preinstalled_macos_terminal() {
        assert!(terminal_script("echo quiz").starts_with("tell application \"Terminal\""));
    }
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![engine_status, run_in_terminal])
        .run(tauri::generate_context!())
        .expect("error while running Ease Quiz");
}
