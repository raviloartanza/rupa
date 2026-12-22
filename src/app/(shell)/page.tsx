import { comingAfter } from "@/shell/coming";
import { Footer } from "@/shell/footer";
import { Gallery } from "@/shell/gallery/gallery";
import { panelOf } from "@/shell/gallery/query";
import { themes } from "@/themes";

export default function Home() {
  return (
    <>
      <Gallery panels={themes.map(panelOf)} coming={comingAfter(themes)} />
      <Footer />
    </>
  );
}
