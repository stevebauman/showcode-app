import path from "node:path";
import {app, BrowserWindow} from "electron";
import serve from "electron-serve";

export function createScreenshotRenderer() {
    const devServerUrl = process.env.DEV_SERVER_URL;
    const partition = "showcode-mcp";
    if (!devServerUrl) {
        serve({directory: "showcode/.output/public", partition});
    }

    const url = new URL("/desktop/generator/", devServerUrl || "app://-").href;

    // The stdio connection owns the lifetime of this process.
    app.on("window-all-closed", () => {});

    return async (input) => {
        await app.whenReady();

        const window = new BrowserWindow({
            show: false,
            webPreferences: {
                partition,
                preload: path.join(import.meta.dirname, "screenshotPreload.cjs"),
                backgroundThrottling: false,
                contextIsolation: true,
                nodeIntegration: false,
                sandbox: true,
            },
        });

        const result = Promise.withResolvers();
        const timeout = setTimeout(() => {
            result.reject(new Error("Showcode timed out while rendering the screenshot."));
        }, 30_000);

        window.webContents.ipc.handle("screenshot-input", () => input);
        window.webContents.ipc.once("screenshot-result", (_event, {image, error}) => {
            if (error) {
                result.reject(new Error(error));
            } else if (image?.startsWith("data:image/png;base64,")) {
                result.resolve(image);
            } else {
                result.reject(new Error("Showcode could not capture a PNG."));
            }
        });
        window.webContents.once("render-process-gone", (_event, {reason}) => {
            result.reject(new Error(`Showcode's screenshot renderer stopped (${reason}).`));
        });

        try {
            const [, image] = await Promise.all([window.loadURL(url), result.promise]);

            return image;
        } finally {
            clearTimeout(timeout);
            window.destroy();
        }
    };
}
