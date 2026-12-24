// Lets Node run the application's source as the build reads it: TypeScript and JSX,
// imports without an extension. Used with `node --import ./scripts/source.mts`.
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import ts from "typescript";

/** The application's source, and the fixture theme beside the tests. */
const sources = ["../src/", "../tests/fixtures/"].map((folder) => new URL(folder, import.meta.url).href);
const ours = (url: string) => sources.some((source) => url.startsWith(source));

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith(".") && context.parentURL && ours(context.parentURL)) {
      for (const ending of ["", ".ts", ".tsx", ".js"]) {
        const url = new URL(specifier + ending, context.parentURL);
        if (/\.(tsx?|js)$/.test(url.pathname) && existsSync(url)) return { url: url.href, shortCircuit: true };
      }
    }
    return next(specifier, context);
  },
  load(url, context, next) {
    if (!ours(url) || !/\.tsx?$/.test(url)) return next(url, context);
    const { outputText } = ts.transpileModule(readFileSync(new URL(url), "utf8"), {
      fileName: url,
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    });
    return { format: "module", source: outputText, shortCircuit: true };
  },
});
