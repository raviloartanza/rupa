import logoBlack from "@/assets/rupa_black.svg";
import logoWhite from "@/assets/rupa_white.svg";

/** The logo alone: black on the light ground, white on the dark one. */
export function Mark({ size = 20 }: { size?: number }) {
  return (
    <>
      {/* A multiple of 4 px keeps the logo's blocks sharp. Both files are in the page, and
          shell.css shows the one the light asks for. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="logo-light" src={logoBlack.src} width={size} height={size} alt="" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="logo-dark" src={logoWhite.src} width={size} height={size} alt="" />
    </>
  );
}

export function Brand() {
  return (
    <p className="flex items-center gap-2">
      <Mark />
      <span className="type-name">Rupa</span>
    </p>
  );
}
