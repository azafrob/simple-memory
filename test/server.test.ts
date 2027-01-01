// The memory kind on the server: who may read and write, writes at once, and a person's save over a newer text.

import assert from "node:assert/strict";
import { afterEach, beforeEach, it } from "node:test";
import { fileURLToPath } from "node:url";
import { BACKGROUND_CONTEXT as context, until } from "@earendil-works/pi-roam/v1";
import { type KindServer, kindServer, refused, within } from "@earendil-works/pi-roam/v1/testing";
import { MemoryKind } from "../contract.ts";
import { memoryPlugin } from "../plugin.ts";
import memoryServer from "../server.ts";

const ROOT = fileURLToPath(new URL("../", import.meta.url));

let k: KindServer<typeof MemoryKind>;
beforeEach(async () => {
	k = await kindServer({ name: memoryPlugin.name, root: ROOT, server: memoryServer }, MemoryKind, context);
});
afterEach(() => k.close());

it("keeps every note of writes at once, across a reload", async () => {
	const ann = await k.person("Ann");
	const memory = await k.thingIn(k.pi);
	await k.holding(ann, k.pi, memory, async (ref, ctx) => {
		await Promise.all(["one", "two", "three"].map((note) => ref.append!({ note }, ctx)));
	});
	await k.reload();
	await k.holding(ann, k.pi, memory, async (ref, ctx) => {
		await until(ref.text!, (text) => text !== "", within("the text", ctx));
		assert.deepEqual(ref.text!.value.split("\n").sort(), ["- one", "- three", "- two"]);
		assert.equal(ref.scope!.value, "project", "not the seeded one");
	});
});

it("refuses a save over a newer text", async () => {
	const ann = await k.person("Ann");
	const memory = await k.thingIn(k.pi);
	await k.holding(ann, k.pi, memory, async (ref, ctx) => {
		await ref.append!({ note: "from an agent" }, ctx);
		await refused(ref.set!({ text: "mine", base: "" }, ctx), "invalid", "changedMeanwhile");
		await ref.set!({ text: "mine", base: "- from an agent" }, ctx);
		await until(ref.text!, (text) => text === "mine", within("the save", ctx));
	});
});

it("lets a person below Editor read it only", async () => {
	const ann = await k.person("Ann");
	const memory = await k.thingIn(k.pi);
	await k.role(k.pi, memory, { kind: "person", person: ann.person }, "participant");
	await k.holding(ann, k.pi, memory, async (ref) => {
		assert.notEqual(ref.text, undefined);
		assert.equal(ref.append, undefined);
		assert.equal(ref.set, undefined);
	});
});
