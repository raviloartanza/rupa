// The navbar's menus (shell/popover.tsx), shut from outside them: by a press beside, a drag
// of the room, or a change of the bar's layout.
export function hideMenus(bar: Element | null) {
  for (const menu of bar?.querySelectorAll<HTMLElement>("[popover]:popover-open") ?? []) menu.hidePopover();
}
