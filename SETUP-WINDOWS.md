# Pitch Path: Full Windows Setup

Run every command in **PowerShell** (Start menu > type "PowerShell" > Enter), unless a step says otherwise.
Lines that start with `#` are notes. Don't type them.

The zip contains:

| Folder | What it is | Use it for |
|---|---|---|
| `pitch-path` | Ready-to-run build (plain JS) | XAMPP demo, no Node needed |
| `pitch-path-source` | TypeScript + Vite project | Editing and building the code |

---

## Step 1. Install the tools (one time)

**Option A: download installers**
- Node.js **LTS**: https://nodejs.org (Windows Installer, keep the defaults)
- VS Code: https://code.visualstudio.com
- XAMPP: https://www.apachefriends.org (install to `C:\xampp`)
- Git (optional, for GitHub): https://git-scm.com

**Option B: install with winget (Node, VS Code, Git)**
```powershell
winget install OpenJS.NodeJS.LTS
winget install Microsoft.VisualStudioCode
winget install Git.Git
```
XAMPP has no reliable winget package. Use the installer from Option A.

**Close PowerShell and open a new window**, then check the installs:
```powershell
node -v
npm -v
code --version
git --version
```
Each command should print a version number. If you see "not recognized", restart your PC and try again.

---

## Step 2. Unzip the project

```powershell
# Assumes the zip is in your Downloads folder
Expand-Archive -Path "$HOME\Downloads\PitchPath.zip" -DestinationPath "$HOME\Documents" -Force
cd "$HOME\Documents\PitchPath"
dir
```
You should see `pitch-path`, `pitch-path-source` and `SETUP-WINDOWS.md`.

---

## Step 3. Quick demo on XAMPP (no Node needed)

```powershell
# Copy the ready build into htdocs (replaces any old copy)
Remove-Item -Recurse -Force "C:\xampp\htdocs\pitch-path" -ErrorAction SilentlyContinue
Copy-Item -Recurse "$HOME\Documents\PitchPath\pitch-path" "C:\xampp\htdocs\pitch-path"

# Open the XAMPP Control Panel
Start-Process "C:\xampp\xampp-control.exe"
```
In the Control Panel, click **Start** next to **Apache**. Its name turns green when it's running.

```powershell
# Open the game
Start-Process "http://localhost/pitch-path/"
```

---

## Step 4. Developer setup (VS Code + Vite)

```powershell
cd "$HOME\Documents\PitchPath\pitch-path-source"
code .
```
In VS Code, open **Terminal > New Terminal** (shortcut: Ctrl + `). Run the rest of these commands there.

**Allow npm to run (one time).** PowerShell blocks npm scripts by default:
```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
# Type Y and press Enter if it asks
```

**Install packages (one time).** This needs internet and creates a `node_modules` folder:
```powershell
npm install
```

**Run the dev server:**
```powershell
npm run dev
```
Ctrl + click the link it prints (usually http://localhost:5173). The page reloads by itself when you save a file. Press **Ctrl + C** to stop the server.

---

## Step 5. Everyday commands

| Command | What it does |
|---|---|
| `npm run dev` | Starts the dev server with live reload |
| `npm run typecheck` | Checks types only (no output = no errors) |
| `npm run build` | Type-checks, then builds the site into `dist` |
| `npm run preview` | Serves the `dist` build at http://localhost:4173 |

`npm run build` stops if there is a type error. That makes a good live demo of TypeScript's type checking.

---

## Step 6. Put your new build on XAMPP

Run these from inside `pitch-path-source`:
```powershell
npm run build
Remove-Item -Recurse -Force "C:\xampp\htdocs\pitch-path" -ErrorAction SilentlyContinue
Copy-Item -Recurse ".\dist" "C:\xampp\htdocs\pitch-path"
Start-Process "http://localhost/pitch-path/"
```
Apache must be running (see Step 3).

---

## Step 7. Save to GitHub (optional)

Create an **empty** repo on github.com first (no README), then run:
```powershell
cd "$HOME\Documents\PitchPath\pitch-path-source"
git init
git add .
git commit -m "chore: initial pitch path prototype"
git branch -M main
git remote add origin https://github.com/<your-username>/<repo-name>.git
git push -u origin main
```
`node_modules` and `dist` are already excluded by `.gitignore`.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `npm` / `node` is not recognized | Close and reopen PowerShell or VS Code. If that doesn't work, restart your PC. |
| "running scripts is disabled" | Run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once. |
| Blank page | Open it through `http://localhost/...`, not by double-clicking `index.html`. |
| Apache won't start (port 80 busy) | Close Skype, IIS or VMware, or in XAMPP go to Apache > Config > `httpd.conf`, change `Listen 80` to `Listen 8080`, then open http://localhost:8080/pitch-path/ |
| `npm install` fails | Check your internet connection, then run `npm cache clean --force` and `npm install` again. |
| No sound | Click anywhere on the page first (a browser rule), then check Mute and Volume in Settings and your PC volume. |
| Old version still shows | Press Ctrl + F5 to hard-refresh. |

## Demo tips
- **Settings > Unlock all units** lets you jump to any unit.
- **History > Reset all progress** clears saved data before a fresh demo.
- Keys **1–5** pick an answer; **Enter** goes to the next question.

## Project layout (source)
```
pitch-path-source/
  index.html          entry page
  package.json        npm scripts and dependencies
  tsconfig.json       strict TypeScript settings
  vite.config.ts      base "./" so the build works in any folder
  src/
    main.ts           starts the app
    style.css         themes and layout
    engine/           noteMath.ts, Difficulty.ts, Question.ts, generators.ts, Minigame.ts
    audio/            Synth.ts   (Web Audio, no sound files)
    state/            Ledger.ts  (attempt records: add, list, delete, reset), Settings.ts
    data/             lessons.ts, glossary.ts
    ui/               App.ts, Ladder.ts, dom.ts
```
