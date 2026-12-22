// Nothing matches (PRD, FR-06): an empty hanger on the rail, still swinging from having
// been cleared, and the way back.

import { Stitch } from "../stitch";
import { EmptyHanger } from "./empty-hanger";

export function EmptyRail({ onClear }: { onClear: () => void }) {
  return (
    <div className="empty-rail" data-rail>
      <EmptyHanger />
      <p className="type-heading">Nothing on the rail fits that.</p>
      <button type="button" className="button" onClick={onClear}>
        Clear search and filters
        <Stitch />
      </button>
    </div>
  );
}
