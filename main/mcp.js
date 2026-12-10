import {mkdtemp, writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {app} from "electron";
import {McpServer} from "@modelcontextprotocol/sdk/server/mcp.js";
import {StdioServerTransport} from "@modelcontextprotocol/sdk/server/stdio.js";
import {z} from "zod";
import {screenshotSettings} from "./screenshotSettings.js";

export async function startMcpServer({renderScreenshot, listRenderOptions}) {
    const server = new McpServer({name: "showcode", version: app.getVersion()});
    const transport = new StdioServerTransport();

    const lineNumbers = z.array(z.number().int().min(1).max(20_000)).max(20_000);
    const optionKind = z.enum(["themes", "languages", "backgrounds", "fonts", "scenes"]);

    server.registerTool(
        "list_render_options",
        {
            description:
                "Find language, theme, background, font, and scene IDs for render_code_screenshot.",
            annotations: {readOnlyHint: true},
            inputSchema: {
                kind: optionKind.describe("Which options to list."),
                query: z
                    .string()
                    .max(100)
                    .optional()
                    .describe("Filter by ID, display name, or alias."),
            },
            outputSchema: {
                kind: optionKind,
                options: z.array(
                    z.object({
                        id: z.string(),
                        label: z.string(),
                        aliases: z.array(z.string()).optional(),
                    }),
                ),
            },
        },
        async ({kind, query = ""}) => {
            const options = await listRenderOptions(kind);
            const term = normalizeOption(query);
            const matching = options.filter(({id, label, aliases = []}) =>
                [id, label, ...aliases].some((value) => normalizeOption(value).includes(term)),
            );
            const result = {kind, options: matching};

            return {
                content: [{type: "text", text: JSON.stringify(result)}],
                structuredContent: result,
            };
        },
    );

    server.registerTool(
        "render_code_screenshot",
        {
            description:
                "Render a styled PNG screenshot with Showcode. Use list_render_options to find built-in IDs.",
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
                    .optional()
                    .describe(
                        "Showcode theme ID from list_render_options. Defaults to the scene theme or github-dark.",
                    ),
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
                added: lineNumbers.optional().describe("One-based line numbers to mark as added."),
                removed: lineNumbers
                    .optional()
                    .describe("One-based line numbers to mark as removed."),
                focused: lineNumbers.optional().describe("One-based line numbers to focus."),
                settings: screenshotSettings.optional(),
            },
        },
        async (input) => {
            const dataUrl = await renderScreenshot(input).catch((error) => {
                if (/^(Language|Theme) .+ (?:not found|not included)/.test(error.message)) {
                    throw new Error(
                        `${error.message} Use list_render_options to find a supported ID.`,
                        {
                            cause: error,
                        },
                    );
                }

                throw error;
            });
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

function normalizeOption(value) {
    return value.toLowerCase().replace(/[\s_-]+/g, "");
}
