import {z} from "zod";

const pixels = z.number().min(0).max(8192);
const offset = z.number().min(-8192).max(8192);
const dimension = z.number().int().min(1).max(8192);
const opacity = z.number().min(0).max(1);
const channel = z.number().int().min(0).max(255);
const color = z.strictObject({
    red: channel,
    green: channel,
    blue: channel,
    alpha: opacity.default(1),
});
const assetId = z.string().min(1).max(100);

export const screenshotSettings = z
    .strictObject({
        scene: assetId.describe(
            "Built-in scene preset ID from list_render_options. Defaults to none.",
        ),
        background: assetId.describe(
            "Built-in background ID from list_render_options. Use transparent for an alpha background. Applies with scene none.",
        ),
        backgroundColor: color.describe(
            "Solid RGBA background for scene none. Overrides the background preset.",
        ),
        themeOpacity: opacity.describe("Code window opacity. Defaults to 1."),
        fontFamily: assetId.describe(
            "Built-in font ID from list_render_options. Defaults to font-mono-lisa.",
        ),
        fontSize: pixels.min(1).describe("Code font size in CSS pixels. Defaults to 16."),
        lineHeight: pixels.min(1).describe("Code line height in CSS pixels. Defaults to 24."),
        showLineNumbers: z.boolean().describe("Show line numbers. Defaults to false."),

        width: dimension.describe(
            "Exact canvas width in CSS pixels. Automatically fits when omitted.",
        ),
        height: dimension.describe(
            "Exact canvas height in CSS pixels. Automatically fits when omitted.",
        ),
        aspectRatio: z
            .array(dimension)
            .length(2)
            .describe(
                "Canvas width-to-height ratio, such as [16, 9]. Applies when at most one dimension is supplied.",
            ),
        position: z
            .enum(["center", "top", "bottom", "left", "right"])
            .describe("Window alignment on the canvas."),
        scale: z
            .number()
            .min(0.1)
            .max(10)
            .describe("Window scale. Applies with scene none and defaults to 1."),
        lockWindowPaddingX: pixels.describe(
            "Total extra horizontal space in a fitted canvas. Defaults to 96 pixels.",
        ),
        lockWindowPaddingY: pixels.describe(
            "Total extra vertical space in a fitted canvas. Defaults to 96 pixels.",
        ),
        padding: pixels.describe("Linked code window padding in CSS pixels."),
        paddingTop: pixels.describe("Top window padding. Setting a side unlinks window padding."),
        paddingRight: pixels.describe("Right window padding."),
        paddingBottom: pixels.describe("Bottom window padding."),
        paddingLeft: pixels.describe("Left window padding."),
        marginTop: pixels.describe("Top window margin."),
        marginRight: pixels.describe("Right window margin."),
        marginBottom: pixels.describe("Bottom window margin."),
        marginLeft: pixels.describe("Left window margin."),

        showHeader: z.boolean().describe("Show the code window header."),
        showHeaderAccent: z
            .boolean()
            .describe("Show the header accent when the header is visible."),
        showTitle: z.boolean().describe("Show the title when the header is visible."),
        showMenu: z.boolean().describe("Show the window controls when the header is visible."),
        showColorMenu: z.boolean().describe("Use coloured window controls when they are visible."),
        headerTitleColor: color.describe("RGBA title colour for a built-in scene."),

        showBorder: z.boolean().describe("Show a border around the code window."),
        borderWidth: pixels.describe("Border width in CSS pixels."),
        borderColor: color.describe("Border colour when the border is enabled."),
        borderRadius: pixels.describe("Linked corner radius in CSS pixels."),
        borderRadiusTopLeft: pixels.describe(
            "Top-left radius. Setting a corner unlinks the radii.",
        ),
        borderRadiusTopRight: pixels.describe("Top-right radius."),
        borderRadiusBottomRight: pixels.describe("Bottom-right radius."),
        borderRadiusBottomLeft: pixels.describe("Bottom-left radius."),

        showShadow: z.boolean().describe("Show a shadow underneath the code window."),
        shadowX: offset.describe("Horizontal shadow offset."),
        shadowY: offset.describe("Vertical shadow offset."),
        shadowBlur: pixels.describe("Shadow blur in CSS pixels."),
        shadowSpread: offset.describe("Shadow spread in CSS pixels."),
        shadowColor: color.describe("Shadow colour when enabled."),

        showShine: z.boolean().describe("Show the code window shine."),
        shineWidth: z
            .number()
            .min(0)
            .max(100)
            .describe("Shine width as a percentage of the window."),
        shineHeight: pixels.describe("Shine height in CSS pixels."),
        shineOpacity: opacity.describe("Shine opacity."),

        showSocialBadge: z.boolean().describe("Show the social badge."),
        socialType: z
            .enum(["x", "twitter", "github", "facebook", "linkedin"])
            .describe("Social badge icon."),
        socialUsername: z.string().max(30).describe("Username displayed on the badge."),
        socialDisplayName: z.string().max(30).describe("Display name shown on the badge."),
        socialPosition: z
            .enum([
                "inside-left",
                "inside-center",
                "inside-right",
                "bottom-left",
                "bottom-center",
                "bottom-right",
            ])
            .describe("Badge alignment and placement relative to the window."),
        socialBorderRadius: pixels.describe("Social badge corner radius."),
    })
    .partial()
    .describe("Built-in styling overrides for the screenshot.");
