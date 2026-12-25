---
name: upgrade-template
description: Merge a newer version of the sphere-dashboard template into this project, adapt the project's own pages to what changed, and check the result. Use when asked to upgrade, update or sync the dashboard template, to resolve conflicts from such a merge, or 升级模板, 同步上游, 合并新版本 dashboard. Not for updating single npm packages, and not for the Go backend, which has a layout of its own.
---

# Upgrade the template

`docs/UPGRADING.md` has the commands and what to do with each conflict. `CHANGELOG.md` says what changed for a
project. This file has the order, and what to look at in between.

## 1. Before the merge

1. The working tree has to be clean. If it is not, stop and ask.
2. Find the remote of the template with `git remote -v`; `docs/UPGRADING.md` calls it `template`. Fetch it.
3. Find where this project stands: `git merge-base HEAD template/master`. No answer means that the project has
   no common history with the template. Follow "A project without the history", and let the user confirm the
   commit first: a wrong one hides changes for good.
4. Read the new version's changelog, `git show <version>:CHANGELOG.md`, from the version of the project on.
   "Before you merge" names what the backend needs. Check that it is there: search `apps/dash/swagger.json`, or
   the backend if you can read it. If it is missing, tell the user now, before anything is merged.
5. List what the project changed in `packages`: `git diff --stat $(git merge-base HEAD template/master) HEAD -- packages`.
   Those files are where conflicts come from. Say so when an option, a slot or a `locale` can replace such a
   change by now.

## 2. The merge

1. Make a branch, and merge the version. Never rebase and never squash.
2. Resolve each conflict by the table in `docs/UPGRADING.md`. For `apps/dash`, keep what the project does and
   use the new form for it. Look at both sides and at the base, `git show :1:<file>`, before you choose.
3. Go through the tables "Before | After" in the changelog. Search the project's own pages for every name in the
   first column, also where Git had no conflict: a new page of the project uses the old form and merges without a
   word.
4. A page that the template removed or moved, and that the project uses, stays: put it back and tell the user.

## 3. After the merge

1. The steps under "Finish with" in `docs/UPGRADING.md`. `pnpm gen:api` has to run against the backend of this
   project, not against the template's.
2. Fix what the type check finds. Do not silence it with a cast.
3. Open the dashboard against the backend: log in, open every entry of the menu, save one form.
4. Leave the merge on its branch. Pushing it is up to the user, who has to merge it without squashing.

Tell the user the old and the new version, the conflicts and how you decided them, what changed for users of the
dashboard, and what you could not check.
