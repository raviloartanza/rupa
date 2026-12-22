import logoBlack from "@/assets/rupa_black.svg";
import logoWhite from "@/assets/rupa_white.svg";

/** The logo and the name: black on the Day ground, white on the Evening one. */
export function Brand() {
  return (
    <p className="flex items-center gap-3">
      <picture>
        <source srcSet={logoWhite.src} media="(prefers-color-scheme: dark)" />
        {/* A multiple of 4 px keeps the logo's blocks sharp. The name beside it says what it is. */}
        <img src={logoBlack.src} width={28} height={28} alt="" />
      </picture>
      <span className="type-name">Rupa</span>
    </p>
  );
}
