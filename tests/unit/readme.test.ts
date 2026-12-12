import { readFileSync } from "node:fs";

import { marked } from "marked";

import { collectDocs } from "../../playground/plugins/docs";
import { flatten, parseReadme, README_FILE } from "../../playground/plugins/readme";
import { liveDemos } from "../../playground/src/docs/demos";
import { splitExampleHtml } from "../../playground/src/docs/splitExampleHtml";

/*
 * README — источник правды документации, JSDoc — подсказки редактора. Текст
 * у них разный по жанру и может расходиться, а набор пропсов — нет: проп,
 * который есть в типах, но не описан в README, или раздел README о пропсе,
 * которого больше нет, — это документация, отставшая от кода.
 */
const readme = parseReadme(readFileSync(README_FILE, "utf8"));
const morph = readme.api.find((node) => node.name === "MorphScroll")!;
const sections = flatten(morph.children);
const docs = collectDocs();
const paths = Object.keys(docs);

/**
 * Проп описан, если у него свой раздел — или если о нём говорит ближайший
 * раздел выше: у `edge` или `objects.empty` параметры разобраны в тексте
 * самого пропса, без вложенных разделов.
 */
const covered = (path: string) => {
  if (sections.has(path)) return true;

  const leaf = path.slice(path.lastIndexOf(".") + 1);
  for (let up = path; up.includes("."); ) {
    up = up.slice(0, up.lastIndexOf("."));
    const section = sections.get(up);
    if (section) return new RegExp(`\\b${leaf}\\b`).test(section.body);
  }
  return false;
};

describe("README и типы описывают одни и те же пропсы", () => {
  it("README разбирается на компоненты и пропсы", () => {
    expect(readme.sections.map((section) => section.title)).not.toContain(
      "Documentation",
    );
    expect(readme.api.map((node) => node.name)).toEqual([
      "MorphScroll",
      "ResizeTracker",
      "IntersectionTracker",
    ]);
    expect(sections.size).toBeGreaterThan(40);
  });

  it("каждый проп из типов описан в README", () => {
    expect(paths.filter((path) => !covered(path))).toEqual([]);
  });

  it("README не описывает пропсов, которых нет в типах", () => {
    const known = (path: string) =>
      path in docs || paths.some((other) => other.startsWith(`${path}.`));

    expect([...sections.keys()].filter((path) => !known(path))).toEqual([]);
  });

  it("каждый баннер MorphScroll заменён живым примером на сайте", () => {
    const banners = [...sections]
      .filter(([, section]) => section.body.includes('alt="banner"'))
      .map(([path]) => path);

    expect(banners.filter((path) => !liveDemos[path])).toEqual([]);
    expect(liveDemos["controls.bar.maxItems"]).toBeDefined();
  });

  it("живой пример встаёт вместо статического кода внутри Example", () => {
    const missing = Object.keys(liveDemos).filter((path) => {
      const section = sections.get(path);
      if (!section) return true;

      const html = marked.parse(section.body, { async: false }) as string;
      return !splitExampleHtml(html);
    });

    expect(missing).toEqual([]);
  });
});
