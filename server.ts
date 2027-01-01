// The memory kind on the server: a text per memory, kept by the base and retired with its memory; and where a session's
// memories are (`SessionMemories`), which makes a project's the first time its agents save something.

import {
	allow,
	type Context,
	constant,
	defineFacet,
	deny,
	invalid,
	type PiRoamPrincipal,
	str,
	Workspace,
	type WorkspaceId,
} from "@earendil-works/pi-roam/v1";
import { Project } from "@earendil-works/pi-roam/v1/coding";
import { makeThing, OneThing, ServerRuntime, Things, thingIdFor, thingServer } from "@earendil-works/pi-roam/v1/server";
import { type MemoryId, MemoryKind } from "./contract.ts";
import { messages } from "./messages.ts";
import { SessionMemories } from "./own.ts";
import { memoryPlugin } from "./plugin.ts";
import { appended, edited } from "./text.ts";

/** Every memory's text. */
const Text = memoryPlugin.thingValue(MemoryKind, "text", { version: 1, schema: str(), empty: "" });

export default defineFacet((host) => {
	thingServer(host, MemoryKind, {
		values: [Text],
		implement: ({ thing, self }) => {
			const text = Text.at(self, thing);
			const seeded = self.get(OneThing, { kind: MemoryKind.name }).thing;
			return {
				text: () => text.value,
				scope: () => self.derive([seeded], ([general]) => (general === thing ? "general" : "project")),
				append: ({ note }, ctx) => text.update((now) => appended(now, note), ctx),
				edit: ({ edits }, ctx) => text.update((now) => edited(now, edits), ctx),
				set: ({ text: next, base }, ctx) =>
					text.update((now) => {
						if (now === base) return next;
						throw invalid("args", "simple-memory: the memory changed since it was read", {
							message: messages.message("changedMeanwhile"),
						});
					}, ctx),
			};
		},
	});

	host.serve(
		SessionMemories,
		(_params, principal, { session }, self) => {
			const runtime = self.registry(ServerRuntime);
			return {
				locate: async ({ make }, ctx) => {
					const things = await ctx.get(Things, {});
					const pi = await things.pi({}, ctx);
					const seeded = await ctx.get(OneThing, { kind: MemoryKind.name });
					// The seeded thing of this kind: a memory's id.
					const general = seeded.thing.value as MemoryId;
					const project = await projectOf(runtime.value.host, principal, session, ctx);
					if (project === undefined) return { general, project: null };
					// Keyed by the project: two sessions saving at once get the same memory.
					const id = thingIdFor(pi, MemoryKind, project.workspace);
					if ((await things.kindOf({ thing: id }, ctx)) !== null) return { general, project: { memory: id } };
					if (!make) return { general, project: { memory: null } };
					const { thing } = await makeThing(
						things,
						MemoryKind,
						{
							workspace: project.workspace,
							name: `${project.name.slice(0, 190)} memory`,
							input: {},
							by: { kind: "agent", session },
							key: project.workspace,
						},
						ctx,
					);
					return { general, project: { memory: thing } };
				},
			};
		},
		{
			admit: (_params, principal) =>
				constant(
					principal.kind === "worker"
						? allow({ session: principal.session })
						: deny("simple-memory: a session's agents only"),
				),
		},
	);
});

/**
 * The project nearest above `session`, walked up as the session itself (`principal`), which holds every place above it,
 * inert at least: nothing the caller says decides where a memory is made. `undefined`: in no project.
 */
function projectOf(
	host: ServerRuntime["host"],
	principal: PiRoamPrincipal,
	session: WorkspaceId,
	context: Context,
): Promise<{ readonly workspace: WorkspaceId; readonly name: string } | undefined> {
	return host.root(
		async (ctx) => {
			let at: WorkspaceId | null = session;
			while (at !== null) {
				const place: { kind: string; name: string; parent: WorkspaceId | null } = (
					await ctx.get(Workspace, { workspace: at })
				).info.value;
				if (place.kind === Project.name) return { workspace: at, name: place.name };
				at = place.parent;
			}
			return undefined;
		},
		context,
		{ principal },
	);
}
