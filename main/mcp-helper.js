import {readFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import {Client} from "@modelcontextprotocol/sdk/client/index.js";
import {StdioClientTransport} from "@modelcontextprotocol/sdk/client/stdio.js";
import {screenshotResult, startMcpServer} from "./mcp.js";

const {version} = JSON.parse(
    await readFile(fileURLToPath(new URL("../package.json", import.meta.url)), "utf8"),
);
const options = JSON.parse(
    await readFile(
        fileURLToPath(new URL("../showcode/.output/public/mcp-options.json", import.meta.url)),
        "utf8",
    ),
);

await startMcpServer({
    version,
    listRenderOptions: (kind) => options[kind],
    render: renderScreenshot,
});

async function renderScreenshot(input, signal) {
    const client = new Client({name: "showcode-mcp-helper", version});
    const transport = new StdioClientTransport({
        command: process.execPath,
        args: ["--mcp"],
        // Pass the file path from the renderer to avoid sending the PNG over two stdio connections.
        env: {SHOWCODE_MCP_FILE_ONLY: "1"},
    });

    let result;
    try {
        signal.throwIfAborted();
        await client.connect(transport, {signal, timeout: 10_000});
        result = await client.callTool(
            {name: "render_code_screenshot", arguments: input},
            undefined,
            {
                signal,
                timeout: 45_000,
            },
        );
    } finally {
        await client.close();
    }

    if (result.isError) {
        return result;
    }

    const {path} = result.structuredContent;
    const image = await readFile(path);

    return screenshotResult(path, image.toString("base64"));
}
