---
name: add-page
description: Add or change an admin page in a project made from the sphere-admin template - a list, a form, a record's page, charts or settings - from the generated API client to the menu entry, and check it. Use when asked for a new page, a CRUD screen, a menu entry, a permission for a page, or 新增页面, 生成 CRUD 页面, 后台页面, 加菜单, 加权限. Not for changing the API itself, and not for merging a newer version of the template - that is upgrade-template.
---

# Add a page

`AGENTS.md` in the root of the project has the rules, the parts and the facts about the API. Read it in
full first. This file has the order of the work, and repeats none of that.

## 1. Know what the API offers

1. Find the calls in `apps/dash/src/api/generated.ts`: search for the name of the service, and read the types
   of the request and the record. If they are missing, the backend has not been regenerated: step 1 of
   "Add a feature" in `AGENTS.md`. Do not write a type or a `fetch` by hand instead.
2. Write down, for yourself: which of list, get, create, update and delete exist; what the list can filter
   and sort by; which fields a user may change; which fields are bytes, times or enums.
3. Ask the user only what this does not answer and what changes the page, such as who may open it. A filter
   or an action that the API has no call for is a change in the backend: say so, and leave it out.

## 2. Choose the kind of page

The table in "Add a feature" decides. When unsure, begin with `createCrud`: every one of its pages can be
replaced by hand later. Open the feature that the table names, and the closest one that exists in this
project, and follow them in structure and in language.

## 3. Write it

1. Create `apps/dash/src/features/<name>/`. Re-export the entity types from `src/api/index.ts`.
2. Add the entry to `apps/dash/src/routes.tsx`. Pages that belong together go into a folder, `{ title, icon, group, pages: [...] }`,
   once there are three or more of them.
3. Give it a permission. One that exists in `acl.ts`, or `null` for everyone who is logged in. A new one is
   needed on both sides, and the backend has to be changed first: step 4 of "Add a feature".
4. A page below the menu entry shows the way back by itself. Give `PageHeader` the `parents` between the two
   when there are any, such as the record that a form edits.
5. Leave `packages` and `main.tsx` alone.

Test what is plain logic, such as a conversion or a grouping, in a `*.test.ts` beside it. The parts of
`packages/admin` have their own tests.

## 4. Check it

1. `pnpm check` and `pnpm build`.
2. Look at the page in the browser as the end of "Look" in `AGENTS.md` says. Without a running backend, say that
   you have not seen it with data.
3. Try what the page does: save, a refused save, delete, the way back with filters set, and the address
   opened directly.
4. Log in as a user without the permission. The entry is gone and the address says "No access".

Tell the user what you added, what the API could not do, and what you could not check.
