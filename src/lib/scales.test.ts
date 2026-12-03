import { describe, expect, it } from "vitest";
import { KEY_OPTIONS } from "../data/chords";
import { HIGH_PITCH, LOW_PITCH } from "../types";
import {
  isScalePitch,
  parseMusicalKey,
  rootPitchesInRange,
  scaleDegreeNames,
  scaleMembership,
  scalePitchClasses,
  scalePitchesInRange,
} from "./scales";

const ROLL_LOW = LOW_PITCH;
const ROLL_HIGH = HIGH_PITCH;

describe("parseMusicalKey", () => {
  it("parses the transport selector labels", () => {
    expect(parseMusicalKey("A min")).toEqual({ root: "A", rootPc: 9, quality: "min", label: "A min" });
    expect(parseMusicalKey("C maj")).toEqual({ root: "C", rootPc: 0, quality: "maj", label: "C maj" });
    expect(parseMusicalKey("F# min")).toEqual({ root: "F#", rootPc: 6, quality: "min", label: "F# min" });
    expect(parseMusicalKey("Bb maj")).toEqual({ root: "Bb", rootPc: 10, quality: "maj", label: "Bb maj" });
  });

  it("parses every KEY_OPTIONS entry", () => {
    for (const keyName of KEY_OPTIONS) {
      const parsed = parseMusicalKey(keyName);
      expect(parsed, `failed to parse ${keyName}`).not.toBeNull();
      expect(parsed?.label).toBe(keyName);
    }
  });

  it("rejects unknown labels", () => {
    expect(parseMusicalKey("H min")).toBeNull();
    expect(parseMusicalKey("A")).toBeNull();
    expect(parseMusicalKey("")).toBeNull();
  });
});

describe("scaleDegreeNames", () => {
  it("spells A minor as A B C D E F G", () => {
    expect(scaleDegreeNames("A min")).toEqual(["A", "B", "C", "D", "E", "F", "G"]);
  });

  it("spells C major as C D E F G A B", () => {
    expect(scaleDegreeNames("C maj")).toEqual(["C", "D", "E", "F", "G", "A", "B"]);
  });

  it("spells F# minor with sharps", () => {
    expect(scaleDegreeNames("F# min")).toEqual(["F#", "G#", "A", "B", "C#", "D", "E"]);
  });

  it("spells Bb major with flats", () => {
    expect(scaleDegreeNames("Bb maj")).toEqual(["Bb", "C", "D", "Eb", "F", "G", "A"]);
  });

  it("keeps D# minor's leading letter names (E# not F)", () => {
    expect(scaleDegreeNames("D# min")).toEqual(["D#", "E#", "F#", "G#", "A#", "B", "C#"]);
  });
});

describe("scalePitchClasses", () => {
  it("matches natural minor and major collections", () => {
    expect(scalePitchClasses("A min")).toEqual([9, 11, 0, 2, 4, 5, 7]);
    expect(scalePitchClasses("C maj")).toEqual([0, 2, 4, 5, 7, 9, 11]);
    expect(scalePitchClasses("F# min")).toEqual([6, 8, 9, 11, 1, 2, 4]);
    expect(scalePitchClasses("Bb maj")).toEqual([10, 0, 2, 3, 5, 7, 9]);
  });
});

describe("piano-roll range C3–C5 (MIDI 48–72)", () => {
  it("marks A minor tones and A roots across the roll", () => {
    expect(scalePitchesInRange("A min", ROLL_LOW, ROLL_HIGH)).toEqual([
      48, 50, 52, 53, 55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72,
    ]);
    expect(rootPitchesInRange("A min", ROLL_LOW, ROLL_HIGH)).toEqual([57, 69]);
    expect(scaleMembership(57, "A min")).toBe("root");
    expect(scaleMembership(60, "A min")).toBe("in");
    expect(scaleMembership(61, "A min")).toBe("out");
  });

  it("shares C major's collection with A minor but roots on C", () => {
    expect(scalePitchesInRange("C maj", ROLL_LOW, ROLL_HIGH)).toEqual(
      scalePitchesInRange("A min", ROLL_LOW, ROLL_HIGH),
    );
    expect(rootPitchesInRange("C maj", ROLL_LOW, ROLL_HIGH)).toEqual([48, 60, 72]);
    expect(scaleMembership(60, "C maj")).toBe("root");
    expect(scaleMembership(57, "C maj")).toBe("in");
  });

  it("highlights F# minor including black-key roots", () => {
    expect(scalePitchesInRange("F# min", ROLL_LOW, ROLL_HIGH)).toEqual([
      49, 50, 52, 54, 56, 57, 59, 61, 62, 64, 66, 68, 69, 71,
    ]);
    expect(rootPitchesInRange("F# min", ROLL_LOW, ROLL_HIGH)).toEqual([54, 66]);
    expect(isScalePitch(54, "F# min")).toBe(true);
    expect(isScalePitch(48, "F# min")).toBe(false);
  });

  it("highlights Bb major including Bb roots", () => {
    expect(scalePitchesInRange("Bb maj", ROLL_LOW, ROLL_HIGH)).toEqual([
      48, 50, 51, 53, 55, 57, 58, 60, 62, 63, 65, 67, 69, 70, 72,
    ]);
    expect(rootPitchesInRange("Bb maj", ROLL_LOW, ROLL_HIGH)).toEqual([58, 70]);
  });

  it("classifies every roll pitch as root, in, or out for each KEY_OPTIONS scale", () => {
    for (const keyName of KEY_OPTIONS) {
      const inScale = new Set(scalePitchesInRange(keyName, ROLL_LOW, ROLL_HIGH));
      const roots = new Set(rootPitchesInRange(keyName, ROLL_LOW, ROLL_HIGH));
      expect(inScale.size).toBeGreaterThan(0);
      expect(roots.size).toBeGreaterThan(0);
      for (let pitch = ROLL_LOW; pitch <= ROLL_HIGH; pitch += 1) {
        const membership = scaleMembership(pitch, keyName);
        if (roots.has(pitch)) expect(membership).toBe("root");
        else if (inScale.has(pitch)) expect(membership).toBe("in");
        else expect(membership).toBe("out");
      }
    }
  });
});
