# That's a lot

A calm board for everything you have going on. Your projects sit side by side, each with its todos and notes, and all of it stays in your browser.

**[Open the app](https://thats-a-lot.pages.dev)**. There is nothing to install and no account to make.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/board-dark.png">
  <img src="docs/board-light.png" alt="The board: four projects side by side, each with what is being done now and what comes next">
</picture>

## What it does

- **All** shows every project next to the others. Drag the board, or the minimap at the bottom, to move along.
- **Doing** shows only what you are working on now, across all projects.
- **Focus** shows one todo at a time and hides everything else. Add a todo to it with the eye beside it.
- **Completed** looks back at today and the 30 days before.
- **Zoom in** on a project by clicking its name: todos on the left, notes on the right.
- Drag projects and todos into the order you want, or focus their dots and use the arrow keys.
- Pick one of eight colours for each project, and set the text size and column width.
- It follows your system's light or dark mode, and works on a phone.

## Your data

Projects are saved in your browser's `localStorage` and are never sent anywhere. That also means:

- Another browser or device starts empty.
- Clearing the site's data deletes your projects.

To keep a copy or move to another browser, use "Export to a file" and "Import from a file" in the ⋯ menu.

## Run it yourself

You need Node.js 22.12 or newer, in an even-numbered release (22, 24, 26).

```sh
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts a local server that reloads as you edit |
| `npm test` | Runs the unit tests |
| `npm run build` | Checks the types and builds the site into `dist` |

`dist` is a plain static site, so any static host can serve it. In this repository every push to `main` is tested, built and published to Cloudflare Pages.

It is built with React, TypeScript and Vite. [CLAUDE.md](CLAUDE.md) explains the vocabulary, how the data is kept and how the styling works. It is written for coding agents, and is just as useful to people.

## License

[MIT](LICENSE). The typeface, [Figtree](https://github.com/erikdkennedy/figtree), has its own license, the SIL Open Font License 1.1.
