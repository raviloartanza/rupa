// How a token's value reads as a figure in a guide: a stack of typefaces by its first name,
// anything else as it is. The build writes the default look's with it, and the frame's script
// each look's after.

export const shown = (token: string, value: string): string => (/^font-/.test(token) ? (value.split('"')[1] ?? value) : value.trim());
