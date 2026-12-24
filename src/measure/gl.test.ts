import { describe, expect, it } from "vitest";
import { tapGL } from "./gl";

const context = () => {
  const sent: unknown[] = [];
  let drawn = 0;
  class Context {
    constructor(readonly canvas: object) {}
    texImage2D(...args: unknown[]) {
      sent.push(args.at(-1));
    }
    texSubImage2D(...args: unknown[]) {
      sent.push(args.at(-1));
    }
    drawArrays() {
      drawn++;
    }
    drawElements() {
      drawn++;
    }
  }
  return { Context, sent, drawn: () => drawn };
};

describe("what goes to the graphics card", () => {
  const stage = {};
  const video = { tagName: "VIDEO" };
  const still = { tagName: "IMG" };

  it("counts the drawings and the pictures of the canvas's context, and no other's", () => {
    const { Context, sent, drawn } = context();
    const tap = tapGL(Context.prototype, stage);
    const own = new Context(stage);
    const other = new Context({});
    own.drawArrays();
    own.drawElements();
    other.drawArrays();
    own.texImage2D(0, video);
    own.texSubImage2D(0, still);
    own.texImage2D(0, null);
    other.texImage2D(0, video);
    expect(tap.take()).toMatchObject({ calls: 2, videos: 1, sent: 2 });
    expect(tap.take()).toEqual({ calls: 0, videos: 0, sent: 0, ms: 0 });
    expect(drawn()).toBe(3);
    expect(sent).toHaveLength(4);
  });

  it("holds back a video's later pictures while asked, never its first, and still counts them", () => {
    const { Context, sent } = context();
    const tap = tapGL(Context.prototype, stage);
    const own = new Context(stage);
    own.texImage2D(0, video);
    tap.hold(true);
    own.texImage2D(0, video);
    const late = { tagName: "VIDEO" };
    own.texImage2D(0, late);
    own.texImage2D(0, still);
    expect(sent).toEqual([video, late, still]);
    // Three pictures of videos arrived; the one held back was not sent.
    expect(tap.take()).toMatchObject({ videos: 3, sent: 3 });
    tap.hold(false);
    own.texImage2D(0, video);
    expect(sent).toHaveLength(4);
  });

  it("gives the context's own methods back", () => {
    const { Context } = context();
    const before = Context.prototype.texImage2D;
    const tap = tapGL(Context.prototype, stage);
    expect(Context.prototype.texImage2D).not.toBe(before);
    tap.restore();
    expect(Context.prototype.texImage2D).toBe(before);
  });
});
