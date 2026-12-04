[README.md](https://github.com/user-attachments/files/35843422/README.md)
# Pitch Path: Group Guide

A TypeScript music theory game for CS15L. This guide covers how to set it up, run it, and share your changes.

## 1. Install (one time)
- **Node.js LTS**: https://nodejs.org
- **Git**: https://git-scm.com
- **VS Code**: https://code.visualstudio.com
- **XAMPP** (optional, for the Apache demo): https://www.apachefriends.org

Open a new PowerShell window and check each one prints a version:
```powershell
node -v
npm -v
git --version
```
If `npm` says *"running scripts is disabled"*, run this once:
```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

Accept the collaborator invite from GitHub (check your email or notifications). You can't push until you do.

## 2. Clone and run
```powershell
cd C:\xampp\htdocs
git clone https://github.com/JMialtlt69/PitchPath.git
cd PitchPath\pitch-path-source
npm install
npm run dev
```
Open **http://localhost:5173**. The page reloads when you save a file. Press **Ctrl + C** to stop the server.

**Apache demo:** start Apache in XAMPP, then open **http://localhost/PitchPath/pitch-path/**

## 3. Daily workflow
Run these from the `PitchPath` folder.

**Before you start, get the latest code:**
```powershell
git checkout main
git pull
```

**Make a branch for your task:**
```powershell
git checkout -b feat/short-task-name
```

**Save and upload your work:**
```powershell
git add .
git commit -m "feat: what you changed"
git push -u origin feat/short-task-name
```
After the first push on a branch, plain `git push` is enough.

**Propose your change:** on GitHub, click **Compare & pull request**, describe what you changed, and create the pull request. A groupmate reviews it and merges it into `main`.

## 4. Before you push
```powershell
cd pitch-path-source
npm run build
```
This must finish with no errors. To update the Apache demo copy as well:
```powershell
Remove-Item -Recurse -Force ..\pitch-path
Copy-Item -Recurse .\dist ..\pitch-path
```

## 5. Rules
- Don't push directly to `main`. Use a branch and a pull request.
- Run `git pull` before starting work, to avoid conflicts.
- Commit message prefixes: `feat:` new feature, `fix:` bug fix, `docs:` documentation, `chore:` setup or cleanup.
- Never commit `node_modules`, `dist` or videos. `.gitignore` already blocks them.

## 6. Where things are
```
pitch-path-source/src/
  engine/   music logic and question generators
  audio/    sound (Web Audio)
  state/    saved history and settings
  data/     lesson text and glossary
  ui/       screens and pitch ladder
```

## Common problems
| Problem | Fix |
|---|---|
| `git push` returns error 403 | Accept the collaborator invite, or sign in to the right GitHub account |
| Merge conflict | Open the file in VS Code, choose **Accept Current**, **Accept Incoming** or **Both**, then `git add .` and `git commit` |
| Blank page | Open it through `http://localhost`, not by double-clicking `index.html` |
| No sound | Click the page once first, then check Settings > Volume |
