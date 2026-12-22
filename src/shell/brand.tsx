import logoBlack from "@/assets/rupa_black.svg";
import logoWhite from "@/assets/rupa_white.svg";

/**
 * The logo and the name: black on the Day ground, white on the Evening one. Both files
 * are in the page, and shell.css shows the one the light asks for.
 */
export function Brand() {
  return (
    <p className="flex items-center gap-3">
      {/* A multiple of 4 px keeps the logo's blocks sharp. The name beside it says what it is. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="logo-day" src={logoBlack.src} width={28} height={28} alt="" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="logo-evening" src={logoWhite.src} width={28} height={28} alt="" />
      <span className="type-name">Rupa</span>
    </p>
  );
}
