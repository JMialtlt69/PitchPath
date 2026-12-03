# Pitch Path: How to Run (cheat sheet)

Project folder: `C:\xampp\htdocs\PitchPath`
- `pitch-path-source` = the code you edit (open this in VS Code)
- `pitch-path` = the demo copy that XAMPP shows

---

## 1. Show the demo (most common)
1. Open the **XAMPP Control Panel** and click **Start** next to **Apache** (it turns green).
2. Open **Chrome or Edge**. Paste this into the **address bar** at the top and press Enter:
   `http://localhost/PitchPath/pitch-path/`
3. Press **Ctrl + F5** if you see an old version.
4. Click once on the page so sound can play.

## 2. Work on the code (live preview)
1. Open VS Code: **File > Open Folder** and choose `C:\xampp\htdocs\PitchPath\pitch-path-source`.
2. Open the terminal: **Terminal > New Terminal**.
3. Type:
   ```
   npm run dev
   ```
4. Paste `http://localhost:5173` into the browser's address bar. The page updates by itself every time you save a file.
5. To stop: click the terminal and press **Ctrl + C**.

## 3. Update the demo after changing code
Type these in the **VS Code terminal**, one line at a time. If `npm run dev` is still running, press **Ctrl + C** first.
```
npm run build
Remove-Item -Recurse -Force ..\pitch-path
Copy-Item -Recurse .\dist ..\pitch-path
```
Then do step 1 again to view it.

---

## If something goes wrong
| Problem | Fix |
|---|---|
| "running scripts is disabled" | Run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once, then type Y |
| Blank page | Use the `http://localhost/...` link. Don't double-click `index.html`. |
| Page doesn't load | Check that Apache is green in XAMPP |
| No sound | Click the page first, then check Settings > Volume/Mute |
| Old version showing | Press Ctrl + F5 |

## Demo tips
- **Settings > Unlock all units** lets you jump to any unit.
- **History > Reset all progress** gives you a clean start.
- Keys **1–5** answer a question; **Enter** goes to the next one.
