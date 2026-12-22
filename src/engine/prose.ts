// Reading the prose of a theme and of the parts every prompt shares.

/** The text under each heading of one level; deeper headings stay inside it. */
export function sections(markdown: string, level = 2): Record<string, string> {
  const mark = `${"#".repeat(level)} `;
  const found: [title: string, lines: string[]][] = [];
  let fenced = false;
  for (const line of markdown.split("\n")) {
    if (line.startsWith("```")) fenced = !fenced;
    if (!fenced && line.startsWith(mark)) found.push([line.slice(mark.length).trim(), []]);
    else found.at(-1)?.[1].push(line);
  }
  return Object.fromEntries(found.map(([title, lines]) => [title, lines.join("\n").trim()]));
}

/** The unticked lines of a task list. */
export const checklist = (markdown: string): string[] =>
  markdown.split("\n").flatMap((line) => (line.startsWith("- [ ] ") ? [line.slice(6).trim()] : []));
