import { REPOSITORY_URL } from "@/site";
import { Stitch } from "./stitch";

export function Footer() {
  return (
    <footer className="footer type-interface">
      <p>Every prompt is free to use in anything you build.</p>
      <ul>
        <li>
          <a href={REPOSITORY_URL}>
            Source on GitHub
            <Stitch />
          </a>
        </li>
        <li>
          <a href={`${REPOSITORY_URL}/blob/main/LICENSE`}>
            MIT licence
            <Stitch />
          </a>
        </li>
      </ul>
    </footer>
  );
}
