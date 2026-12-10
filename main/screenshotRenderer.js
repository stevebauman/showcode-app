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

    async function request(action, input) {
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
            result.reject(new Error("Showcode's screenshot renderer timed out."));
        }, 30_000);

        window.webContents.ipc.handle("screenshot-input", () => ({action, input}));
        window.webContents.ipc.once("screenshot-result", (_event, {value, error}) => {
            if (error) {
                result.reject(new Error(error));
            } else {
                result.resolve(value);
            }
        });
        window.webContents.once("render-process-gone", (_event, {reason}) => {
            result.reject(new Error(`Showcode's screenshot renderer stopped (${reason}).`));
        });

        try {
            const [, value] = await Promise.all([window.loadURL(url), result.promise]);

            return value;
        } finally {
            clearTimeout(timeout);
            window.destroy();
        }
    }

    async function renderScreenshot(input) {
        const image = await request("render", input);

        if (!image?.startsWith("data:image/png;base64,")) {
            throw new Error("Showcode could not capture a PNG.");
        }

        return image;
    }

    return {
        renderScreenshot,
        listRenderOptions: (kind) => request("list-options", {kind}),
    };
}
