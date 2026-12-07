# CampusFlow OS Desktop Application (`desktop/`)

Openable desktop application for School/College Admins, Principals, Office Clerks, and Platform Operators.

## Features
- Secure Electron desktop container (`contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`)
- First-run **Institution Connector** (`launcher.html`) saves each campus's Cloud or Self-Hosted server URL locally in userData
- Direct launch options for **Admin Studio** (`/app/institution-admin/studio`), **Role-Routed ERP** (`/app`), or **Seller Console** (`/seller`)
- Menu action to switch institutions or reload workspace cleanly

## Local Development Run
```bash
cd desktop
npm install
npm start
```

## Build Installers (Windows `.exe`, macOS `.dmg`, Linux `.AppImage`)
```bash
cd desktop
npm install
npm run dist:win    # produces NSIS Windows installer in desktop/dist/
npm run dist:mac    # produces macOS DMG in desktop/dist/
npm run dist:linux  # produces Linux AppImage in desktop/dist/
```
