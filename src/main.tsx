import { invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";
import { useCallback, useEffect, useMemo, useState } from "react";
import "./styles.css";

type Settings = { outputDirectory: string; selectedSkill: string };
const defaultSettings: Settings = {
  outputDirectory: "",
  selectedSkill: "quiz-master",
};
const shellQuote = (value: string) => `'${value.replace(/'/g, `'"'"'`)}'`;

function App() {
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [skills, setSkills] = useState<string[]>([]);
  const [prompt, setPrompt] = useState("Do 10 quiz questions");
  const [status, setStatus] = useState("Checking agy…");
  const command = useMemo(() => {
    const dir = settings.outputDirectory
      ? ` --add-dir ${shellQuote(settings.outputDirectory)}`
      : "";
    return `agy${dir} --prompt ${shellQuote(`/${settings.selectedSkill} ${prompt}`)}`;
  }, [prompt, settings]);

  const refresh = useCallback(async () => {
    const result = await invoke<{ authenticated: boolean; skills: string[] }>(
      "agy_status",
    );
    setSkills(result.skills);
    setSettings((current) => ({
      ...current,
      selectedSkill: result.skills.includes(current.selectedSkill)
        ? current.selectedSkill
        : result.skills[0] || "quiz-master",
    }));
    setStatus(result.authenticated ? "agy is ready" : "agy needs sign-in");
  }, []);
  useEffect(() => {
    void refresh().catch(() => setStatus("agy is not available"));
  }, [refresh]);
  useEffect(() => {
    const saved = window.localStorage.getItem("ease-quiz-settings");
    if (saved) {
      try {
        setSettings({ ...defaultSettings, ...JSON.parse(saved) });
      } catch {
        /* Ignore invalid local preferences. */
      }
    }
  }, []);
  useEffect(() => {
    window.localStorage.setItem("ease-quiz-settings", JSON.stringify(settings));
  }, [settings]);
  async function chooseFolder() {
    const folder = await open({ directory: true, multiple: false });
    if (typeof folder === "string")
      setSettings((s) => ({ ...s, outputDirectory: folder }));
  }
  async function run(login = false) {
    await invoke("run_in_ghostty", { command: login ? "agy" : command });
    setStatus(
      login
        ? "Ghostty opened—finish signing in, then refresh."
        : "Ghostty opened with your request.",
    );
  }
  return (
    <main>
      <header>
        <h1>Ease Quiz</h1>
        <p>Generate learning material without terminal syntax.</p>
      </header>
      <section>
        <strong>Status: {status}</strong>
        <button onClick={() => void refresh()}>Refresh</button>
        {status.includes("sign-in") && (
          <button onClick={() => void run(true)}>Sign in with agy</button>
        )}
      </section>
      <label>
        Skill
        <select
          value={settings.selectedSkill}
          onChange={(e) =>
            setSettings((s) => ({ ...s, selectedSkill: e.target.value }))
          }
        >
          {skills.map((skill) => (
            <option key={skill}>{skill}</option>
          ))}
        </select>
      </label>
      <label>
        What should agy create?
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="e.g. Do 10 quiz questions about neuroscience"
        />
      </label>
      <label>
        Output directory
        <div className="row">
          <input
            value={settings.outputDirectory}
            readOnly
            placeholder="Choose where the .md files should go"
          />
          <button onClick={() => void chooseFolder()}>Choose…</button>
        </div>
      </label>
      <label>
        Command preview<code>{command}</code>
      </label>
      <button
        className="run"
        disabled={
          !settings.outputDirectory || !prompt.trim() || !settings.selectedSkill
        }
        onClick={() => void run()}
      >
        Run in Ghostty
      </button>
      <p className="hint">
        The selected directory is passed to agy as its workspace. The chosen
        skill receives your plain-language request and writes its Markdown
        output there.
      </p>
    </main>
  );
}
export default App;

import { createRoot } from "react-dom/client";

createRoot(document.getElementById("root")!).render(<App />);
