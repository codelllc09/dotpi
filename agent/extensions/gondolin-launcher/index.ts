/**
 * gondolin-launcher — `pi --gondolin` starts the session with the Gondolin
 * micro-VM sandbox: the seven built-in tools route into the VM, the host
 * cwd is mounted at /workspace.
 *
 * No-op unless --gondolin is present. The same argv signal makes
 * pi-taskwatcher's autobg yield its bash takeover (defer mode), so no
 * PI_AUTOBG_BASH=off is needed.
 *
 * Requires ~/.pi/agent/extensions-available/gondolin (the official example
 * extension, copied out of the auto-discovery directory).
 */
import os from "node:os";
import path from "node:path";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

const GONDOLIN_INDEX = path.join(
	os.homedir(),
	".pi",
	"agent",
	"extensions-available",
	"gondolin",
	"index.ts",
);

export default async function (pi: ExtensionAPI) {
	pi.registerFlag("gondolin", {
		description:
			"Start with the Gondolin micro-VM sandbox (built-in tools route into the VM; cwd mounted at /workspace; implies autobg defer mode)",
		type: "boolean",
		default: false,
	});
	// getFlag() returns the default inside the factory, so use the argv
	// signal directly — the same signal autobg's defer mode checks.
	if (!process.argv.includes("--gondolin")) return;
	const gondolin = await import(GONDOLIN_INDEX);
	await gondolin.default(pi);
}
