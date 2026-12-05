import { isAnyArrayBuffer, isNativeError } from 'node:util/types';

const sensitiveKey =
  /(?:password(?:[-_]?hash)?|passwd|passphrase|token|secret|api[-_]?key|private[-_]?key|authorization|cookies?|set-cookie|credentials?|session[-_]?id)$/i;
const maxDepth = 8;
const maxNodes = 256;
const depthExceeded = '[MaxDepth]';
const truncated = '[Truncated]';
const httpSerializerKeys = new Set(['req', 'res']);
const nativeStackGetter = Object.getOwnPropertyDescriptor(
  new Error(),
  'stack',
)?.get;

interface LogTraversal {
  remaining: number;
  ancestors: WeakSet<object>;
}

/** Copies structured log data, redacting credential keys and breaking cycles. */
export function sanitizeLogValue(value: unknown): unknown {
  return copyLogValue(
    value,
    { remaining: maxNodes, ancestors: new WeakSet() },
    0,
  );
}

/** Sanitizes a Pino payload and leaves raw HTTP fields for their own serializers. */
export function sanitizeLogFields(
  fields: Record<string, unknown>,
): Record<string, unknown> {
  const traversal = {
    remaining: maxNodes - 1,
    ancestors: new WeakSet<object>([fields]),
  };
  const copy = copyLogRecord(fields, traversal, 0, httpSerializerKeys);
  for (const key of httpSerializerKeys) {
    const value = ownDataValue(fields, key);
    if (value !== undefined) copy[key] = value;
  }
  return copy;
}

/** Supplies Pino's bindings formatter with the own-property check it calls. */
export function sanitizeLogBindings(
  fields: Record<string, unknown>,
): Record<string, unknown> {
  return Object.defineProperty(sanitizeLogFields(fields), 'hasOwnProperty', {
    value: Object.prototype.hasOwnProperty,
    enumerable: false,
  });
}

/** Bounds traversal and tracks the active path so shared references still appear. */
function copyLogValue(
  value: unknown,
  traversal: LogTraversal,
  depth: number,
): unknown {
  if (traversal.remaining === 0) return truncated;
  traversal.remaining--;
  if (depth > maxDepth) return depthExceeded;
  if (typeof value === 'function') return undefined;
  if (value === null || typeof value !== 'object') return value;
  if (ArrayBuffer.isView(value) || isAnyArrayBuffer(value)) return '[Binary]';
  if (value instanceof Date) {
    return new Date(Date.prototype.getTime.call(value)).toJSON();
  }
  if (traversal.ancestors.has(value)) return '[Circular]';

  traversal.ancestors.add(value);
  try {
    if (Array.isArray(value)) {
      return copyLogArray(value, traversal, depth);
    }

    const copy = copyLogRecord(value, traversal, depth);

    if (isNativeError(value)) {
      const constructor: unknown =
        Object.getOwnPropertyDescriptor(value, 'constructor')?.value ??
        Object.getOwnPropertyDescriptor(
          Object.getPrototypeOf(value) ?? {},
          'constructor',
        )?.value;
      copy.type =
        typeof constructor === 'function' ? constructor.name : 'Error';
      const message = ownDataValue(value, 'message');
      copy.message = typeof message === 'string' ? message : '';
      const stack = Object.getOwnPropertyDescriptor(value, 'stack');
      const stackText: unknown =
        stack?.get && stack.get === nativeStackGetter
          ? nativeStackGetter.call(value)
          : stack?.value;
      if (typeof stackText === 'string') copy.stack = stackText;
      const cause = Object.getOwnPropertyDescriptor(value, 'cause');
      if (cause && 'value' in cause)
        copy.cause = copyLogValue(cause.value, traversal, depth + 1);
    }
    if (value instanceof AggregateError) {
      copy.aggregateErrors = copyLogValue(
        ownDataValue(value, 'errors'),
        traversal,
        depth + 1,
      );
    }

    return copy;
  } finally {
    traversal.ancestors.delete(value);
  }
}

/** Copies own data properties and marks the first omitted field when the budget runs out. */
function copyLogRecord(
  value: object,
  traversal: LogTraversal,
  depth: number,
  skippedKeys?: ReadonlySet<string>,
): Record<string, unknown> {
  const copy: Record<string, unknown> = Object.create(null);
  for (const key of Object.keys(value)) {
    if (skippedKeys?.has(key)) continue;
    if (traversal.remaining === 0) {
      copy[key] = truncated;
      break;
    }
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !('value' in descriptor)) {
      traversal.remaining--;
      continue;
    }
    if (depth === maxDepth || sensitiveKey.test(key)) {
      traversal.remaining--;
      copy[key] = depth === maxDepth ? depthExceeded : '[Redacted]';
    } else {
      copy[key] = copyLogValue(descriptor.value, traversal, depth + 1);
    }
  }
  return copy;
}

/** Preserves array positions within the budget and reads slots without invoking getters. */
function copyLogArray(
  value: readonly unknown[],
  traversal: LogTraversal,
  depth: number,
): unknown[] {
  const copy: unknown[] = [];
  for (let index = 0; index < value.length; index++) {
    if (traversal.remaining === 0) {
      copy.push(truncated);
      break;
    }
    copy.push(
      copyLogValue(ownDataValue(value, String(index)), traversal, depth + 1),
    );
  }
  return copy;
}

/** Reads an own data property while leaving accessor properties unevaluated. */
function ownDataValue(value: object, key: string): unknown {
  return Object.getOwnPropertyDescriptor(value, key)?.value;
}
