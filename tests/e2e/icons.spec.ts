import { expect, test } from "@playwright/test";

test("serves the favicons, the iOS icon, and the link preview, and names them in the head", async ({ page, request }) => {
  await page.goto("/");
  const attribute = (selector: string, name: string) => page.locator(selector).first().getAttribute(name);
  const served = async (path: string, type: RegExp) => {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    expect(response.headers()["content-type"], path).toMatch(type);
  };

  await served("/favicon.ico", /icon/);
  await served((await attribute('link[rel="icon"][type="image/svg+xml"]', "href"))!, /svg/);
  await served((await attribute('link[rel="apple-touch-icon"]', "href"))!, /png/);
  // The preview is named at the production address, where other sites will ask for it.
  const preview = new URL((await attribute('meta[property="og:image"]', "content"))!);
  expect(preview.origin).toBe("https://rupa.piloo.site");
  await served(preview.pathname + preview.search, /png/);
});
