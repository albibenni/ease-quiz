use serde::Serialize;
use std::process::Command;

#[derive(Serialize)]
struct AgyStatus { authenticated: bool, skills: Vec<String> }

fn shell(command: &str) -> Command {
    let mut process = Command::new("/bin/zsh");
    process.arg("-lc").arg(command);
    process
}

#[tauri::command]
fn agy_status() -> Result<AgyStatus, String> {
    let available = shell("command -v agy >/dev/null 2>&1").status().map_err(|error| error.to_string())?.success();
    if !available { return Ok(AgyStatus { authenticated: false, skills: vec![] }); }
    // agy discovers skills from the same locations as an interactive session.
    let skills = shell("find .agents ~/.agents ~/.gemini ~/.codex/skills -type f -name SKILL.md -exec dirname {} \\; 2>/dev/null | xargs -n1 basename | sort -u")
        .output().map_err(|error| error.to_string())?;
    let list = String::from_utf8_lossy(&skills.stdout).lines().map(String::from).collect();
    // `agy agents` exits successfully only after its configured session/auth services can start.
    let authenticated = shell("agy agents >/dev/null 2>&1").status().map(|s| s.success()).unwrap_or(false);
    Ok(AgyStatus { authenticated, skills: list })
}

#[tauri::command]
fn run_in_ghostty(command: String) -> Result<(), String> {
    if (command != "agy" && !command.starts_with("agy ")) || command.contains('\n') || command.contains('\r') {
        return Err("Only a single agy command can be opened".into());
    }
    let status = Command::new("open").args(["-na", "Ghostty", "--args", "-e", "/bin/zsh", "-lc", &command]).status().map_err(|error| format!("Could not open Ghostty: {error}"))?;
    if status.success() { Ok(()) } else { Err("Ghostty could not be opened".into()) }
}

fn main() {
    tauri::Builder::default().plugin(tauri_plugin_dialog::init()).invoke_handler(tauri::generate_handler![agy_status, run_in_ghostty]).run(tauri::generate_context!()).expect("error while running Ease Quiz");
}
