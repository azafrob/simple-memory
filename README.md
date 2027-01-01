# Simple Memory

A short memory for the agents of a [Pi Roam](https://pi.dev): one for everything, and one per project. The agents read
it at the start of every session and keep it themselves; you read and edit it in Settings.

## What it adds

- **General memory**, in Global: who you are, lasting preferences, your machine. Every session's agents get it.
- **A memory per project**: its decisions, conventions, commands and pitfalls. It is made the first time an agent saves
  something for the project, and only that project's sessions get it. A project inside another gets both.
- A session outside any project has the general memory only.

Each is a plain list of notes of at most 8,000 characters, since all of it goes with every request. When one is full
the agent is told to condense it. They are kept in Pi, not in files of your repositories.

## For people

- Edit a memory on its page in the Settings of Global or of the project. If an agent changed it while you were typing,
  Save waits until you choose your version or the new one.
- **Disable here** on the general memory keeps it out of a place and everything below.
- Deleting a project's memory forgets it; the next note starts a new one.
- Agents save on their own and say so in one line. Ask them to remember, correct or forget something at any time.
- Don't keep anything private in it: whoever can talk to an agent can ask what it remembers.

People need Editor where a memory lives to change it, and Viewer to read it. A session's agents may change the memories
that reach them.

## For agents

The memory arrives in the prompt, in the `memory` section. The tools, in `simple_memory__memory`, take `scope`
(`"general"` or `"project"`); subagents only have `read`:

- `remember({ scope, text })` adds one note of at most 1,000 characters. One already there, word for word, is left.
- `edit({ scope, edits: [{ old, new }] })` corrects or deletes, all or none. Each `old` must occur exactly once.
- `read({ scope })` answers `{ text }` as it is now.

## Install

Plugins, Add plugin, `git:github.com/azafrob/simple-memory`.

## Develop

```sh
npm install --ignore-scripts
npm run format
npm run check
npm test
npm run test:page   # needs Chrome or Chromium; CHROMIUM_BIN names one it doesn't find
```
