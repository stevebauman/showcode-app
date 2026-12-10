import {app} from "electron";
import {__DARWIN__} from "./platform.js";
import {createScreenshotRenderer} from "./screenshotRenderer.js";

const isMcp = process.argv.includes("--mcp");

if (__DARWIN__) {
    // The app bundle starts as an accessory so MCP launches never register a Dock icon.
    app.setActivationPolicy(isMcp ? "accessory" : "regular");
}

if (isMcp) {
    const renderer = createScreenshotRenderer();
    const {startMcpServer} = await import("./mcp.js");

    await startMcpServer(renderer);
} else {
    // On macOS, keep the app active until the user quits explicitly.
    app.on("window-all-closed", () => {
        if (!__DARWIN__) {
            app.quit();
        }
    });

    await import("./desktop.js");
    await import("./menu.js");
    await import("./mainWindow.js");
}
