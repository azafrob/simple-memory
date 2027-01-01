// The memory kind (`simple-memory.memory`): a short text the agents at and below its place read in their prompt and
// keep. Additive: a project's session gets the general one (seeded in Pi) and its project's. It has no `make`: only the
// plugin's server code makes one, so a project has one at most. Data only: every facet imports it.

import {
	arr,
	editor,
	type IdOf,
	method,
	obj,
	oneOf,
	participant,
	type Static,
	str,
	viewer,
} from "@earendil-works/pi-roam/v1";
import { messages } from "./messages.ts";
import { memoryPlugin } from "./plugin.ts";

export { messages } from "./messages.ts";

/** The longest memory, in UTF-16 code units: all of it is in every request of every session it reaches. */
export const MEMORY_MAX = 8000;

/** The longest note one `append` takes. */
export const NOTE_MAX = 1000;

/** Which memory: the one of the whole Pi, or a project's. */
export const Scope = oneOf("general", "project");
export type Scope = Static<typeof Scope>;

/** An exact replacement: `old` occurs exactly once in the text it applies to; an empty `new` deletes it. */
export const Edit = obj({ old: str({ min: 1, max: MEMORY_MAX }), new: str({ max: MEMORY_MAX }) });
export type Edit = Static<typeof Edit>;

export const Edits = arr(Edit, { min: 1, max: 50 });

export const MemoryKind = memoryPlugin.thing("memory", {
	version: 1,
	state: { text: str(), scope: Scope },
	methods: {
		/** Adds `note` as a list item at the end; one already there, word for word, changes nothing. */
		append: method(obj({ note: str({ min: 1, max: NOTE_MAX }) })),
		/** Applies `edits` in order, all or none. */
		edit: method(obj({ edits: Edits })),
		/** Replaces the whole text, unless it is no longer `base`, the text the writer started from. */
		set: method(obj({ text: str({ max: MEMORY_MAX }), base: str() })),
	},
	ticks: {
		read: { label: messages.message("tickRead"), gives: ["text", "scope"], atLeast: viewer },
		// A session's agents are Participants of what comes from above, which is what lets them keep it. People need
		// Editor where it lives, so someone invited to one session can't rewrite what every session reads.
		write: {
			label: messages.message("tickWrite"),
			gives: ["read", "append", "edit", "set"],
			atLeast: { people: editor, agents: participant },
		},
	},
	seed: { name: "General memory", input: {} },
});

/** A memory's id. */
export type MemoryId = IdOf<typeof MemoryKind>;
export const MemoryId = str<MemoryId>();
