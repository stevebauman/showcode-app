import {mkdtemp, writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {app} from "electron";
import {McpServer} from "@modelcontextprotocol/sdk/server/mcp.js";
import {StdioServerTransport} from "@modelcontextprotocol/sdk/server/stdio.js";
import {z} from "zod";

export async function startMcpServer(renderScreenshot) {
    const server = new McpServer({name: "showcode", version: app.getVersion()});
    const transport = new StdioServerTransport();

    server.registerTool(
        "render_code_screenshot",
        {
            description: "Render a styled PNG screenshot of a source code snippet with Showcode.",
            inputSchema: {
                code: z.string().min(1).max(20_000).describe("The source code to display."),
                language: z
                    .string()
                    .min(1)
                    .max(80)
                    .describe("Shiki language ID, such as php or typescript."),
                theme: z
                    .string()
                    .min(1)
                    .max(100)
                    .regex(/^[a-z0-9][a-z0-9_-]*$/i)
                    .default("github-dark")
                    .describe("Showcode theme ID, such as one-dark-pro."),
                title: z
                    .string()
                    .max(120)
                    .default("")
                    .describe("Optional title displayed above the code."),
                pixelRatio: z
                    .number()
                    .min(1)
                    .max(3)
                    .default(2)
                    .describe("PNG resolution multiplier."),
            },
        },
        async (input) => {
            const dataUrl = await renderScreenshot(input);
            const data = dataUrl.slice("data:image/png;base64,".length);
            const png = Buffer.from(data, "base64");
            const directory = await mkdtemp(path.join(tmpdir(), "showcode-"));
            const file = path.join(directory, "screenshot.png");

            await writeFile(file, png);

            return {
                content: [
                    {type: "text", text: `PNG saved to ${file}`},
                    {type: "image", mimeType: "image/png", data},
                ],
                structuredContent: {path: file},
            };
        },
    );

    process.stdin.once("end", () => app.quit());
    await server.connect(transport);
}
