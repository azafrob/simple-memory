// What the plugin's own facets share: where a session's memories are. Held by a session's worker only.

import { bool, method, nul, obj, Server, SessionId, union } from "@earendil-works/pi-roam/v1";
import { MemoryId } from "./contract.ts";
import { memoryPlugin } from "./plugin.ts";

/** The memories of the session whose worker holds it. */
export const SessionMemories = memoryPlugin.remote("session-memories", {
	version: 1,
	params: {},
	hostAddress: () => Server(),
	admission: obj({ session: SessionId }),
	state: {},
	methods: {
		/**
		 * The general memory, and the nearest project's: `project` is `null` outside any project, its `memory` `null`
		 * while it has none. With `make`, a project without one gets it.
		 */
		locate: method(
			obj({ make: bool() }),
			obj({ general: MemoryId, project: union([obj({ memory: union([MemoryId, nul()]) }), nul()]) }),
		),
	},
});
