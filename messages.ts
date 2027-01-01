// The texts people read: the ticks' labels, the Settings part, the refusals.

import { memoryPlugin } from "./plugin.ts";

export const messages = memoryPlugin.messages({
	en: {
		kindTitle: "Memory",
		tickRead: "Read",
		tickWrite: "Write",
		aboutGeneral: "Agents read this in every session, and keep it up to date.",
		aboutProject: "Agents read this in this project's sessions, and keep it up to date.",
		text: "Memory",
		empty: "Nothing remembered yet.",
		used: (used: number, max: number) => `${used} of ${max} characters`,
		save: "Save",
		discard: "Discard changes",
		keepMine: "Keep my version",
		changedMeanwhile: "This memory changed while you were editing. Saving is paused so nothing is lost.",
		tooLong: (length: number, max: number) => `This memory would be ${length} characters long; the limit is ${max}.`,
	},
});
