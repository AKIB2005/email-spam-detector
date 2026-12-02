// Production-build parity against the recoverable, approved Phase 1 commit.
const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const { chromium } = require("playwright");
// Use the installed, lockfile-pinned Playwright image comparator without adding another dependency.
const compareImage = require(
  path.join(
    path.dirname(require.resolve("playwright-core/package.json")),
    "lib/coreBundle.js",
  ),
).utils.getComparator("image/png");
const root = path.resolve(__dirname, ".."),
  output = process.env.HAMMER_VERIFY_OUTPUT ? path.resolve(root, process.env.HAMMER_VERIFY_OUTPUT) : fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'hammer-phase2-'));
if (process.env.HAMMER_VERIFY_OUTPUT && fs.existsSync(output)) throw new Error('Verification output already exists; choose a new directory.');
const hash = (buffer) => createHash("sha256").update(buffer).digest("hex");
const original = Object.fromEntries(
  ["index.html", "model.js", "spam.js"].map((name) => [
    name,
    execFileSync("git", ["show", `5eeb31a:${name}`], { cwd: root }),
  ]),
);
const report = {
  reference: "5eeb31a",
  browser: null,
  checks: [],
  screenshots: [],
  errors: [],
  comparisons: [],
  performance: [],
  states: [],
  choreography: [],
  geometry: [],
};
const check = (name, fn) => {
  try {
    fn();
    report.checks.push({ name, passed: true });
  } catch (e) {
    report.checks.push({ name, passed: false, error: e.stack });
  }
};
const server = http.createServer((req, res) => {
  const baseline = /^\/baseline\/(index\.html|spam\.js|model\.js)$/.exec(
    req.url,
  );
  if (baseline) {
    res.writeHead(200, {
      "Content-Type": baseline[1].endsWith(".js")
        ? "text/javascript; charset=utf-8"
        : "text/html; charset=utf-8",
    });
    return res.end(original[baseline[1]]);
  }
  const relative =
    req.url === "/" || req.url === "/current/index.html" ? "index.html" : req.url.slice(1);
  if (
    !/^(index\.html|model\.js|spam\.js|assets\/[\w.-]+\.(js|css))$/.test(
      relative,
    )
  ) {
    res.writeHead(404);
    return res.end();
  }
  const file = path.join(root, "dist", relative);
  if (!fs.existsSync(file)) {
    res.writeHead(404);
    return res.end();
  }
  res.writeHead(200, {
    "Content-Type": file.endsWith(".js")
      ? "text/javascript; charset=utf-8"
      : file.endsWith(".css")
        ? "text/css; charset=utf-8"
        : "text/html; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(fs.readFileSync(file));
});
let browser, base;
function launchBrowser() {
  const executablePath = process.env.HAMMER_BROWSER ||
    (fs.existsSync('C:/Program Files/Google/Chrome/Application/chrome.exe')
      ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined);
  return chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
}
async function freeze(page, state) {
  await page.evaluate(async (state) => {
    // Deterministic frames of the unchanged CSS animations; no CSS rules are replaced.
    const animations = document.getAnimations();
    for (const animation of animations) {
      if (!(animation instanceof CSSAnimation)) continue;
      animation.pause();
    }
    // pause() is asynchronous: wait for pending compositor play/pause tasks before seeking.
    await Promise.all(animations.map((animation) => animation.ready));
    for (const animation of animations) {
      // Mouse-out starts real hover transitions. Compare their settled state, not different wall-clock frames.
      if (animation instanceof CSSTransition) {
        animation.finish();
        continue;
      }
      if (!(animation instanceof CSSAnimation)) continue;
      const name = animation.animationName ?? "";
      animation.currentTime =
        state === "scanning" && /sweep|wave/.test(name) ? 800 : 8000;
    }
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }, state);
}
async function screenshot(page, prefix, state) {
  // Phase 4 intelligence and evidence controls are tested separately. Hide them during the legacy
  // screenshot and geometry capture so every pre-existing pixel and animation
  // comparison still applies to the original result region.
  const hideUrlPanel = prefix.startsWith('current-');
  if (hideUrlPanel) await page.locator('.url-intelligence, .phase4b-intelligence, .local-evidence, .phase4c-results').evaluateAll(nodes => nodes.forEach(node => { node.dataset.parityDisplay = node.style.display; node.style.display = 'none'; }));
  // Rebuild masked compositor layers after shrinking cards for legacy-only capture.
  // Apply identically to both versions, then restore the canonical animation frame below.
  await page.evaluate(() => { const display = document.body.style.display; document.body.style.display = 'none'; void document.body.offsetHeight; document.body.style.display = display; });
  await page.mouse.move(0, 0);
  if (state !== "idle")
    await page
      .locator("#scanner")
      .evaluate((el) => scrollTo({ top: el.offsetTop, behavior: "instant" }));
  if (state !== 'idle') {
    // Element capture may scroll a tall section again. Warm that exact clip before sampling styles/paint.
    await page.locator('#scanner').screenshot();
  }
  await freeze(page, state);
  await page.waitForTimeout(100); // Let the compositor paint the canonical frame.
  report.geometry.push({ prefix, state, elements: await page.evaluate(() =>
    [...document.querySelectorAll('.stat,.stat span,.stat b,.badge,.cta,.chip,mark,#verdict,#percent')].map(el => {
      const r = el.getBoundingClientRect(), s = getComputedStyle(el);
      return { text: el.textContent, x: r.x, y: r.y, width: r.width, height: r.height,
        font: s.font, transform: s.transform, opacity: s.opacity, filter: s.filter };
    })) });
  const motionStyles = await page.evaluate(() => {
    const selectors = [
      "body::before",
      ".logo",
      ".sidenav",
      ".hammer",
      ".plate",
      ".plate span",
      ".ring",
      ".spark",
      ".ember",
      ".tag",
      "h1",
      ".hw",
      ".sub",
      ".cta",
      ".stat",
      ".hint",
      ".scanning .line",
      ".scanning .beam",
      ".pulse",
      ".pulse::before",
      ".pulse::after",
      "#result",
      "#result > *",
      "#verdict",
      ".fill",
      ".fill::after",
      ".chip",
      "mark",
      ".step .num",
      ".contrib .b",
      ".card::after",
      ".model::after",
      ".gauge .arc",
      ".tile",
      ".mc-notes li",
    ];
    return selectors.map((selector) => {
      const [query, pseudo] = selector.split("::");
      return {
        selector,
        elements: [...document.querySelectorAll(query)].map((el) => {
          const s = getComputedStyle(el, pseudo ? "::" + pseudo : null);
          return {
            name: s.animationName,
            duration: s.animationDuration,
            delay: s.animationDelay,
            easing: s.animationTimingFunction,
            fill: s.animationFillMode,
            direction: s.animationDirection,
            iterations: s.animationIterationCount,
            transition: s.transition,
            origin: s.transformOrigin,
          };
        }),
      };
    });
  });
  report.choreography.push({ prefix, state, motionStyles });
  report.states.push({
    prefix,
    state,
    reveals: await page.evaluate(() =>
      [...document.querySelectorAll(".reveal")].map((el) => ({
        tag: el.tagName,
        id: el.id,
        className: el.className,
        opacity: getComputedStyle(el).opacity,
        animations: el
          .getAnimations()
          .map((a) => ({
            name: a.animationName,
            transition: a.transitionProperty,
            time: a.currentTime,
          })),
      })),
    ),
  });
  const name = `${prefix}-${state}.png`,
    file = path.join(output, name);
  if (state === "idle") await page.screenshot({ path: file });
  else await page.locator("#scanner").screenshot({ path: file });
  const bytes = fs.readFileSync(file);
  report.screenshots.push({
    name,
    width: bytes.readUInt32BE(16),
    height: bytes.readUInt32BE(20),
    sha256: hash(bytes),
  });
  if (hideUrlPanel) await page.locator('.url-intelligence, .phase4b-intelligence, .local-evidence, .phase4c-results').evaluateAll(nodes => nodes.forEach(node => { node.style.display = node.dataset.parityDisplay || ''; delete node.dataset.parityDisplay; }));
}
async function layout(page, prefix) {
  const state = await page.evaluate(() => ({
    width: innerWidth,
    client: document.documentElement.clientWidth,
    scroll: document.documentElement.scrollWidth,
    columns: getComputedStyle(
      document.querySelector(".grid"),
    ).gridTemplateColumns.split(" ").length,
    navigation: getComputedStyle(document.querySelector(".sidenav"))
      .flexDirection,
    rects: [...document.querySelectorAll(".grid .card,#subject,#body")].map(
      (el) => {
        const r = el.getBoundingClientRect();
        return [r.left, r.right];
      },
    ),
  }));
  check(`${prefix}: layout and overflow`, () => {
    assert.ok(state.scroll <= state.client);
    assert.equal(state.columns, state.width >= 880 ? 2 : 1);
    assert.equal(state.navigation, state.width <= 720 ? "row" : "column");
    for (const [left, right] of state.rects)
      assert.ok(left >= 0 && right <= state.width + 1, JSON.stringify(state));
  });
}
async function run(version, width, motion) {
  const prefix = `${version}-${width}-${motion}`;
  // Contexts share Chromium rendering caches. Isolate the browser process as well for paired paints.
  const scenarioBrowser = await launchBrowser();
  const context = await scenarioBrowser.newContext({
    viewport: { width, height: 900 },
    deviceScaleFactor: 1,
    reducedMotion: motion === "reduce" ? "reduce" : "no-preference",
  });
  await context.route("**/*", (route) =>
    route.request().url().startsWith(base) ? route.continue() : route.abort(),
  );
  const page = await context.newPage();
  page.on("pageerror", (error) =>
    report.errors.push({ prefix, message: error.message }),
  );
  await context.addInitScript(() => {
    globalThis.__hammerEvents = [];
    document.addEventListener("animationstart", (event) =>
      globalThis.__hammerEvents.push(event.animationName),
    );
  });
  try {
    await page.goto(`${base}/${version}/index.html`);
    await page.locator("#forge").waitFor();
    await page.evaluate(async () => {
      for (const el of document.querySelectorAll(".reveal")) {
        el.scrollIntoView({ block: "center", behavior: "instant" });
        await new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        );
      }
      scrollTo({ top: 0, behavior: "instant" });
    });
    await page.waitForTimeout(3200);
    await page.waitForFunction(() => [...document.querySelectorAll('.cnt')].every(el => {
      const value = Number(el.dataset.to), decimals = Number(el.dataset.dec || 0);
      return el.textContent === (decimals ? value.toFixed(decimals) : Math.round(value).toLocaleString()) + (el.dataset.suf || '');
    }));
    await page.evaluate(() => {
      // Normalize only the naturally random particle parameters for paired captures.
      document
        .querySelectorAll(".ember")
        .forEach((el, i) =>
          Object.entries({
            "--x": ((i * 37) % 100) + "%",
            "--s": 2 + (i % 7) / 3 + "px",
            "--dx": -60 + ((i * 17) % 120) + "px",
            "--t": 9 + ((i * 3) % 10) + "s",
            "--d": -((i * 7) % 18) + "s",
          }).forEach(([key, value]) => el.style.setProperty(key, value)),
        );
    });
    const visible = await page.evaluate(() =>
      [...document.querySelectorAll(".reveal")].every(
        (el) =>
          el.classList.contains("in") && getComputedStyle(el).opacity === "1",
      ),
    );
    check(`${prefix}: scroll reveals complete`, () =>
      assert.equal(visible, true),
    );
    await layout(page, `${prefix}/idle`);
    check(`${prefix}: expected viewport`, () =>
      assert.equal(page.viewportSize().width, width),
    );
    await screenshot(page, prefix, "idle");
    if (process.env.HAMMER_IDLE_ONLY) return;
    report.performance.push({
      prefix,
      ...(await page.evaluate(() => ({
        domNodes: document.querySelectorAll("*").length,
        resources: performance
          .getEntriesByType("resource")
          .filter((r) => r.name.startsWith(location.origin))
          .map((r) => ({
            name: r.name.split("/").pop(),
            bytes: r.transferSize,
          })),
      }))),
    });
    // Keep native animation frames: virtual RAF can leave Chromium compositor layers stale.
    await page.locator("#ex-spam").click();
    if (motion === "normal") {
      const state = await page.evaluate(() => ({
        disabled: document.querySelector("#check").disabled,
        readOnly: document.querySelector("#body").readOnly,
        scanning: document
          .querySelector("#scanbox")
          .classList.contains("scanning"),
        message: document.querySelector("#ptext").textContent,
      }));
      check(`${prefix}: initial scanning state`, () => {
        assert.equal(state.disabled, true);
        assert.equal(state.readOnly, true);
        assert.equal(state.scanning, true);
        assert.equal(state.message, "Cleaning the text...");
      });
      await page.waitForTimeout(800);
      const message = await page.locator("#ptext").textContent();
      check(`${prefix}: scan sequencing`, () =>
        assert.equal(message, "Extracting words and phrases..."),
      );
      await screenshot(page, prefix, "scanning");
      await page.waitForTimeout(450);
      const finalMessage = await page.locator("#ptext").textContent();
      check(`${prefix}: final loading message`, () =>
        assert.equal(finalMessage, "Scoring the email..."),
      );
      await page.waitForTimeout(650);
    }
    await page.locator("#result").waitFor({ state: "visible" });
    await page.waitForTimeout(1800);
    const result = await page.evaluate(() => ({
      verdict: document.querySelector("#verdict").textContent,
      percent: document.querySelector("#percent").textContent,
      disabled: document.querySelector("#check").disabled,
      readOnly: document.querySelector("#body").readOnly,
      marks: document.querySelectorAll("#highlight mark").length,
      highlight: document.querySelector("#highlight").textContent,
      expected: (
        document.querySelector("#subject").value +
        "\n" +
        document.querySelector("#body").value
      ).trim(),
      live: document.querySelectorAll(".step.live").length,
      animations: document
        .getAnimations()
        .map((a) => ({
          name: a.animationName,
          timing: a.effect.getTiming(),
          frames: a.effect.getKeyframes(),
        })),
    }));
    check(`${prefix}: completed result and highlighting`, () => {
      assert.equal(result.verdict, "Likely spam");
      assert.equal(result.percent, "93% spam probability");
      assert.equal(result.disabled, false);
      assert.equal(result.readOnly, false);
      assert.ok(result.marks > 0);
      assert.equal(result.highlight, result.expected);
      assert.equal(result.live, 4);
    });
    if (motion === "reduce")
      check(`${prefix}: reduced motion bypass`, () =>
        assert.equal(result.animations.length, 0),
      );
    else {
      const events = await page.evaluate(() => globalThis.__hammerEvents);
      check(`${prefix}: animation inventory`, () => {
        for (const name of [
          "swing",
          "plate",
          "lit",
          "ring",
          "spark",
          "rise",
          "stamp",
          "ping",
          "markIn",
          "pop",
          "grow",
          "numPulse",
          "barShine",
          "spinAng",
          "emberRise",
          "logoShine",
          "glowDrift",
        ])
          assert.ok(events.includes(name), name);
      });
    }
    await layout(page, `${prefix}/result`);
    await screenshot(page, prefix, "result");
    await page.locator("#check").hover();
    await page.waitForTimeout(350);
    const hover = await page
      .locator("#check")
      .evaluate((el) => getComputedStyle(el).transform);
    check(`${prefix}: primary hover`, () =>
      assert.equal(hover, "matrix(1, 0, 0, 1, 0, -2)"),
    );
    fs.writeFileSync(
      path.join(output, `${prefix}-animations.json`),
      JSON.stringify(result.animations, null, 2) + "\n",
    );
    // Repeated cycles exercise keyboard replay, shortcuts and timer cleanup.
    for (let cycle = 0; cycle < 2; cycle++) {
      await page.locator("#clear").click();
      await page.waitForTimeout(700);
      const cleared = await page.evaluate(() => ({
        highlight: document.querySelector("#highlight").textContent,
        live: document.querySelectorAll(".step.live").length,
        subject: document.querySelector("#subject").value,
        body: document.querySelector("#body").value,
      }));
      check(`${prefix}: clear cycle ${cycle}`, () =>
        assert.deepEqual(cleared, {
          highlight: "",
          live: 0,
          subject: "",
          body: "",
        }),
      );
      await page.locator("#forge").focus();
      await page.keyboard.press(cycle === 0 ? "Enter" : "Space");
      if (motion === "normal") {
        const replay = await page
          .locator(".hammer")
          .evaluate((el) =>
            el
              .getAnimations()
              .some(
                (a) =>
                  a.animationName === "swing" &&
                  a.effect.getTiming().duration === 2400,
              ),
          );
        check(`${prefix}: hammer replay ${cycle}`, () => assert.ok(replay));
      }
      await page.locator("#ex-ham").click();
      if (motion === "normal") await page.waitForTimeout(2000);
      await page.locator("#result").waitFor({ state: "visible" });
      assert.equal(
        await page.locator("#verdict").textContent(),
        "Looks legitimate",
      );
      await page.locator("#clear").click();
      await page.waitForTimeout(700);
    }
    for (const text of [
      "qzxv blorf",
      "你好世界",
      "&#999999999;",
      " ".repeat(100001),
    ]) {
      await page.locator("#body").fill(text);
      await page.locator("#check").click();
      const state = await page.evaluate(() => ({
        message: document.querySelector("#ptext").textContent,
        disabled: document.querySelector("#check").disabled,
        display: getComputedStyle(document.querySelector("#result")).display,
        highlight: document.querySelector("#highlight").textContent,
      }));
      check(`${prefix}: inconclusive ${text.length}`, () => {
        assert.match(state.message, /Inconclusive/);
        assert.equal(state.disabled, false);
        assert.equal(state.display, "none");
        assert.equal(state.highlight, "");
      });
    }
    await page.locator("#body").fill("meeting ".repeat(12500));
    await page.keyboard.press("Control+Enter");
    if (motion === "normal") await page.waitForTimeout(2000);
    await page.locator("#result").waitFor({ state: "visible" });
    await layout(page, `${prefix}/100000 units`);
    await page.locator("#clear").click();
    await page.locator("#check").click();
    assert.match(await page.locator("#error").textContent(), /Enter a subject/);
  } catch (error) {
    report.checks.push({
      name: `${prefix}: completion`,
      passed: false,
      error: error.stack,
    });
  } finally {
    await context.close();
    await scenarioBrowser.close();
  }
}
async function pixelDifference(a, b) {
  if (a.sha256 === b.sha256) return { differentPixels: 0, maxDelta: 0 };
  if (a.width !== b.width || a.height !== b.height)
    return { differentPixels: null, maxDelta: 255 };
  const page = await browser.newPage();
  try {
    return await page.evaluate(
      async ([first, second]) => {
        const decode = async (data) => {
          const img = new Image();
          img.src = "data:image/png;base64," + data;
          await img.decode();
          const canvas = document.createElement("canvas");
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0);
          return ctx.getImageData(0, 0, img.width, img.height).data;
        };
        const x = await decode(first),
          y = await decode(second);
        let differentPixels = 0,
          maxDelta = 0;
        const histogram = {};
        for (let i = 0; i < x.length; i += 4) {
          const delta = Math.max(
            Math.abs(x[i] - y[i]),
            Math.abs(x[i + 1] - y[i + 1]),
            Math.abs(x[i + 2] - y[i + 2]),
            Math.abs(x[i + 3] - y[i + 3]),
          );
          if (delta) {
            differentPixels++;
            histogram[delta] = (histogram[delta] || 0) + 1;
          }
          maxDelta = Math.max(maxDelta, delta);
        }
        return { differentPixels, maxDelta, histogram };
      },
      [
        fs.readFileSync(path.join(output, a.name)).toString("base64"),
        fs.readFileSync(path.join(output, b.name)).toString("base64"),
      ],
    );
  } finally {
    await page.close();
  }
}
async function compare() {
  for (const width of [1440, 1024, 768, 390, 360])
    for (const motion of ["reduce", "normal"])
      for (const state of motion === "normal"
        ? ["idle", "scanning", "result"]
        : ["idle", "result"]) {
        const a = report.screenshots.find(
            (s) => s.name === `baseline-${width}-${motion}-${state}.png`,
          ),
          b = report.screenshots.find(
            (s) => s.name === `current-${width}-${motion}-${state}.png`,
          );
        const difference =
          a && b ? await pixelDifference(a, b) : { maxDelta: 255 };
        report.comparisons.push({
          width,
          motion,
          state,
          identical: !!a && !!b && a.sha256 === b.sha256,
          ...difference,
        });
        const comparison =
          a && b
            ? compareImage(
                fs.readFileSync(path.join(output, b.name)),
                fs.readFileSync(path.join(output, a.name)),
                { threshold: 0.1, maxDiffPixels: 0 },
              )
            : { errorMessage: "Missing screenshot" };
        report.comparisons[report.comparisons.length - 1].perceptualMismatch =
          comparison?.errorMessage ?? null;
        check(`${width}/${motion}/${state}: screenshot parity`, () => {
          assert.ok(a && b);
          assert.equal(a.width, b.width);
          assert.equal(a.height, b.height);
          assert.equal(comparison?.errorMessage ?? null, null);
        });
        const old = report.choreography.find(
          (c) =>
            c.prefix === `baseline-${width}-${motion}` && c.state === state,
        );
        const migrated = report.choreography.find(
          (c) => c.prefix === `current-${width}-${motion}` && c.state === state,
        );
        check(
          `${width}/${motion}/${state}: animation timing and easing parity`,
          () => {
            assert.ok(old && migrated);
            assert.deepEqual(migrated.motionStyles, old.motionStyles);
          },
        );
        check(`${width}/${motion}/${state}: text, font and geometry parity`, () => {
          const reference = report.geometry.find(c => c.prefix === `baseline-${width}-${motion}` && c.state === state);
          const current = report.geometry.find(c => c.prefix === `current-${width}-${motion}` && c.state === state);
          assert.ok(reference && current);
          assert.deepEqual(current.elements, reference.elements);
        });
      }
}
async function failureChecks() {
  for (const version of ["baseline", "current"])
    for (const fault of ["missing", "malformed"]) {
      const context = await browser.newContext({
        viewport: { width: 390, height: 900 },
        reducedMotion: "reduce",
      });
      await context.route("**/*", (route) => {
        const url = route.request().url();
        if (!url.startsWith(base)) return route.abort();
        if (url.endsWith("/model.js"))
          return fault === "missing"
            ? route.abort()
            : route.fulfill({
                contentType: "text/javascript",
                body: "const SPAM_MODEL = {};",
              });
        return route.continue();
      });
      const page = await context.newPage();
      page.on("pageerror", (error) =>
        report.errors.push({ version, fault, message: error.message }),
      );
      try {
        await page.goto(`${base}/${version}/index.html`);
        await page.locator("#check").click();
        const error = await page.locator("#error").textContent();
        check(`${version}: ${fault} model UI`, () =>
          assert.match(error, /The model could not be loaded/),
        );
      } finally {
        await context.close();
      }
    }
}
async function productionChecks() {
  const context = await browser.newContext({ viewport: { width: 390, height: 900 } });
  await context.route('**/*', route => route.request().url().startsWith(base) ? route.continue() : route.abort());
  const page = await context.newPage(), assets = [];
  page.on('response', response => {
    if (response.url().startsWith(base)) assets.push({ url: new URL(response.url()).pathname,
      status: response.status(), type: response.headers()['content-type'] });
  });
  page.on('pageerror', error => report.errors.push({ prefix: 'production-root', message: error.message }));
  try {
    await page.goto(`${base}/`);
    await page.locator('#forge').waitFor();
    check('production root: model, inference and module assets load', () => {
      for (const name of ['/model.js', '/spam.js'])
        assert.ok(assets.some(a => a.url === name && a.status === 200 && /javascript/.test(a.type)));
      assert.ok(assets.some(a => /^\/assets\/.+\.js$/.test(a.url) && a.status === 200));
      assert.ok(assets.some(a => /^\/assets\/.+\.css$/.test(a.url) && a.status === 200));
    });
    report.productionAssets = assets;
    const fixtures = ['', 'Hi team please review the meeting agenda tomorrow',
      'Congratulations claim your free cash prize now', 'qzxv blorf',
      'Subject: Meeting\nPlease review the attached report by Friday.',
      '<p>Verify account at https://example.invalid now</p>', '&#999999999;'];
    const actual = await page.evaluate(fixtures => {
      const detector = SpamDetector.create(SPAM_MODEL);
      return fixtures.map(text => detector.predict('', text));
    }, fixtures);
    const source = original['model.js'].toString('utf8');
    const detector = require('../spam.js').create(JSON.parse(source.slice(source.indexOf('{'), source.lastIndexOf('}') + 1)));
    check('production browser: full predictions and preprocessing equal Node reference', () =>
      assert.deepEqual(actual, fixtures.map(text => detector.predict('', text))));
    await page.locator('#ex-spam').click();
    await page.evaluate(() => {
      document.querySelector('#clear').click();
      for (let i = 0; i < 3; i++) document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true }));
      document.querySelector('#ex-ham').click();
    });
    await page.locator('#result').waitFor({ state: 'visible' });
    const rapid = { verdict: await page.locator('#verdict').textContent(),
      highlight: await page.locator('#highlight').textContent(), subject: await page.locator('#subject').inputValue() };
    check('production root: rapid shortcuts and busy Clear preserve the running input snapshot', () => {
      assert.equal(rapid.verdict, 'Likely spam');
      assert.match(rapid.highlight, /Congratulations!/);
      assert.equal(rapid.subject, 'DSA assignment deadline');
    });
    await page.locator('#clear').click();
    await page.waitForTimeout(700);
    assert.equal(await page.locator('#highlight').textContent(), '');
    assert.equal(await page.locator('.step.live').count(), 0);
  } finally { await context.close(); }
}
(async () => {
  fs.mkdirSync(output, { recursive: true });
  check("production model unchanged in working tree and build", () => {
    assert.deepEqual(fs.readFileSync("model.js"), original["model.js"]);
    assert.deepEqual(fs.readFileSync("dist/model.js"), original["model.js"]);
  });
  check("classifier source unchanged and build bytes preserved", () => {
    assert.equal(
      fs.readFileSync("spam.js", "utf8").replace(/\r\n/g, "\n"),
      original["spam.js"].toString("utf8"),
    );
    assert.deepEqual(
      fs.readFileSync("dist/spam.js"),
      fs.readFileSync("spam.js"),
    );
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
  browser = await launchBrowser();
  report.browser = browser.version();
  for (const width of [1440, 1024, 768, 390, 360])
    for (const motion of ["reduce", "normal"])
      for (const version of ["baseline", "current"])
        if (
          !process.env.HAMMER_VERIFY_FILTER ||
          process.env.HAMMER_VERIFY_FILTER.split(',').includes(`${version}-${width}-${motion}`)
        )
          await run(version, width, motion);
  if (!process.env.HAMMER_VERIFY_FILTER) {
    await compare();
    await failureChecks();
    await productionChecks();
  }
})()
  .catch((error) => report.errors.push({ fatal: error.stack }))
  .finally(async () => {
    if (browser) await browser.close();
    server.close();
    report.summary = {
      passed: report.checks.filter((c) => c.passed).length,
      failed: report.checks.filter((c) => !c.passed).length,
      errors: report.errors.length,
    };
    fs.writeFileSync(
      path.join(output, "results.json"),
      JSON.stringify(report, null, 2) + "\n",
    );
    console.log(report.summary);
    for (const failure of report.checks.filter((c) => !c.passed))
      console.log(failure.name, failure.error);
    for (const error of report.errors) console.log(error);
    if (report.summary.failed || report.summary.errors) process.exitCode = 1;
  });
