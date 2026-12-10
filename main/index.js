import {app} from "electron";
import {__DARWIN__} from "./platform.js";
import {createScreenshotRenderer} from "./screenshotRenderer.js";

if (process.argv.includes("--mcp")) {
    const renderScreenshot = createScreenshotRenderer();
    const {startMcpServer} = await import("./mcp.js");

    await startMcpServer(renderScreenshot);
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
