// The maker of the plugin's names, in a module that imports nothing of the plugin's (no cycles).

import { plugin } from "@earendil-works/pi-roam/v1";

/** The maker of the plugin's names: each is `simple-memory.<short>`. */
export const memoryPlugin = plugin("simple-memory");
