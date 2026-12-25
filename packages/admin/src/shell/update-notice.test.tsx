import { Toaster } from "@sphere/ui/sonner";
import { afterEach, expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { renderPage } from "../test-app";
import { useUpdateNotice } from "./update-notice";

function App() {
  useUpdateNotice();
  return <Toaster />;
}

const script = document.createElement("script");
script.type = "module";
script.setAttribute("src", "data:text/javascript,1");
document.head.append(script);

function serve(html: string, status = 200) {
  return vi.spyOn(window, "fetch").mockResolvedValue(new Response(html, { status }));
}

afterEach(() => vi.restoreAllMocks());

const notice = page.getByText("A new version is available");

test("another build on the server is offered", async () => {
  serve('<script type="module" src="./assets/index-new.js"></script>');
  await renderPage(<App />);
  await expect.element(notice).toBeVisible();
  await page.getByRole("button", { name: "Later" }).click();
  await expect.element(notice).not.toBeInTheDocument();
});

test.each([
  ["the same build", script.outerHTML, 200],
  ["a page without scripts, such as that of a proxy", "<h1>Log in</h1>", 200],
  ["an error", '<script type="module" src="./other.js"></script>', 502],
])("%s is not", async (_, html, status) => {
  const fetch = serve(html, status);
  await renderPage(<App />);
  await expect.poll(() => fetch.mock.calls.length).toBe(1);
  await new Promise((resolve) => setTimeout(resolve, 50));
  await expect.element(notice).not.toBeInTheDocument();
});
