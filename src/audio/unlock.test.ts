import { beforeEach, describe, expect, it, vi } from "vitest";
import { unlockAudioContext } from "./unlock";

const { order, context, raw, start } = vi.hoisted(() => {
  const sequence: string[] = [];
  const rawContext = {
    state: "suspended" as AudioContextState,
    resume: vi.fn(async () => {
      sequence.push("raw.resume");
      rawContext.state = "running";
    }),
  };
  const toneContext = {
    state: "suspended" as AudioContextState,
    rawContext,
    resume: vi.fn(async () => {
      sequence.push("context.resume");
      toneContext.state = "running";
      rawContext.state = "running";
    }),
  };
  return {
    order: sequence,
    context: toneContext,
    raw: rawContext,
    start: vi.fn(async () => {
      sequence.push("start");
    }),
  };
});

vi.mock("tone", () => ({
  start: () => start(),
  getContext: () => {
    order.push("getContext");
    return context;
  },
}));

describe("unlockAudioContext", () => {
  beforeEach(() => {
    order.length = 0;
    context.state = "suspended";
    raw.state = "suspended";
    start.mockReset();
    start.mockImplementation(async () => {
      order.push("start");
    });
    context.resume.mockClear();
    raw.resume.mockClear();
  });

  it("calls getContext before Tone.start so DummyContext is not resumed", async () => {
    const state = await unlockAudioContext();
    expect(order[0]).toBe("getContext");
    expect(order.indexOf("getContext")).toBeLessThan(order.indexOf("start"));
    expect(start).toHaveBeenCalledTimes(1);
    expect(context.resume).toHaveBeenCalledTimes(1);
    expect(state).toBe("running");
  });

  it("resumes the native raw context when Tone's wrapper is running but hardware is not", async () => {
    start.mockImplementation(async () => {
      order.push("start");
      context.state = "running";
    });
    const state = await unlockAudioContext();
    expect(context.resume).not.toHaveBeenCalled();
    expect(raw.resume).toHaveBeenCalledTimes(1);
    expect(state).toBe("running");
  });

  it("skips extra resumes when start() already left both contexts running", async () => {
    start.mockImplementation(async () => {
      order.push("start");
      context.state = "running";
      raw.state = "running";
    });
    await unlockAudioContext();
    expect(context.resume).not.toHaveBeenCalled();
    expect(raw.resume).not.toHaveBeenCalled();
  });
});
