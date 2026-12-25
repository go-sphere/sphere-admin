# Take over a newer version

A project is a clone of this repository that keeps its history. A newer version is an ordinary
`git merge`: Git knows which lines you changed and which ones the template changed, and asks only where
both did. A coding agent can do it with the skill `.agents/skills/upgrade-template`, which follows this page.

## Start a project

```sh
git clone -o template https://github.com/go-sphere/sphere-dashboard my-dashboard
cd my-dashboard
git remote add origin <your repository>
git push -u origin master
```

## Keep merges small

- Write pages, routes and API calls in `apps/dash`. Leave `packages` as it is: what `createAdminApp` can take
  as an option, a slot or a `locale` needs no change there.
- When a part of `packages` does not fit, copy it into `apps/dash` and change the copy.
- A fix that every project needs belongs in this repository. Send it, and merge it back.
- If you do not want the examples, delete `apps/playground` once and commit that.

## Merge

Read [CHANGELOG.md](../CHANGELOG.md) from your version to the new one. Then, on a branch and with nothing
uncommitted:

```sh
git fetch template --tags
git merge v0.1.0          # the version you want
```

| Conflict in | What to do |
|---|---|
| `apps/dash/swagger.json`, `apps/dash/src/api/generated.ts` | They describe your backend. Keep yours with `git checkout --ours <file>`, then run `pnpm gen:api` |
| `pnpm-lock.yaml` | Resolve `package.json` and `pnpm-workspace.yaml` first. Then `git checkout --theirs pnpm-lock.yaml` and `pnpm install` |
| `apps/playground`, which you deleted | `git rm -rf apps/playground` |
| A page in `apps/dash` that you deleted | `git rm <file>` |
| `packages` | Take theirs, unless you know why yours differs |

Finish with

```sh
pnpm install
pnpm gen:api
pnpm check && pnpm build
git add -A && git commit
```

The type check points at what moved. The tables in the changelog say what it became.

**Do not squash the merge**, also not with the button of a pull request. A squashed merge forgets which
version it came from, and the next one shows the same conflicts again.

## A project without the history

A project that was copied, or whose merge was squashed, has to tell Git once which version it is based on:

```sh
git remote add template https://github.com/go-sphere/sphere-dashboard
git fetch template --tags
git merge -s ours --allow-unrelated-histories <the commit you copied>
```

This changes no file. From then on the steps above work. If you do not know the commit, take the last one
before the day you copied it: `git log --before=<date> -1 template/master`.
