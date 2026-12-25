import { createHttp, unwrap } from "@sphere/client";
import { expect, it, vi } from "vitest";
import { Api, HttpClient } from "./generated";

// What createHttp and unwrap expect of the generated client. A new version of the generator may change it.

function connect(answer: () => Response) {
  const fetch = vi.fn(async (_url: unknown, _init?: RequestInit) => answer());
  const http = new HttpClient({ baseUrl: "", customFetch: createHttp({ fetch }) });
  return { fetch, http, api: new Api(http).api };
}

const ok = () => Response.json({ success: true, data: { access_token: "a" } });

it("sends JSON to a path of the same origin and returns the payload", async () => {
  const { fetch, api } = connect(ok);
  const call = api.authLoginCreate({ username: "ann", password: "secret" });
  await expect(unwrap(call)).resolves.toEqual({ access_token: "a" });
  const [url, init] = fetch.mock.calls[0] ?? [];
  expect(url).toBe("/api/auth/login");
  expect(init).toMatchObject({ method: "POST", body: '{"username":"ann","password":"secret"}' });
  expect(new Headers(init?.headers).get("Content-Type")).toBe("application/json");
});

it("repeats the name of a list and leaves out what is not set", async () => {
  const { fetch, http } = connect(ok);
  await http.request({ path: "/x", query: { ids: [1, 2], search: undefined, page: 0 } });
  expect(fetch.mock.calls[0]?.[0]).toBe("/x?ids=1&ids=2&page=0");
});

it("rejects with ApiError when the server refuses", async () => {
  const { api } = connect(() =>
    Response.json({ code: 7, message: "Name is taken" }, { status: 409 }),
  );
  await expect(unwrap(api.adminListList())).rejects.toMatchObject({
    name: "ApiError",
    status: 409,
    message: "Name is taken",
  });
});

it("rejects a page of HTML in place of JSON", async () => {
  const { api } = connect(() => new Response("<html></html>"));
  await expect(unwrap(api.adminListList())).rejects.toMatchObject({ problem: "not-json" });
});
