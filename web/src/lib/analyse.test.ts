import { describe, expect, it } from "vitest";
import { parseEvents } from "./analyse";

describe("parseEvents", () => {
  it("splits whole events and keeps the partial tail", () => {
    const { events, rest } = parseEvents(
      'event: step\ndata: {"step":"repo"}\n\nevent: step\ndata: {"step":"files","count":3}\n\nevent: do',
    );
    expect(events).toEqual([
      { type: "step", data: { step: "repo" } },
      { type: "step", data: { step: "files", count: 3 } },
    ]);
    expect(rest).toBe("event: do");
  });

  it("handles CRLF, skips unknown and garbled events", () => {
    const { events } = parseEvents('event: ping\r\ndata: {}\r\n\r\nevent: done\r\ndata: {oops\r\n\r\nevent: fail\r\ndata: {"message":"x","retry":true}\r\n\r\n');
    expect(events).toEqual([{ type: "fail", data: { message: "x", retry: true } }]);
  });
});
