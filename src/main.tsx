import { invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";
import { useCallback, useEffect, useMemo, useState } from "react";
import "./styles.css";

type Settings = {
  language: "en" | "it";
  theme: "light" | "dark";
  outputDirectory: string;
  selectedSkill: string;
  sourceFile: string;
};
const defaultSettings: Settings = {
  language: "en",
  theme: "light",
  outputDirectory: "",
  selectedSkill: "quiz-master",
  sourceFile: "",
};
const translations = {
  en: {
    title: "Ease Quiz",
    subtitle: "Generate learning material without terminal syntax.",
    language: "Language",
    theme: "Theme",
    light: "Light",
    dark: "Dark",
    checking: "Checking agy…",
    unavailable: "agy is not available",
    ghosttyMissing: "Ghostty is not installed",
    ready: "agy is ready",
    needsSignIn: "agy needs sign-in",
    refresh: "Refresh",
    signIn: "Sign in with agy",
    skill: "Skill",
    request: "What should agy create?",
    requestPlaceholder: "e.g. Do 10 quiz questions about neuroscience",
    outputDirectory: "Output directory",
    outputPlaceholder: "Choose where the .md files should go",
    sourceFile: "Source file",
    sourcePlaceholder: "Select a file for agy to use as context",
    choose: "Choose…",
    clear: "Clear",
    commandPreview: "Command preview",
    run: "Run in Ghostty",
    hint: "The output folder and the source file’s folder are passed to agy as workspaces. The chosen skill receives the source file path as context and writes its Markdown output to the output folder.",
    chooseSource: "Choose a source file before running agy.",
    openingLogin: "Opening Ghostty for agy login…",
    opening: "Opening Ghostty…",
    loginOpened: "Ghostty opened—finish signing in, then refresh.",
    requestOpened: "Ghostty opened with your request.",
    openFailed: "Could not open Ghostty",
  },
  it: {
    title: "Ease Quiz",
    subtitle:
      "Genera materiale di studio senza usare la sintassi del terminale.",
    language: "Lingua",
    theme: "Tema",
    light: "Chiaro",
    dark: "Scuro",
    checking: "Verifica di agy…",
    unavailable: "agy non è disponibile",
    ghosttyMissing: "Ghostty non è installato",
    ready: "agy è pronto",
    needsSignIn: "agy richiede l’accesso",
    refresh: "Aggiorna",
    signIn: "Accedi con agy",
    skill: "Skill",
    request: "Cosa deve creare agy?",
    requestPlaceholder: "ad es. Crea 10 domande di quiz sulle neuroscienze",
    outputDirectory: "Cartella di output",
    outputPlaceholder: "Scegli dove salvare i file .md",
    sourceFile: "File sorgente",
    sourcePlaceholder: "Seleziona un file da usare come contesto per agy",
    choose: "Scegli…",
    clear: "Cancella",
    commandPreview: "Anteprima del comando",
    run: "Esegui in Ghostty",
    hint: "La cartella di output e quella del file sorgente vengono passate ad agy come spazi di lavoro. La skill scelta riceve il percorso del file sorgente come contesto e scrive l’output Markdown nella cartella di output.",
    chooseSource: "Scegli un file sorgente prima di eseguire agy.",
    openingLogin: "Apertura di Ghostty per l’accesso ad agy…",
    opening: "Apertura di Ghostty…",
    loginOpened: "Ghostty è aperto: completa l’accesso, quindi aggiorna.",
    requestOpened: "Ghostty è aperto con la tua richiesta.",
    openFailed: "Impossibile aprire Ghostty",
  },
} as const;
const shellQuote = (value: string) => `'${value.replace(/'/g, `'"'"'`)}'`;
const parentDirectory = (path: string) =>
  path.slice(0, Math.max(path.lastIndexOf("/"), path.lastIndexOf("\\")));

function App() {
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [skills, setSkills] = useState<string[]>([]);
  const [prompt, setPrompt] = useState("Do 10 quiz questions");
  const [status, setStatus] = useState<string>(translations.en.checking);
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const t = translations[settings.language];
  const command = useMemo(() => {
    const oneLinePrompt = prompt.replace(/[\r\n]+/g, " ").trim();
    const dir = settings.outputDirectory
      ? ` --add-dir ${shellQuote(settings.outputDirectory)}`
      : "";
    const sourceDirectory = settings.sourceFile
      ? ` --add-dir ${shellQuote(parentDirectory(settings.sourceFile))}`
      : "";
    const sourceInstruction = settings.sourceFile
      ? ` Use this selected source file as context: ${settings.sourceFile}`
      : "";
    return `agy${dir}${sourceDirectory} --prompt ${shellQuote(`/${settings.selectedSkill} ${oneLinePrompt}${sourceInstruction}`)}`;
  }, [prompt, settings]);

  const refresh = useCallback(async () => {
    const result = await invoke<{
      authenticated: boolean;
      ghostty_available: boolean;
      skills: string[];
    }>("agy_status");
    setSkills(result.skills);
    setNeedsSignIn(result.ghostty_available && !result.authenticated);
    setSettings((current) => ({
      ...current,
      selectedSkill: result.skills.includes(current.selectedSkill)
        ? current.selectedSkill
        : result.skills[0] || "quiz-master",
    }));
    setStatus(
      !result.ghostty_available
        ? t.ghosttyMissing
        : result.authenticated
          ? t.ready
          : t.needsSignIn,
    );
  }, [t]);
  useEffect(() => {
    void refresh().catch(() => setStatus(t.unavailable));
  }, [refresh, t.unavailable]);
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
  useEffect(() => {
    document.documentElement.lang = settings.language;
  }, [settings.language]);
  async function chooseFolder() {
    const folder = await open({ directory: true, multiple: false });
    if (typeof folder === "string")
      setSettings((s) => ({ ...s, outputDirectory: folder }));
  }
  async function chooseSourceFile() {
    const file = await open({ directory: false, multiple: false });
    if (typeof file === "string") {
      setSettings((current) => ({ ...current, sourceFile: file }));
    }
  }
  async function run(login = false) {
    if (!login && !settings.sourceFile) {
      setStatus(t.chooseSource);
      return;
    }
    try {
      setStatus(login ? t.openingLogin : t.opening);
      await invoke("run_in_ghostty", { command: login ? "agy" : command });
      setStatus(login ? t.loginOpened : t.requestOpened);
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      setStatus(`${t.openFailed}: ${detail}`);
    }
  }
  return (
    <main data-theme={settings.theme}>
      <header>
        <h1>{t.title}</h1>
        <p>{t.subtitle}</p>
      </header>
      <label>
        {t.language}
        <select
          value={settings.language}
          onChange={(event) =>
            setSettings((current) => ({
              ...current,
              language: event.target.value as Settings["language"],
            }))
          }
        >
          <option value="en">English</option>
          <option value="it">Italiano</option>
        </select>
      </label>
      <label>
        {t.theme}
        <select
          value={settings.theme}
          onChange={(event) =>
            setSettings((current) => ({
              ...current,
              theme: event.target.value as Settings["theme"],
            }))
          }
        >
          <option value="light">{t.light}</option>
          <option value="dark">{t.dark}</option>
        </select>
      </label>
      <section aria-live="polite" aria-atomic="true" role="status">
        <strong>Status: {status}</strong>
        <button onClick={() => void refresh()}>{t.refresh}</button>
        {needsSignIn && (
          <button onClick={() => void run(true)}>{t.signIn}</button>
        )}
      </section>
      <label>
        {t.skill}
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
        {t.request}
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={t.requestPlaceholder}
        />
      </label>
      <label>
        {t.outputDirectory}
        <div className="row">
          <input
            value={settings.outputDirectory}
            readOnly
            placeholder={t.outputPlaceholder}
          />
          <button onClick={() => void chooseFolder()}>{t.choose}</button>
        </div>
      </label>
      <label>
        {t.sourceFile}
        <div className="row">
          <input
            value={settings.sourceFile}
            readOnly
            placeholder={t.sourcePlaceholder}
          />
          <button onClick={() => void chooseSourceFile()}>{t.choose}</button>
          {settings.sourceFile && (
            <button
              aria-label={t.clear}
              onClick={() =>
                setSettings((current) => ({ ...current, sourceFile: "" }))
              }
            >
              {t.clear}
            </button>
          )}
        </div>
      </label>
      <label>
        {t.commandPreview}
        <code>{command}</code>
      </label>
      <button
        className="run"
        disabled={
          !settings.outputDirectory ||
          !settings.sourceFile ||
          !prompt.trim() ||
          !settings.selectedSkill
        }
        onClick={() => void run()}
      >
        {t.run}
      </button>
      <p className="hint">{t.hint}</p>
    </main>
  );
}
export default App;

import { createRoot } from "react-dom/client";

createRoot(document.getElementById("root")!).render(<App />);
