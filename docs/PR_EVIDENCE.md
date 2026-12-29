# PR Evidence

Include the Markdown acceptance packet and exact verification output in the release-candidate PR body.

## Export a deterministic PR-body snippet

Generate a Markdown acceptance summary and standard verification block from a
repository fixture or checkout:

```sh
node src/cli.js pr-snippet fixtures/node-package
```

The command emits only the acceptance recommendation, passed/total check count,
blockers, and the stable `npm test`, `npm run check`, and `npm run smoke`
verification block. To save it for a pull request, use `--out`:

```sh
node src/cli.js pr-snippet . --out /tmp/pr-body-snippet.md
```

For the bundled Node fixture, output begins with `Recommendation: **ship**`,
reports `11/11` checks and no blockers, and includes the three commands above.
