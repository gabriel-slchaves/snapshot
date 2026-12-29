import { describe, expect, it } from "vitest";

import { sanitizeLogDetails } from "./log-redaction";

describe("sanitizeLogDetails", () => {
  it("redacts nested normalized sensitive terms", () => {
    const input = {
      user_phone_number: "123-456",
      nested: {
        "access-token-value": "secret-token",
        API_KEY: "secret-key",
        diagnosticDetails: { safe: "must-not-appear" },
      },
      safe: "visible",
    };
    const result = sanitizeLogDetails(input) as Record<string, unknown>;

    expect(result["user_phone_number"]).toBe("[REDACTED]");
    expect(result["safe"]).toBe("visible");
    const serialized = JSON.stringify(result);
    expect(serialized).not.toContain("123-456");
    expect(serialized).not.toContain("secret-token");
    expect(serialized).not.toContain("secret-key");
    expect(serialized).not.toContain("must-not-appear");
  });

  it("deep clones without mutating input or repeated sibling references", () => {
    const shared = { value: 1 };
    const input = { first: shared, second: shared, items: [shared] };
    const result = sanitizeLogDetails(input) as Record<string, unknown>;
    const first = result["first"] as Record<string, unknown>;
    const second = result["second"] as Record<string, unknown>;
    const items = result["items"] as unknown[];

    first["value"] = 999;
    expect(shared.value).toBe(1);
    expect(first).not.toBe(shared);
    expect(second).not.toBe(shared);
    expect(first).not.toBe(second);
    expect(items).not.toBe(input.items);
  });

  it("handles primitive and non-JSON scalar values safely", () => {
    const result = sanitizeLogDetails({
      string: "hello",
      number: 42,
      bool: true,
      nil: null,
      undef: undefined,
      fn: () => 42,
      sym: Symbol("s"),
      big: BigInt(123),
      inf: Infinity,
    }) as Record<string, unknown>;

    expect(result).toMatchObject({
      string: "hello",
      number: 42,
      bool: true,
      nil: null,
      undef: "[UNDEFINED]",
      fn: "[FUNCTION]",
      sym: "[SYMBOL]",
      big: "123n",
      inf: "Infinity",
    });
  });

  it("handles Date, Error, Buffer, and Uint8Array", () => {
    const error = new TypeError("must-not-appear");
    const result = sanitizeLogDetails({
      date: new Date("2024-01-15T00:00:00.000Z"),
      invalidDate: new Date("invalid"),
      error,
      buffer: Buffer.from("secret"),
      bytes: new Uint8Array([1, 2, 3]),
    }) as Record<string, unknown>;

    expect(result["date"]).toBe("2024-01-15T00:00:00.000Z");
    expect(result["invalidDate"]).toBe("[UNAVAILABLE]");
    expect(result["error"]).toEqual({ name: "TypeError" });
    expect(result["buffer"]).toBe("[BINARY]");
    expect(result["bytes"]).toBe("[BINARY]");
    expect(JSON.stringify(result)).not.toContain("must-not-appear");
  });

  it("caps arrays at 25 values plus a marker", () => {
    const small = Array.from({ length: 25 }, (_, index) => index);
    const large = Array.from({ length: 30 }, (_, index) => index);
    const result = sanitizeLogDetails({ small, large }) as Record<
      string,
      unknown
    >;
    const sanitizedSmall = result["small"] as unknown[];
    const sanitizedLarge = result["large"] as unknown[];

    expect(sanitizedSmall).toHaveLength(25);
    expect(sanitizedSmall[24]).toBe(24);
    expect(sanitizedLarge).toHaveLength(26);
    expect(sanitizedLarge[24]).toBe(24);
    expect(sanitizedLarge[25]).toBe("[TRUNCATED]");
  });

  it("caps objects at 50 values plus a marker", () => {
    const small = Object.fromEntries(
      Array.from({ length: 50 }, (_, index) => [`k${index}`, index]),
    );
    const large = Object.fromEntries(
      Array.from({ length: 55 }, (_, index) => [`k${index}`, index]),
    );
    const result = sanitizeLogDetails({ small, large }) as Record<
      string,
      unknown
    >;
    const sanitizedSmall = result["small"] as Record<string, unknown>;
    const sanitizedLarge = result["large"] as Record<string, unknown>;

    expect(Object.keys(sanitizedSmall)).toHaveLength(50);
    expect(
      Object.keys(sanitizedLarge).filter((key) => key !== "_truncated"),
    ).toHaveLength(50);
    expect(sanitizedLarge["_truncated"]).toBe(true);
  });

  it("truncates values deeper than six levels", () => {
    const input: Record<string, unknown> = {};
    let cursor = input;
    for (let index = 0; index < 8; index += 1) {
      cursor["child"] = {};
      cursor = cursor["child"] as Record<string, unknown>;
    }

    const result = sanitizeLogDetails(input) as Record<string, unknown>;
    let node: unknown = result;
    for (let index = 0; index < 7; index += 1) {
      node = (node as Record<string, unknown>)["child"];
    }
    expect(node).toBe("[TRUNCATED]");
  });

  it("marks genuine object and array cycles", () => {
    const objectCycle: Record<string, unknown> = { safe: true };
    objectCycle["self"] = objectCycle;
    const arrayCycle: unknown[] = [];
    arrayCycle.push(arrayCycle);

    const result = sanitizeLogDetails({
      objectCycle,
      arrayCycle,
    }) as Record<string, unknown>;

    expect(
      (result["objectCycle"] as Record<string, unknown>)["self"],
    ).toBe("[CIRCULAR]");
    expect((result["arrayCycle"] as unknown[])[0]).toBe("[CIRCULAR]");
  });

  it("supports null-prototype objects and prevents prototype pollution", () => {
    const nullPrototype = Object.create(null) as Record<string, unknown>;
    nullPrototype["safe"] = 1;
    const polluted = JSON.parse(
      '{"__proto__":{"polluted":true},"safe":2}',
    ) as Record<string, unknown>;

    const nullResult = sanitizeLogDetails(nullPrototype) as Record<
      string,
      unknown
    >;
    const pollutedResult = sanitizeLogDetails(polluted) as Record<
      string,
      unknown
    >;

    expect(nullResult["safe"]).toBe(1);
    expect(Object.getPrototypeOf(nullResult)).toBe(Object.prototype);
    expect(Object.getPrototypeOf(pollutedResult)).toBe(Object.prototype);
    expect("polluted" in Object.prototype).toBe(false);
  });

  it("marks an enumerable throwing getter unavailable", () => {
    const input = Object.defineProperty({}, "boom", {
      get() {
        throw new Error("must-not-appear");
      },
      enumerable: true,
    });
    const result = sanitizeLogDetails(input) as Record<string, unknown>;

    expect(result["boom"]).toBe("[UNAVAILABLE]");
  });
});
