const { app, BrowserWindow, ipcMain, Menu, shell } = require("electron");
const fs = require("fs");
const path = require("path");

function getConfigPath() {
  return path.join(app.getPath("userData"), "campusflow-desktop-config.json");
}

function readConfig() {
  try {
    const raw = fs.readFileSync(getConfigPath(), "utf8");
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.serverUrl === "string") {
      return parsed;
    }
  } catch {
    // First-run launcher state
  }
  return { serverUrl: "", defaultEntry: "/app" };
}

function isValidHttpUrl(candidate) {
  try {
    const parsed = new URL(candidate);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1024,
    minHeight: 680,
    title: "CampusFlow OS Desktop",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  const cfg = readConfig();
  if (isValidHttpUrl(cfg.serverUrl)) {
    const entry = typeof cfg.defaultEntry === "string" && cfg.defaultEntry.startsWith("/") ? cfg.defaultEntry : "/app";
    const target = `${cfg.serverUrl.replace(/\/+$/, "")}${entry}`;
    mainWindow.loadURL(target);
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
          label: "Change Campus Server URL",
          click: () => {
            if (mainWindow) {
              mainWindow.loadFile(path.join(__dirname, "launcher.html"));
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
  const serverUrl = String(payload?.serverUrl || "").trim().replace(/\/+$/, "");
  const defaultEntry = String(payload?.defaultEntry || "/app").trim();
  if (!isValidHttpUrl(serverUrl)) {
    return { ok: false, error: "Please enter a valid http:// or https:// CampusFlow URL." };
  }
  const safeEntry = defaultEntry.startsWith("/") ? defaultEntry : "/app";
  fs.writeFileSync(getConfigPath(), JSON.stringify({ serverUrl, defaultEntry: safeEntry }, null, 2));
  if (mainWindow) {
    mainWindow.loadURL(`${serverUrl}${safeEntry}`);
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
