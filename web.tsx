// The memory on the page: configuration, edited on its Settings face.

import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { DraftIcon, thingPage } from "@earendil-works/pi-roam/v1/web";
import { MemoryKind } from "./contract.ts";
import { MEMORY_READ, MemorySettings } from "./memory-settings.tsx";
import { messages } from "./messages.ts";

export default defineFacet((_host, self) => {
	thingPage(self, MemoryKind, {
		title: messages.message("kindTitle"),
		icon: DraftIcon,
		views: [],
		configuration: true,
		settings: { component: MemorySettings, read: MEMORY_READ },
	});
	self.contribute(Translations, messages.translations);
});
