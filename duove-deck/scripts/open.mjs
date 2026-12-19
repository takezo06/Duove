import { spawn } from "node:child_process";
import { resolve } from "node:path";

// Opens the built deck (one offline file) in the default browser
const file = resolve("dist/index.html");
const cmd = process.platform === "darwin" ? "open" : process.platform === "win32" ? "explorer" : "xdg-open";
spawn(cmd, [file], { detached: true, stdio: "ignore" }).unref();
console.log(`Opened ${file}. Press F for full screen, P for the presenter window.`);
