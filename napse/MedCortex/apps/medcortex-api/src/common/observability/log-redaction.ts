const SENSITIVE_TERMS = [
  "password",
  "passwd",
  "pwd",
  "token",
  "secret",
  "authorization",
  "auth",
  "cookie",
  "apikey",
  "email",
  "phone",
  "telefone",
  "address",
  "endereco",
  "cpf",
  "cnpj",
  "patient",
  "paciente",
  "prompt",
  "message",
  "content",
  "body",
  "query",
  "headers",
  "diagnostic",
] as const;

function isSensitive(key: string): boolean {
  const normalized = key.toLowerCase().replace(/[^a-z0-9]/g, "");
  return SENSITIVE_TERMS.some((term) => normalized.includes(term));
}

function defineSafeEnumerable(
  target: Record<string, unknown>,
  key: string,
  value: unknown,
): void {
  Object.defineProperty(target, key, {
    value,
    enumerable: true,
    configurable: true,
    writable: true,
  });
}

export function sanitizeLogDetails(input: unknown): unknown {
  const visited = new WeakSet<object>();

  function recurse(value: unknown, depth: number): unknown {
    if (depth > 6) {
      return "[TRUNCATED]";
    }

    if (value === null) {
      return null;
    }
    if (value === undefined) {
      return "[UNDEFINED]";
    }

    const type = typeof value;
    if (type === "string" || type === "boolean") {
      return value;
    }
    if (type === "number") {
      return Number.isFinite(value) ? value : String(value);
    }
    if (type === "bigint") {
      return `${value}n`;
    }
    if (type === "symbol") {
      return "[SYMBOL]";
    }
    if (type === "function") {
      return "[FUNCTION]";
    }

    if (value instanceof Error) {
      try {
        return { name: value.name ?? "[UNAVAILABLE]" };
      } catch {
        return { name: "[UNAVAILABLE]" };
      }
    }
    if (value instanceof Date) {
      return Number.isNaN(value.getTime())
        ? "[UNAVAILABLE]"
        : value.toISOString();
    }
    if (Buffer.isBuffer(value) || value instanceof Uint8Array) {
      return "[BINARY]";
    }

    const objectValue = value as object;
    if (visited.has(objectValue)) {
      return "[CIRCULAR]";
    }

    visited.add(objectValue);
    let result: unknown;

    try {
      if (Array.isArray(value)) {
        const sanitizedArray: unknown[] = [];
        const limit = Math.min(value.length, 25);
        for (let index = 0; index < limit; index += 1) {
          try {
            sanitizedArray.push(recurse(value[index], depth + 1));
          } catch {
            sanitizedArray.push("[UNAVAILABLE]");
          }
        }
        if (value.length > 25) {
          sanitizedArray.push("[TRUNCATED]");
        }
        result = sanitizedArray;
      } else {
        const sanitizedObject: Record<string, unknown> = {};
        const keys = Object.keys(objectValue);
        const limit = Math.min(keys.length, 50);

        for (let index = 0; index < limit; index += 1) {
          const key = keys[index];
          if (isSensitive(key)) {
            defineSafeEnumerable(sanitizedObject, key, "[REDACTED]");
            continue;
          }

          try {
            defineSafeEnumerable(
              sanitizedObject,
              key,
              recurse(
                (objectValue as Record<string, unknown>)[key],
                depth + 1,
              ),
            );
          } catch {
            defineSafeEnumerable(sanitizedObject, key, "[UNAVAILABLE]");
          }
        }

        if (keys.length > 50) {
          defineSafeEnumerable(sanitizedObject, "_truncated", true);
        }
        result = sanitizedObject;
      }
    } catch {
      result = "[UNAVAILABLE]";
    }

    visited.delete(objectValue);
    return result;
  }

  return recurse(input, 0);
}
