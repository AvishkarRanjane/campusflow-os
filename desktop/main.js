const { app, BrowserWindow, ipcMain, Menu, shell } = require("electron");
const fs = require("fs");
const path = require("path");

const DEFAULT_SERVER_URL = "https://campusflow-os-green.vercel.app";

// Support separate institution installations/profiles on the same machine via --profile=<slug>
const profileArg = process.argv.find((arg) => arg.startsWith("--profile="));
if (profileArg) {
  const safeProfile = profileArg.slice("--profile=".length).replace(/[^a-zA-Z0-9_-]/g, "");
  if (safeProfile) {
    app.setPath("userData", path.join(app.getPath("appData"), "campusflow-desktop-profiles", safeProfile));
  }
}

function getConfigPath() {
  return path.join(app.getPath("userData"), "campusflow-desktop-config.json");
}

function isValidHttpUrl(candidate) {
  try {
    const parsed = new URL(candidate);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function readConfig() {
  try {
    const raw = fs.readFileSync(getConfigPath(), "utf8");
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") {
      return {
        serverUrl: isValidHttpUrl(parsed.serverUrl) ? parsed.serverUrl.replace(/\/+$/, "") : DEFAULT_SERVER_URL,
        defaultEntry: typeof parsed.defaultEntry === "string" ? parsed.defaultEntry : "/install",
        institutionSlug: typeof parsed.institutionSlug === "string" ? parsed.institutionSlug : "",
        institutionName: typeof parsed.institutionName === "string" ? parsed.institutionName : "",
        institutionId: typeof parsed.institutionId === "string" ? parsed.institutionId : "",
      };
    }
  } catch {
    // First-run desktop state
  }
  return {
    serverUrl: DEFAULT_SERVER_URL,
    defaultEntry: "/install",
    institutionSlug: "",
    institutionName: "",
    institutionId: "",
  };
}

function writeConfig(nextCfg) {
  fs.mkdirSync(path.dirname(getConfigPath()), { recursive: true });
  fs.writeFileSync(getConfigPath(), JSON.stringify(nextCfg, null, 2));
}

let mainWindow = null;

function createWindow() {
  const cfg = readConfig();
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1024,
    minHeight: 680,
    title: cfg.institutionName ? `${cfg.institutionName} — CampusFlow OS Desktop` : "CampusFlow OS Desktop",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  if (cfg.institutionSlug) {
    const loginEntry =
      cfg.defaultEntry && cfg.defaultEntry !== "/install" && cfg.defaultEntry.startsWith("/")
        ? cfg.defaultEntry
        : `/app/login?inst=${encodeURIComponent(cfg.institutionSlug)}`;
    mainWindow.loadURL(`${cfg.serverUrl}${loginEntry}`);
  } else {
    mainWindow.loadFile(path.join(__dirname, "launcher.html"));
  }

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isValidHttpUrl(url)) {
      shell.openExternal(url);
    }
    return { action: "deny" };
  });
}

function buildMenu() {
  const template = [
    {
      label: "CampusFlow",
      submenu: [
        {
          label: "Setup Wizard / Switch Institution",
          click: () => {
            if (mainWindow) {
              mainWindow.loadFile(path.join(__dirname, "launcher.html"));
            }
          },
        },
        {
          label: "New Institution Installation",
          click: () => {
            const cfg = readConfig();
            const cleared = { ...cfg, institutionSlug: "", institutionName: "", institutionId: "", defaultEntry: "/install" };
            writeConfig(cleared);
            if (mainWindow) {
              mainWindow.setTitle("CampusFlow OS Desktop");
              mainWindow.loadURL(`${cleared.serverUrl}/install`);
            }
          },
        },
        {
          label: "Reload Workspace",
          accelerator: "CmdOrCtrl+R",
          click: () => mainWindow && mainWindow.reload(),
        },
        { type: "separator" },
        { role: "quit" },
      ],
    },
    { role: "editMenu" },
    { role: "viewMenu" },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

ipcMain.handle("campusflow:get-config", () => readConfig());

ipcMain.handle("campusflow:connect", (_event, payload) => {
  const prev = readConfig();
  const rawServer = String(payload?.serverUrl || prev.serverUrl || DEFAULT_SERVER_URL)
    .trim()
    .replace(/\/+$/, "");
  const defaultEntry = String(payload?.defaultEntry || "/install").trim();
  if (!isValidHttpUrl(rawServer)) {
    return { ok: false, error: "Please enter a valid http:// or https:// CampusFlow URL." };
  }
  const safeEntry = defaultEntry.startsWith("/") ? defaultEntry : "/install";
  const next = { ...prev, serverUrl: rawServer, defaultEntry: safeEntry };
  writeConfig(next);
  if (mainWindow) {
    mainWindow.loadURL(`${rawServer}${safeEntry}`);
  }
  return { ok: true };
});

ipcMain.handle("campusflow:bind-institution", (_event, payload) => {
  const prev = readConfig();
  const slug = String(payload?.slug || "").trim();
  const name = String(payload?.name || "").trim();
  const id = String(payload?.id || "").trim();
  if (!slug || !name) {
    return { ok: false };
  }
  const next = {
    ...prev,
    institutionSlug: slug,
    institutionName: name,
    institutionId: id,
    defaultEntry: `/app/login?inst=${encodeURIComponent(slug)}`,
  };
  writeConfig(next);
  if (mainWindow) {
    mainWindow.setTitle(`${name} — CampusFlow OS Desktop`);
  }
  return { ok: true };
});

ipcMain.handle("campusflow:reset-binding", () => {
  const prev = readConfig();
  const next = { ...prev, institutionSlug: "", institutionName: "", institutionId: "", defaultEntry: "/install" };
  writeConfig(next);
  if (mainWindow) {
    mainWindow.setTitle("CampusFlow OS Desktop");
  }
  return { ok: true };
});

app.whenReady().then(() => {
  buildMenu();
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
