/**
 * End to end tests against the built site.
 *
 * Run with `npm test`, which builds first and serves dist/ on a free port.
 * These cover the things that were broken or absent before, and that a
 * green build alone would not catch: whether the contact form actually
 * posts what Netlify needs, whether the self check keeps its privacy
 * promise, and whether the pages pass an automated accessibility audit in
 * both colour schemes.
 */
import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import { startServer } from "./server.mjs";

let server;
let browser;
let BASE;

before(async () => {
  ({ server, base: BASE } = await startServer());
  browser = await chromium.launch();
});

after(async () => {
  await browser?.close();
  server?.close();
});

describe("self check tool", () => {
  test("counts, thresholds, and clears", async () => {
    const page = await browser.newPage();
    await page.goto(BASE + "/symptoms/");
    const boxes = page.locator('#selfcheck input[type="checkbox"]');

    await boxes.nth(0).check();
    await boxes.nth(1).check();
    assert.match(await page.locator("#check-count").textContent(), /2 items/);

    await page.locator('#selfcheck button[type="submit"]').click();
    assert.ok(
      await page.locator("#result-few").isVisible(),
      "below threshold shows the soft result",
    );
    assert.ok(!(await page.locator("#result-many").isVisible()));

    await boxes.nth(2).check();
    await page.locator('#selfcheck button[type="submit"]').click();
    assert.ok(
      await page.locator("#result-many").isVisible(),
      "three or more crosses the threshold",
    );
    assert.ok(!(await page.locator("#result-few").isVisible()), "results never stack");
    assert.equal(await page.locator("#summary-list li").count(), 3);

    await page.locator('#selfcheck button[type="reset"]').click();
    await page.waitForTimeout(50);
    assert.ok(!(await page.locator("#check-summary").isVisible()));
    await page.close();
  });

  test("never sends answers anywhere", async () => {
    // The page promises the reader that answers stay on their device, so
    // that promise is tested rather than trusted.
    const page = await browser.newPage();
    const sent = [];
    page.on("request", (r) => {
      if (r.method() !== "GET") sent.push(r.url());
    });
    await page.goto(BASE + "/symptoms/");
    await page.locator('#selfcheck input[type="checkbox"]').nth(0).check();
    await page.locator('#selfcheck button[type="submit"]').click();
    await page.waitForTimeout(300);
    assert.deepEqual(sent, [], "self check must not make any network request");
    await page.close();
  });
});

describe("contact form", () => {
  test("blocks invalid input and reports it accessibly", async () => {
    const page = await browser.newPage();
    await page.goto(BASE + "/contact/");
    await page.locator('#contact button[type="submit"]').click();

    assert.ok((await page.locator("#err-name").textContent()).length > 0);
    assert.equal(await page.locator("#contact-name").getAttribute("aria-invalid"), "true");
    assert.ok(
      await page.locator("#contact-name").evaluate((e) => e === document.activeElement),
      "focus moves to the first field needing attention",
    );

    await page.fill("#contact-email", "not-an-email");
    await page.locator("#contact-email").blur();
    assert.match(await page.locator("#err-email").textContent(), /email address/);

    await page.fill("#contact-email", "someone@example.com");
    await page.locator("#contact-email").blur();
    assert.equal(await page.locator("#err-email").textContent(), "");
    await page.close();
  });

  test("posts the fields Netlify Forms requires", async () => {
    const page = await browser.newPage();
    await page.goto(BASE + "/contact/");

    let body = null;
    await page.route("**/contact/", async (route) => {
      if (route.request().method() === "POST") {
        body = route.request().postData();
        await route.fulfill({ status: 200, body: "ok" });
      } else {
        await route.continue();
      }
    });

    await page.fill("#contact-name", "Test Person");
    await page.fill("#contact-email", "someone@example.com");
    await page.fill("#contact-message", "This is a real message with enough detail.");
    await page.locator('#contact button[type="submit"]').click();
    await page.waitForTimeout(400);

    assert.ok(body, "a POST is issued");
    // Netlify matches the submission to a detected form by this field.
    assert.match(body, /form-name=contact/);
    assert.match(body, /bot-field=/, "honeypot is submitted so Netlify can filter bots");
    assert.match(body, /topic=/);
    assert.ok(await page.locator(".form-status--ok").isVisible());
    assert.equal(await page.locator("#contact-name").inputValue(), "", "form clears on success");
    await page.close();
  });

  test("recovers from a server error", async () => {
    const page = await browser.newPage();
    await page.goto(BASE + "/contact/");
    await page.route("**/contact/", (r) =>
      r.request().method() === "POST" ? r.fulfill({ status: 500, body: "" }) : r.continue(),
    );
    await page.fill("#contact-name", "Test Person");
    await page.fill("#contact-email", "someone@example.com");
    await page.fill("#contact-message", "This is a real message with enough detail.");
    await page.locator('#contact button[type="submit"]').click();
    await page.waitForTimeout(400);

    assert.ok(await page.locator(".form-status--error").isVisible());
    assert.ok(
      await page.locator('#contact button[type="submit"]').isEnabled(),
      "the reader can try again",
    );
    await page.close();
  });
});

describe("navigation", () => {
  test("collapses on a phone and is keyboard operable", async () => {
    const page = await browser.newPage({ viewport: { width: 390, height: 800 } });
    await page.goto(BASE + "/");

    assert.ok(
      !(await page.locator("#nav-list").isVisible()),
      "nine links do not fit, so they collapse",
    );
    await page.locator("#nav-toggle").click();
    assert.ok(await page.locator("#nav-list").isVisible());
    assert.equal(await page.locator("#nav-toggle").getAttribute("aria-expanded"), "true");

    await page.keyboard.press("Escape");
    assert.ok(!(await page.locator("#nav-list").isVisible()));
    assert.ok(
      await page.locator("#nav-toggle").evaluate((e) => e === document.activeElement),
      "focus returns to the control that opened the menu",
    );
    await page.close();
  });
});

describe("FAQ accordion", () => {
  test("opens and closes every question together", async () => {
    const page = await browser.newPage();
    await page.goto(BASE + "/questions/");
    const total = await page.locator("#faq details").count();

    assert.equal(await page.locator("#faq details[open]").count(), 0);
    await page.locator("#faq-toggle-all").click();
    assert.equal(await page.locator("#faq details[open]").count(), total);
    assert.match(await page.locator("#faq-toggle-all").textContent(), /Close all/);
    await page.close();
  });
});

describe("new tools", () => {
  test("exercise timer runs, pauses, and resets", async () => {
    const page = await browser.newPage();
    await page.goto(BASE + "/living-well/pelvic-floor-exercises/");
    await page.fill("#t-hold", "2");
    await page.fill("#t-rest", "1");
    await page.fill("#t-reps", "2");
    await page.locator("#t-start").click();
    assert.match(await page.locator("#t-phase").textContent(), /Squeeze/);
    assert.match(await page.locator("#t-rep").textContent(), /Rep 1 of 2/);
    assert.ok(await page.locator("#t-hold").isDisabled(), "settings lock while running");
    await page.waitForTimeout(5600);
    assert.match(await page.locator("#t-phase").textContent(), /Well done/);
    assert.ok(await page.locator("#t-hold").isEnabled(), "settings unlock when the set ends");
    await page.locator("#t-reset").click();
    assert.match(await page.locator("#t-phase").textContent(), /Ready/);
    await page.close();
  });

  test("glossary search filters terms", async () => {
    const page = await browser.newPage();
    await page.goto(BASE + "/tools/glossary/");
    const all = await page.locator("#glossary > div").count();
    await page.fill("#g-search", "pessary");
    const shown = await page.locator("#glossary > div:not([hidden])").count();
    assert.ok(shown > 0 && shown < all, `filtered to ${shown} of ${all}`);
    await page.fill("#g-search", "zzzz");
    assert.match(await page.locator("#g-count").textContent(), /No matching/);
    await page.close();
  });

  test("question builder lists chosen and custom questions", async () => {
    const page = await browser.newPage();
    await page.goto(BASE + "/tools/appointment-questions/");
    await page.locator('#qbuilder input[type="checkbox"]').nth(0).check();
    await page.locator('#qbuilder input[type="checkbox"]').nth(3).check();
    await page.fill("#q-own", "My own question\n\nAnother one");
    await page.locator('#qbuilder button[type="submit"]').click();
    assert.ok(await page.locator("#q-result").isVisible());
    assert.equal(await page.locator("#q-list li").count(), 4);
    await page.locator('#qbuilder button[type="reset"]').click();
    assert.ok(!(await page.locator("#q-result").isVisible()));
    await page.close();
  });

  test("tools never send anything", async () => {
    const page = await browser.newPage();
    const sent = [];
    page.on("request", (r) => {
      if (r.method() !== "GET") sent.push(r.url());
    });
    await page.goto(BASE + "/tools/appointment-questions/");
    await page.locator('#qbuilder input[type="checkbox"]').nth(0).check();
    await page.locator('#qbuilder button[type="submit"]').click();
    await page.goto(BASE + "/tools/glossary/");
    await page.fill("#g-search", "mesh");
    await page.waitForTimeout(300);
    assert.deepEqual(sent, []);
    await page.close();
  });
});

describe("accessibility", () => {
  const pages = [
    "/",
    "/contact/",
    "/symptoms/",
    "/questions/",
    "/treatment/surgery/",
    "/404.html",
    "/understanding/stages/",
    "/living-well/",
    "/living-well/pelvic-floor-exercises/",
    "/tools/",
    "/tools/appointment-questions/",
    "/tools/glossary/",
    "/find-care/",
    "/community/stories/",
  ];
  for (const scheme of ["light", "dark"]) {
    for (const path of pages) {
      test(`${path} has no WCAG A or AA violations (${scheme})`, async () => {
        const ctx = await browser.newContext({ colorScheme: scheme });
        const page = await ctx.newPage();
        await page.goto(BASE + path);
        const { violations } = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
          .analyze();
        assert.equal(
          violations.length,
          0,
          violations.map((v) => `${v.id} (${v.nodes.length}): ${v.help}`).join("\n"),
        );
        await ctx.close();
      });
    }
  }
});
