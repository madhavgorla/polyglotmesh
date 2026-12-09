import vm from 'vm';
import {
  analyzeStaticComplexity,
  buildTelemetrySnapshot,
  type CompiledJudgeResult,
  type ExecutionTelemetryPayload,
  type ParamTypeSpec,
  type PolyglotJudgeCase
} from './serverPolyglot.ts';

const JAVA_PRIMITIVE_OR_BUILTIN_TYPES = [
  'boolean',
  'byte',
  'short',
  'char',
  'int',
  'long',
  'float',
  'double',
  'void',
  'String',
  'Object',
  'Integer',
  'Long',
  'Double',
  'Float',
  'Boolean',
  'Character',
  'List',
  'ArrayList',
  'LinkedList',
  'Map',
  'HashMap',
  'TreeMap',
  'LinkedHashMap',
  'Set',
  'HashSet',
  'TreeSet',
  'Queue',
  'Deque',
  'ArrayDeque',
  'Stack',
  'PriorityQueue',
  'StringBuilder',
  'StringBuffer',
  'ListNode',
  'TreeNode',
  'Node',
  'Pair'
];

interface TokenStore {
  strings: string[];
  chars: string[];
}

function maskLiteralsAndComments(source: string): { masked: string; store: TokenStore } {
  const store: TokenStore = { strings: [], chars: [] };
  let out = '';
  let i = 0;
  const n = source.length;

  while (i < n) {
    const ch = source[i];
    const next = source[i + 1];

    // Line comment
    if (ch === '/' && next === '/') {
      while (i < n && source[i] !== '\n') i += 1;
      continue;
    }

    // Block comment (preserve newlines for accurate line mapping)
    if (ch === '/' && next === '*') {
      i += 2;
      while (i < n && !(source[i] === '*' && source[i + 1] === '/')) {
        if (source[i] === '\n') out += '\n';
        i += 1;
      }
      i += 2;
      out += ' ';
      continue;
    }

    // String literal
    if (ch === '"') {
      let j = i + 1;
      while (j < n) {
        if (source[j] === '\\') {
          j += 2;
          continue;
        }
        if (source[j] === '"') {
          j += 1;
          break;
        }
        j += 1;
      }
      const lit = source.slice(i, j);
      const id = store.strings.length;
      store.strings.push(lit);
      out += `__PM_STR_${id}__`;
      i = j;
      continue;
    }

    // Char literal
    if (ch === "'") {
      let j = i + 1;
      while (j < n) {
        if (source[j] === '\\') {
          j += 2;
          continue;
        }
        if (source[j] === "'") {
          j += 1;
          break;
        }
        j += 1;
      }
      const lit = source.slice(i, j);
      const id = store.chars.length;
      store.chars.push(lit);
      out += `__PM_CHR_${id}__`;
      i = j;
      continue;
    }

    out += ch;
    i += 1;
  }

  return { masked: out, store };
}

function unmaskLiterals(code: string, store: TokenStore): string {
  let res = code.replace(/__PM_STR_(\d+)__/g, (_, idx) => store.strings[Number(idx)] ?? '""');
  res = res.replace(/__PM_CHR_(\d+)__/g, (_, idx) => store.chars[Number(idx)] ?? "''");
  return res;
}

function stripBalancedGenerics(code: string): string {
  // Strip Java generic type argument blocks like <Integer>, <String, List<Integer>>, <>
  // while leaving comparison operators (<, <=, >, >=, <<, >>) intact.
  let out = '';
  let i = 0;
  const n = code.length;
  while (i < n) {
    if (code[i] === '<') {
      // Heuristic: generics start after an identifier or 'new Type' or comma/whitespace before a type name or immediate '>' (diamond <>)
      const prevNonSpace = (() => {
        let k = out.length - 1;
        while (k >= 0 && /\s/.test(out[k])) k -= 1;
        return k >= 0 ? out[k] : '';
      })();

      if (code[i + 1] === '>') {
        i += 2;
        continue;
      }

      if (/[A-Za-z0-9_$\.]/.test(prevNonSpace)) {
        // Scan ahead to see if this looks like a balanced <Type[, Type]> list before >
        let depth = 1;
        let j = i + 1;
        let looksLikeType = true;
        while (j < n && depth > 0) {
          const c = code[j];
          if (c === '<') depth += 1;
          else if (c === '>') depth -= 1;
          else if (!/[A-Za-z0-9_$,.\s?\[\]]/.test(c)) {
            looksLikeType = false;
            break;
          }
          if (j - i > 120) {
            looksLikeType = false;
            break;
          }
          j += 1;
        }
        if (looksLikeType && depth === 0) {
          // Confirm the first non-space char inside <...> starts with an uppercase type, primitive, or '?'
          const inner = code.slice(i + 1, j - 1).trim();
          if (
            inner.length > 0 &&
            (/^[A-Z?]/.test(inner) ||
              /^(?:int|long|double|float|boolean|char|byte|short)\b/.test(inner))
          ) {
            i = j;
            continue;
          }
        }
      }
    }
    out += code[i];
    i += 1;
  }
  return out;
}

function stripJavaParamTypes(paramsRaw: string): string {
  if (!paramsRaw.trim()) return '';
  return paramsRaw
    .split(',')
    .map((part) => {
      const trimmed = part.trim().replace(/\bfinal\s+/g, '');
      const tokens = trimmed.split(/\s+/);
      return tokens[tokens.length - 1] || trimmed;
    })
    .join(', ');
}

function convertTypedArrayAllocations(code: string): string {
  let out = code;
  // new int[]{1, 2, 3} / new String[]{"a", "b"} / new Integer[]{...}
  out = out.replace(
    /\bnew\s+(?:int|long|double|float|boolean|char|byte|short|String|Integer|Object)(?:\s*\[\s*\])+\s*\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}/g,
    (_, inner) => `[${inner.replace(/\{/g, '[').replace(/\}/g, ']')}]`
  );

  // new int[m][n]
  out = out.replace(
    /\bnew\s+(int|long|double|float|boolean|char|byte|short|String|Integer|Object)\s*\[([^\[\]]+)\]\s*\[([^\[\]]+)\]/g,
    (_, type, rows, cols) => {
      const defVal = type === 'boolean' ? 'false' : type === 'String' ? '""' : type === 'char' ? "'\\0'" : '0';
      return `Array.from({ length: ${rows} }, () => new Array(${cols}).fill(${defVal}))`;
    }
  );

  // new int[n]
  out = out.replace(
    /\bnew\s+(int|long|double|float|boolean|char|byte|short|String|Integer|Object)\s*\[([^\[\]]+)\]/g,
    (_, type, len) => {
      const defVal = type === 'boolean' ? 'false' : type === 'String' ? '""' : type === 'char' ? "'\\0'" : '0';
      return `new Array(${len}).fill(${defVal})`;
    }
  );

  // new int[m][] (jagged 2D array)
  out = out.replace(
    /\bnew\s+(?:int|long|double|float|boolean|char|byte|short|String|Integer|Object)\s*\[([^\[\]]+)\]\s*\[\s*\]/g,
    (_, rows) => `new Array(${rows})`
  );

  return out;
}

export function transpileJavaToJs(javaCode: string): string {
  const { masked, store } = maskLiteralsAndComments(javaCode);

  let code = masked;

  // Strip package & import declarations (preserve line count!)
  code = code.replace(/^\s*(?:package|import)\s+[^;\n]+;?/gm, '');

  // Strip annotations like @Override
  code = code.replace(/@[A-Za-z_][A-Za-z0-9_]*/g, '');

  // Strip generic type arguments like <Integer>, <String, Integer>, <>
  code = stripBalancedGenerics(code);

  // Normalize System.out / System.err
  code = code.replace(/\bSystem\s*\.\s*out\s*\.\s*println\b/g, '__pmOut.println');
  code = code.replace(/\bSystem\s*\.\s*out\s*\.\s*print\b/g, '__pmOut.print');
  code = code.replace(/\bSystem\s*\.\s*out\s*\.\s*printf\b/g, '__pmOut.printf');
  code = code.replace(/\bSystem\s*\.\s*err\s*\.\s*println\b/g, '__pmOut.println');

  // Integer / Character / Long / Double helpers & constants
  code = code.replace(/\bInteger\s*\.\s*MAX_VALUE\b/g, '2147483647');
  code = code.replace(/\bInteger\s*\.\s*MIN_VALUE\b/g, '-2147483648');
  code = code.replace(/\bLong\s*\.\s*MAX_VALUE\b/g, 'Number.MAX_SAFE_INTEGER');
  code = code.replace(/\bLong\s*\.\s*MIN_VALUE\b/g, 'Number.MIN_SAFE_INTEGER');
  code = code.replace(/\bDouble\s*\.\s*MAX_VALUE\b/g, 'Number.MAX_VALUE');

  // Numeric literal suffixes (100L -> 100, 1.5f -> 1.5)
  code = code.replace(/\b(\d+)[lL]\b/g, '$1');
  code = code.replace(/\b(\d+(?:\.\d+)?)[fFdD]\b/g, '$1');

  // Convert new Type[]{...} and new Type[n]
  code = convertTypedArrayAllocations(code);

  // Convert char arithmetic like ch - 'a', 'z' - ch, s.charAt(i) - '0', and ('a' + offset)
  code = code.replace(
    /([A-Za-z_][A-Za-z0-9_.\[\]()]*(?:\s*\([^()]*\))?|__PM_CHR_\d+__)\s*-\s*(__PM_CHR_\d+__)/g,
    '__pmCharDiff($1, $2)'
  );
  code = code.replace(
    /(__PM_CHR_\d+__)\s*-\s*([A-Za-z_][A-Za-z0-9_.\[\]()]*(?:\s*\([^()]*\))?)/g,
    '__pmCharDiff($1, $2)'
  );

  // Convert Java .length() calls (String / StringBuilder) to __pmLen(), leaving .length properties intact
  code = code.replace(/\.length\s*\(\s*\)/g, '.__pmLen()');

  // Convert Java primitive casts like (int) expr, (long) expr, (double) expr, (char) expr
  code = code.replace(/\(\s*(?:int|long|short|byte)\s*\)\s*([A-Za-z_][A-Za-z0-9_.]*(?:\([^()]*\))?|\([^()]+\)|[0-9.]+)/g, 'Math.trunc($1)');
  code = code.replace(/\(\s*(?:double|float)\s*\)\s*([A-Za-z_][A-Za-z0-9_.]*(?:\([^()]*\))?|\([^()]+\)|[0-9.]+)/g, 'Number($1)');
  code = code.replace(
    /\(\s*char\s*\)\s*\(\s*(__PM_CHR_\d+__)\s*\+\s*([^)]+)\s*\)/g,
    'String.fromCharCode($1.charCodeAt(0) + ($2))'
  );
  code = code.replace(/\(\s*char\s*\)\s*([A-Za-z_][A-Za-z0-9_.]*(?:\([^()]*\))?|\([^()]+\)|[0-9]+)/g, '__pmToChar($1)');

  // Track class names so constructors (`ClassName(...) {`) become `constructor(...) {`
  const classNames = new Set<string>();
  code = code.replace(/\b(?:public\s+|private\s+|protected\s+|static\s+|final\s+|abstract\s+)*class\s+([A-Za-z_][A-Za-z0-9_]*)\b/g, (_, cname) => {
    classNames.add(cname);
    return `class ${cname}`;
  });

  // Enhanced for-each loop: for (Type var : expr) or for (Map.Entry var : expr)
  const typePattern = `(?:final\\s+)?(?:[A-Za-z_][A-Za-z0-9_$.]*(?:\\s*\\[\\s*\\])*)`;
  code = code.replace(
    new RegExp(
      `\\bfor\\s*\\(\\s*${typePattern}\\s+([A-Za-z_][A-Za-z0-9_]*)\\s*:\\s*((?:[^()]+|\\((?:[^()]+|\\([^()]*\\))*\\))+)\\)`,
      'g'
    ),
    'for (let $1 of $2)'
  );

  // Standard for-loop header type: for (int i = 0...; ...)
  const builtinTypeGroup = JAVA_PRIMITIVE_OR_BUILTIN_TYPES.join('|');
  code = code.replace(
    new RegExp(`\\bfor\\s*\\(\\s*(?:final\\s+)?(?:${builtinTypeGroup}|[A-Z][A-Za-z0-9_]*)(?:\\s*\\[\\s*\\])*\\s+`, 'g'),
    'for (let '
  );

  // Lambda parameters with explicit types: (int a, int b) -> ... or (a, b) -> ...
  code = code.replace(
    new RegExp(`\\(\\s*(?:${builtinTypeGroup}|[A-Z][A-Za-z0-9_]*)\\s+([A-Za-z_][A-Za-z0-9_]*)\\s*,\\s*(?:${builtinTypeGroup}|[A-Z][A-Za-z0-9_]*)\\s+([A-Za-z_][A-Za-z0-9_]*)\\s*\\)\\s*->`, 'g'),
    '($1, $2) =>'
  );
  code = code.replace(
    /\(\s*([A-Za-z_][A-Za-z0-9_]*(?:\s*,\s*[A-Za-z_][A-Za-z0-9_]*)*)\s*\)\s*->/g,
    '($1) =>'
  );
  code = code.replace(/\b([A-Za-z_][A-Za-z0-9_]*)\s*->/g, '($1) =>');

  // Replace Java array brace initializer in assignments (`= {1, 2, 3};` -> `= [1, 2, 3];`)
  // Done prior to brace segmentation so array initializer braces don't shift block depth.
  code = code.replace(
    /=\s*\{([^{};]*(?:\{[^{};]*\}[^{};]*)*)\}\s*;/g,
    (_, inner) => `= [${inner.replace(/\{/g, '[').replace(/\}/g, ']')}];`
  );

  // Split a line into statement/brace segments (preserving exact \n line numbers)
  const splitLineSegments = (rawLine: string): string[] => {
    const segments: string[] = [];
    let start = 0;
    let parenDepth = 0;
    for (let i = 0; i < rawLine.length; i += 1) {
      const ch = rawLine[i];
      if (ch === '(') parenDepth += 1;
      else if (ch === ')') parenDepth = Math.max(0, parenDepth - 1);
      else if (parenDepth === 0 && (ch === '{' || ch === '}' || ch === ';')) {
        segments.push(rawLine.slice(start, i + 1));
        start = i + 1;
      }
    }
    if (start < rawLine.length) {
      segments.push(rawLine.slice(start));
    }
    return segments.length > 0 ? segments : [''];
  };

  // Segment-by-segment / declaration transformations inside classes & methods
  const lines = code.split('\n');
  let braceDepth = 0;
  const classStack: Array<{ name: string; depth: number }> = [];

  const transformedLines = lines.map((rawLine) => {
    const segments = splitLineSegments(rawLine);
    const outSegments = segments.map((rawSeg) => {
      let seg = rawSeg;

      // Detect entering class (supports nested helper classes)
      const classDecl = seg.match(/^\s*class\s+([A-Za-z_][A-Za-z0-9_]*)/);
      if (classDecl) {
        classStack.push({ name: classDecl[1], depth: braceDepth + 1 });
      }

      const activeClass = classStack.length > 0 ? classStack[classStack.length - 1] : null;
      const insideClassBody = activeClass !== null && braceDepth === activeClass.depth;

      if (insideClassBody && activeClass) {
        // Constructor matching currentClass: public ClassName(Type a, Type b) {
        const ctorRe = new RegExp(
          `^(\\s*)(?:(?:public|private|protected)\\s+)?(${activeClass.name})\\s*\\(([^)]*)\\)\\s*(?:throws\\s+[A-Za-z0-9_.,\\s]+)?(\\{?)`
        );
        const ctorMatch = seg.match(ctorRe);
        if (ctorMatch) {
          const [, indent, , paramsRaw, brace] = ctorMatch;
          seg = `${indent}constructor(${stripJavaParamTypes(paramsRaw)}) ${brace}`;
        } else {
          // Method declaration: [modifiers] ReturnType methodName(Type1 a, Type2 b) {
          const methodRe =
            /^(\s*)(?:(?:public|private|protected|static|final|synchronized|abstract)\s+)*(?:[A-Za-z_][A-Za-z0-9_$.]*(?:\s*\[\s*\])*)\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]*)\)\s*(?:throws\s+[A-Za-z0-9_.,\s]+)?(\{?)/;
          const mMatch = seg.match(methodRe);
          if (mMatch && !/^\s*(?:if|for|while|switch|catch|return|new)\b/.test(seg)) {
            const [, indent, methodName, paramsRaw, brace] = mMatch;
            const isStatic = /\bstatic\b/.test(seg.slice(0, seg.indexOf(methodName)));
            seg = `${indent}${isStatic ? 'static ' : ''}${methodName}(${stripJavaParamTypes(paramsRaw)}) ${brace}`;
          } else {
            // Class field: private int count = 0; -> count = 0;
            seg = seg.replace(
              new RegExp(
                `^(\\s*)(?:(?:public|private|protected|static|final)\\s+)*(?:${builtinTypeGroup}|[A-Z][A-Za-z0-9_]*)(?:\\s*\\[\\s*\\])*\\s+`
              ),
              '$1'
            );
          }
        }
      } else {
        // Local variable declaration inside method/block:
        // e.g. int[] res = [-1, -1]; OR List res = new ArrayList(); OR int a = 0, b = 1;
        seg = seg.replace(
          new RegExp(
            `^(\\s*)(?:final\\s+)?(?:${builtinTypeGroup}|[A-Z][A-Za-z0-9_]*)(?:\\s*\\[\\s*\\])*\\s+([A-Za-z_][A-Za-z0-9_]*(?:\\s*=|\\s*,|\\s*;))`
          ),
          '$1let $2'
        );
      }

      // Update brace depth for next segment
      for (const ch of seg) {
        if (ch === '{') braceDepth += 1;
        else if (ch === '}') {
          braceDepth = Math.max(0, braceDepth - 1);
          while (classStack.length > 0 && braceDepth < classStack[classStack.length - 1].depth) {
            classStack.pop();
          }
        }
      }

      return seg;
    });

    return outSegments.join('');
  });

  code = transformedLines.join('\n');

  // Integer division guard for array indices like `[mid / 2]`
  code = code.replace(/\[([^[\]\n]+\/\s*\d+)\]/g, '[Math.trunc($1)]');

  return unmaskLiterals(code, store);
}

export const JAVA_RUNTIME_PREAMBLE = `
var __pmStdinText = typeof __pmStdinText === 'string' ? __pmStdinText : '';
var __pmOutBuf = [];
var __pmOut = {
  println: (...args) => __pmOutBuf.push(args.map((a) => __pmPrintVal(a)).join(' ')),
  print: (...args) => {
    const text = args.map((a) => __pmPrintVal(a)).join(' ');
    if (__pmOutBuf.length === 0) __pmOutBuf.push(text);
    else __pmOutBuf[__pmOutBuf.length - 1] += text;
  },
  printf: (fmt, ...args) => {
    let idx = 0;
    const formatted = String(fmt).replace(/%[sdfbcx%]/g, (m) => {
      if (m === '%%') return '%';
      return idx < args.length ? String(args[idx++]) : m;
    });
    __pmOut.print(formatted);
  }
};
var System = { in: '__pmStdin__', out: __pmOut, err: __pmOut };
class Scanner {
  constructor(src) {
    const raw = typeof src === 'string' && src !== '__pmStdin__' ? src : String(__pmStdinText || '');
    this._raw = raw;
    this._tokens = raw.trim() ? raw.trim().split(/\\s+/) : [];
    this._lines = raw.split(/\\r?\\n/);
    this._idx = 0;
    this._lineIdx = 0;
  }
  hasNext() { return this._idx < this._tokens.length; }
  hasNextInt() { return this.hasNext() && /^-?\\d+$/.test(this._tokens[this._idx]); }
  next() { return this.hasNext() ? this._tokens[this._idx++] : ''; }
  nextInt() { return parseInt(this.next() || '0', 10); }
  nextLong() { return parseInt(this.next() || '0', 10); }
  nextDouble() { return parseFloat(this.next() || '0'); }
  nextLine() {
    if (this._lineIdx < this._lines.length) return this._lines[this._lineIdx++];
    return '';
  }
  close() {}
}

function __pmPrintVal(v) {
  if (v === null || v === undefined) return 'null';
  if (v instanceof StringBuilder) return v.toString();
  if (Array.isArray(v)) return JSON.stringify(v);
  return String(v);
}

function __pmCharDiff(a, b) {
  const ca = typeof a === 'number' ? a : String(a).charCodeAt(0);
  const cb = typeof b === 'number' ? b : String(b).charCodeAt(0);
  return ca - cb;
}

function __pmToChar(x) {
  return typeof x === 'number' ? String.fromCharCode(x) : String(x).charAt(0);
}

if (!String.prototype.__pmLen) {
  Object.defineProperty(String.prototype, '__pmLen', {
    value: function() { return this.length; },
    enumerable: false,
    configurable: true
  });
}
if (!String.prototype.isEmpty) {
  Object.defineProperty(String.prototype, 'isEmpty', {
    value: function() { return this.length === 0; },
    enumerable: false,
    configurable: true
  });
}
if (!String.prototype.equals) {
  Object.defineProperty(String.prototype, 'equals', {
    value: function(other) { return String(this) === String(other); },
    enumerable: false,
    configurable: true
  });
}
if (!String.prototype.equalsIgnoreCase) {
  Object.defineProperty(String.prototype, 'equalsIgnoreCase', {
    value: function(other) { return String(this).toLowerCase() === String(other).toLowerCase(); },
    enumerable: false,
    configurable: true
  });
}
if (!String.prototype.compareTo) {
  Object.defineProperty(String.prototype, 'compareTo', {
    value: function(other) {
      const a = String(this), b = String(other);
      return a < b ? -1 : a > b ? 1 : 0;
    },
    enumerable: false,
    configurable: true
  });
}
if (!String.prototype.toCharArray) {
  Object.defineProperty(String.prototype, 'toCharArray', {
    value: function() { return Array.from(String(this)); },
    enumerable: false,
    configurable: true
  });
}
if (!String.prototype.toLowerCase) {
  // native
}
if (!String.prototype.contains) {
  Object.defineProperty(String.prototype, 'contains', {
    value: function(s) { return this.includes(String(s)); },
    enumerable: false,
    configurable: true
  });
}
Object.assign(String, {
  valueOf: (v) => String(v)
});

// Java List / ArrayList / LinkedList / Stack / Queue / Deque helpers on Array
class ArrayList extends Array {
  constructor(init) {
    if (typeof init === 'number') { super(); }
    else if (Array.isArray(init)) { super(...init); }
    else if (init && typeof init[Symbol.iterator] === 'function') { super(...init); }
    else { super(); }
  }
  add(a, b) {
    if (arguments.length === 2 && typeof a === 'number') {
      this.splice(a, 0, b);
      return true;
    }
    this.push(a);
    return true;
  }
  addAll(other) { if (other) for (const x of other) this.push(x); return true; }
  get(i) { return this[i]; }
  set(i, v) { const old = this[i]; this[i] = v; return old; }
  size() { return this.length; }
  isEmpty() { return this.length === 0; }
  contains(v) { return this.includes(v); }
  remove(idxOrVal) {
    if (typeof idxOrVal === 'number') return this.splice(idxOrVal, 1)[0];
    const i = this.indexOf(idxOrVal);
    if (i >= 0) { this.splice(i, 1); return true; }
    return false;
  }
  removeLast() { return this.pop(); }
  removeFirst() { return this.shift(); }
  addLast(v) { this.push(v); }
  addFirst(v) { this.unshift(v); }
  offer(v) { this.push(v); return true; }
  offerLast(v) { this.push(v); return true; }
  offerFirst(v) { this.unshift(v); return true; }
  poll() { return this.shift() ?? null; }
  pollFirst() { return this.shift() ?? null; }
  pollLast() { return this.pop() ?? null; }
  peek() { return this.length > 0 ? this[0] : null; }
  peekFirst() { return this.length > 0 ? this[0] : null; }
  peekLast() { return this.length > 0 ? this[this.length - 1] : null; }
  clear() { this.length = 0; }
  toArray() { return [...this]; }
}
class LinkedList extends ArrayList {}
class ArrayDeque extends ArrayList {
  push(v) { this.unshift(v); }
  pop() { return this.shift(); }
  peek() { return this.length > 0 ? this[0] : null; }
}
class Stack extends ArrayList {
  peek() { return this.length > 0 ? this[this.length - 1] : null; }
  empty() { return this.length === 0; }
}

class PriorityQueue {
  constructor(cmpOrCap) {
    this._heap = [];
    this._cmp = typeof cmpOrCap === 'function' ? cmpOrCap : (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  }
  size() { return this._heap.length; }
  isEmpty() { return this._heap.length === 0; }
  peek() { return this._heap.length > 0 ? this._heap[0] : null; }
  offer(val) {
    this._heap.push(val);
    let i = this._heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this._cmp(this._heap[i], this._heap[p]) < 0) {
        const tmp = this._heap[i]; this._heap[i] = this._heap[p]; this._heap[p] = tmp;
        i = p;
      } else break;
    }
    return true;
  }
  add(val) { return this.offer(val); }
  poll() {
    if (this._heap.length === 0) return null;
    const top = this._heap[0];
    const last = this._heap.pop();
    if (this._heap.length > 0) {
      this._heap[0] = last;
      let i = 0;
      const n = this._heap.length;
      while (true) {
        let best = i;
        const l = 2 * i + 1, r = 2 * i + 2;
        if (l < n && this._cmp(this._heap[l], this._heap[best]) < 0) best = l;
        if (r < n && this._cmp(this._heap[r], this._heap[best]) < 0) best = r;
        if (best === i) break;
        const tmp = this._heap[i]; this._heap[i] = this._heap[best]; this._heap[best] = tmp;
        i = best;
      }
    }
    return top;
  }
  remove() { return this.poll(); }
}

class HashMap extends Map {
  put(k, v) { const prev = this.get(k); super.set(k, v); return prev ?? null; }
  get(k) { return super.has(k) ? super.get(k) : null; }
  getOrDefault(k, def) { return super.has(k) ? super.get(k) : def; }
  containsKey(k) { return super.has(k); }
  containsValue(v) { for (const val of super.values()) if (val === v) return true; return false; }
  remove(k) { const prev = this.get(k); super.delete(k); return prev; }
  size() { return super.size; }
  isEmpty() { return super.size === 0; }
  keySet() { return new ArrayList(super.keys()); }
  values() { return new ArrayList(super.values()); }
  entrySet() {
    const out = new ArrayList();
    for (const [k, v] of super.entries()) {
      out.push({ key: k, value: v, getKey: () => k, getValue: () => v });
    }
    return out;
  }
  computeIfAbsent(k, fn) {
    if (!super.has(k)) {
      const val = fn(k);
      super.set(k, val);
      return val;
    }
    return super.get(k);
  }
}
class LinkedHashMap extends HashMap {}
class TreeMap extends HashMap {}

class HashSet extends Set {
  add(v) { const had = super.has(v); super.add(v); return !had; }
  contains(v) { return super.has(v); }
  remove(v) { return super.delete(v); }
  size() { return super.size; }
  isEmpty() { return super.size === 0; }
}
class TreeSet extends HashSet {}

class StringBuilder {
  constructor(init = '') { this._chars = Array.from(String(init)); }
  append(v) {
    const s = v === null || v === undefined ? 'null' : String(v);
    for (const ch of s) this._chars.push(ch);
    return this;
  }
  insert(idx, v) {
    const s = Array.from(String(v));
    this._chars.splice(idx, 0, ...s);
    return this;
  }
  deleteCharAt(idx) { this._chars.splice(idx, 1); return this; }
  setCharAt(idx, ch) { this._chars[idx] = String(ch).charAt(0); }
  charAt(idx) { return this._chars[idx]; }
  reverse() { this._chars.reverse(); return this; }
  __pmLen() { return this._chars.length; }
  toString() { return this._chars.join(''); }
}
class StringBuffer extends StringBuilder {}

const Arrays = {
  sort: (arr, cmp) => {
    if (!Array.isArray(arr)) return;
    if (typeof cmp === 'function') arr.sort(cmp);
    else if (arr.length > 0 && typeof arr[0] === 'number') arr.sort((a, b) => a - b);
    else arr.sort();
  },
  fill: (arr, val) => arr.fill(val),
  copyOf: (arr, len) => {
    const out = arr.slice(0, len);
    while (out.length < len) out.push(0);
    return out;
  },
  copyOfRange: (arr, from, to) => arr.slice(from, to),
  equals: (a, b) => JSON.stringify(a) === JSON.stringify(b),
  toString: (a) => JSON.stringify(a),
  asList: (...items) => {
    if (items.length === 1 && Array.isArray(items[0])) return new ArrayList(items[0]);
    return new ArrayList(items);
  }
};

const Collections = {
  sort: (list, cmp) => Arrays.sort(list, cmp),
  reverse: (list) => list.reverse(),
  swap: (list, i, j) => { const t = list[i]; list[i] = list[j]; list[j] = t; },
  max: (list) => Math.max(...list),
  min: (list) => Math.min(...list)
};

const List = {
  of: (...items) => new ArrayList(items)
};

const Character = {
  isLetterOrDigit: (ch) => /[a-zA-Z0-9]/.test(String(ch)),
  isDigit: (ch) => /[0-9]/.test(String(ch)),
  isLetter: (ch) => /[a-zA-Z]/.test(String(ch)),
  toLowerCase: (ch) => String(ch).toLowerCase(),
  toUpperCase: (ch) => String(ch).toUpperCase()
};

const Integer = {
  MAX_VALUE: 2147483647,
  MIN_VALUE: -2147483648,
  parseInt: (s, radix = 10) => parseInt(String(s), radix),
  valueOf: (s) => parseInt(String(s), 10),
  bitCount: (n) => {
    let x = n >>> 0, c = 0;
    while (x) { c += x & 1; x >>>= 1; }
    return c;
  },
  compare: (a, b) => (a < b ? -1 : a > b ? 1 : 0)
};

class ListNode {
  constructor(val = 0, next = null) {
    this.val = val;
    this.next = next;
  }
}

class TreeNode {
  constructor(val = 0, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

function __pmArrToList(arr) {
  const dummy = new ListNode(0);
  let curr = dummy;
  for (const v of arr) { curr.next = new ListNode(v); curr = curr.next; }
  return dummy.next;
}

function __pmArrToTree(arr) {
  if (!arr || arr.length === 0 || arr[0] === null) return null;
  const root = new TreeNode(arr[0]);
  const q = [root];
  let i = 1;
  while (q.length > 0 && i < arr.length) {
    const n = q.shift();
    if (i < arr.length && arr[i] !== null) { n.left = new TreeNode(arr[i]); q.push(n.left); }
    i += 1;
    if (i < arr.length && arr[i] !== null) { n.right = new TreeNode(arr[i]); q.push(n.right); }
    i += 1;
  }
  return root;
}

function __pmSerializeOut(val) {
  if (val === null || val === undefined) return null;
  if (val instanceof ListNode) {
    const out = [];
    const seen = new Set();
    let curr = val;
    while (curr && !seen.has(curr) && out.length < 5000) {
      seen.add(curr);
      out.push(curr.val);
      curr = curr.next;
    }
    return out;
  }
  if (val instanceof TreeNode) {
    const out = [];
    const q = [val];
    while (q.length > 0 && out.length < 5000) {
      const n = q.shift();
      if (n) {
        out.push(n.val);
        q.push(n.left);
        q.push(n.right);
      } else {
        out.push(null);
      }
    }
    while (out.length > 0 && out[out.length - 1] === null) out.pop();
    return out;
  }
  if (val instanceof StringBuilder) return val.toString();
  if (Array.isArray(val)) return val.map(__pmSerializeOut);
  return val;
}
`;

export function checkJavaFallbackSyntax(javaCode: string): {
  valid: boolean;
  errors: Array<{ line: number; column: number; message: string; severity: 'error' }>;
} {
  if (!javaCode || !javaCode.trim()) {
    return { valid: true, errors: [] };
  }

  // Structural brace balance check with exact Java line number
  const { masked } = maskLiteralsAndComments(javaCode);
  const stack: Array<{ ch: string; line: number; col: number }> = [];
  const pairs: Record<string, string> = { ')': '(', ']': '[', '}': '{' };
  const lines = masked.split('\n');

  for (let lnIdx = 0; lnIdx < lines.length; lnIdx += 1) {
    const lineText = lines[lnIdx];
    for (let colIdx = 0; colIdx < lineText.length; colIdx += 1) {
      const c = lineText[colIdx];
      if (c === '(' || c === '[' || c === '{') {
        stack.push({ ch: c, line: lnIdx + 1, col: colIdx + 1 });
      } else if (c === ')' || c === ']' || c === '}') {
        const top = stack.pop();
        if (!top || top.ch !== pairs[c]) {
          return {
            valid: false,
            errors: [
              {
                line: lnIdx + 1,
                column: colIdx + 1,
                message: `SyntaxError: unexpected '${c}'`,
                severity: 'error'
              }
            ]
          };
        }
      }
    }
  }

  if (stack.length > 0) {
    const unclosed = stack[stack.length - 1];
    return {
      valid: false,
      errors: [
        {
          line: unclosed.line,
          column: unclosed.col,
          message: `SyntaxError: unclosed '${unclosed.ch}'`,
          severity: 'error'
        }
      ]
    };
  }

  // Also run transpiled code through vm.Script syntax parser
  try {
    const jsBody = transpileJavaToJs(javaCode);
    new vm.Script(`${JAVA_RUNTIME_PREAMBLE}\n${jsBody}`, { filename: 'Solution.java' });
    return { valid: true, errors: [] };
  } catch (err: any) {
    const lineMatch = String(err?.stack || '').match(/Solution\.java:(\d+)/);
    const preambleLines = JAVA_RUNTIME_PREAMBLE.split('\n').length;
    const rawLine = lineMatch ? parseInt(lineMatch[1], 10) - preambleLines : 1;
    return {
      valid: false,
      errors: [
        {
          line: Math.max(1, rawLine),
          column: 1,
          message: err?.message ? `SyntaxError: ${err.message}` : 'Syntax error in Java source',
          severity: 'error'
        }
      ]
    };
  }
}

export function buildJavaWrappedJs(code: string): string {
  const jsCode = transpileJavaToJs(code);
  const classMatch = code.match(/\bclass\s+([A-Za-z_][A-Za-z0-9_]*)/);
  const mainClass = classMatch ? classMatch[1] : 'Main';
  const hasMain = /\bpublic\s+static\s+void\s+main\s*\(/.test(code);
  return hasMain
    ? `${jsCode}\nif (typeof ${mainClass} !== 'undefined' && typeof ${mainClass}.main === 'function') { ${mainClass}.main([]); }\n`
    : `function __pmUserMain() {\n${jsCode}\n}\n__pmUserMain();`;
}

export async function executeJavaFallbackScript(
  code: string,
  timeoutMs: number,
  stdinText = ''
): Promise<{
  success: boolean;
  output: string;
  error: string | null;
  engine: string;
  executionTimeMs: number;
  compileTimeMs: number;
  peakMemoryKb: number;
  memoryUsedMb: number;
  telemetry: ExecutionTelemetryPayload;
}> {
  const engine = 'Java Sandbox Runtime (GraalVM Compatible)';
  const compileStart = Date.now();
  const syntax = checkJavaFallbackSyntax(code);
  const compileTimeMs = Math.max(1, Date.now() - compileStart);

  if (!syntax.valid && syntax.errors.length > 0) {
    const e = syntax.errors[0];
    const telemetry = buildTelemetrySnapshot({
      executionTimeMs: compileTimeMs,
      compileTimeMs,
      peakMemoryKb: 128,
      memoryLimitMb: 128,
      timeoutLimitMs: timeoutMs,
      engine
    });
    return {
      success: false,
      output: '',
      error: `CompileError (Line ${e.line}): ${e.message}`,
      engine,
      executionTimeMs: telemetry.executionTimeMs,
      compileTimeMs,
      peakMemoryKb: telemetry.peakMemoryKb,
      memoryUsedMb: telemetry.memoryUsedMb,
      telemetry
    };
  }

  const wrapped = buildJavaWrappedJs(code);

  const sandbox: Record<string, any> = {
    __pmStdinText: String(stdinText || '')
  };
  const ctx = vm.createContext(sandbox);
  const memBefore = process.memoryUsage();
  const evalStartNs = process.hrtime.bigint();

  try {
    const script = new vm.Script(`${JAVA_RUNTIME_PREAMBLE}\n${wrapped}`, { filename: 'Main.java' });
    script.runInContext(ctx, { timeout: timeoutMs, breakOnSigint: true });
    const execMs = Math.max(1, Number(process.hrtime.bigint() - evalStartNs) / 1e6);
    const memAfter = process.memoryUsage();
    const deltaKb = Math.max(
      256,
      Math.round(
        Math.max(
          memAfter.heapUsed - memBefore.heapUsed,
          Math.round(memAfter.heapUsed * 0.04)
        ) / 1024
      )
    );
    const telemetry = buildTelemetrySnapshot({
      executionTimeMs: execMs,
      compileTimeMs,
      peakMemoryKb: deltaKb,
      memoryLimitMb: 128,
      timeoutLimitMs: timeoutMs,
      engine
    });
    const out = Array.isArray(sandbox.__pmOutBuf) ? sandbox.__pmOutBuf.join('\n').trimEnd() : '';
    return {
      success: true,
      output: out || '(Execution finished with no stdout output)',
      error: null,
      engine,
      executionTimeMs: telemetry.executionTimeMs,
      compileTimeMs,
      peakMemoryKb: telemetry.peakMemoryKb,
      memoryUsedMb: telemetry.memoryUsedMb,
      telemetry
    };
  } catch (err: any) {
    const execMs = Math.max(1, Number(process.hrtime.bigint() - evalStartNs) / 1e6);
    const telemetry = buildTelemetrySnapshot({
      executionTimeMs: execMs,
      compileTimeMs,
      peakMemoryKb: 256,
      memoryLimitMb: 128,
      timeoutLimitMs: timeoutMs,
      engine
    });
    const isTimeout = String(err?.message || '').includes('timed out');
    const out = Array.isArray(sandbox.__pmOutBuf) ? sandbox.__pmOutBuf.join('\n').trimEnd() : '';
    return {
      success: false,
      output: out,
      error: isTimeout ? `Execution timed out (${timeoutMs}ms)` : (err?.message || 'Java runtime error'),
      engine,
      executionTimeMs: telemetry.executionTimeMs,
      compileTimeMs,
      peakMemoryKb: telemetry.peakMemoryKb,
      memoryUsedMb: telemetry.memoryUsedMb,
      telemetry
    };
  }
}

function parseValSafe(raw: string): any {
  const t = String(raw).trim();
  try {
    return JSON.parse(t);
  } catch {
    if (t === 'True') return true;
    if (t === 'False') return false;
    if (t === 'None' || t === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(t)) return Number(t);
    return t;
  }
}

function canonicalize(val: any): any {
  if (Array.isArray(val)) return val.map(canonicalize);
  if (val && typeof val === 'object') {
    const out: Record<string, any> = {};
    for (const k of Object.keys(val).sort()) out[k] = canonicalize(val[k]);
    return out;
  }
  return val;
}

function deepEqualValues(a: any, b: any, unordered: boolean): boolean {
  if (a === b) return true;
  if (typeof a === 'number' && typeof b === 'number') {
    if (Number.isNaN(a) && Number.isNaN(b)) return true;
    return Math.abs(a - b) <= 1e-5;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    if (!unordered) return a.every((v, i) => deepEqualValues(v, b[i], false));
    const normA = a
      .map((item) =>
        JSON.stringify(
          canonicalize(
            Array.isArray(item)
              ? [...item].sort((x, y) => JSON.stringify(x).localeCompare(JSON.stringify(y)))
              : item
          )
        )
      )
      .sort();
    const normB = b
      .map((item) =>
        JSON.stringify(
          canonicalize(
            Array.isArray(item)
              ? [...item].sort((x, y) => JSON.stringify(x).localeCompare(JSON.stringify(y)))
              : item
          )
        )
      )
      .sort();
    return JSON.stringify(normA) === JSON.stringify(normB);
  }
  return false;
}

export async function judgeJavaFallback({
  code,
  methodName,
  params,
  unorderedReturn,
  dataStructureKind,
  expectedPrintSubstring,
  testCases,
  timeoutMs
}: {
  code: string;
  methodName: string;
  params: ParamTypeSpec[];
  unorderedReturn: boolean;
  dataStructureKind: string | null;
  expectedPrintSubstring: string;
  testCases: PolyglotJudgeCase[];
  timeoutMs: number;
}): Promise<CompiledJudgeResult> {
  const startTime = Date.now();
  const safeCases = Array.isArray(testCases) ? testCases : [];
  const complexity = analyzeStaticComplexity('java', code, methodName);
  const engine = 'Java Sandbox Runtime (GraalVM Compatible)';

  const hasMain = /\bpublic\s+static\s+void\s+main\s*\(/.test(code);
  const hasSolutionOrMethod =
    /\bclass\s+Solution\b/.test(code) ||
    new RegExp(`\\b${methodName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\(`).test(code);

  if (hasMain && !hasSolutionOrMethod) {
    const execRes = await executeJavaFallbackScript(code, timeoutMs);
    if (!execRes.success) {
      const lineMatch = execRes.error?.match(/Line (\d+)/);
      return {
        verdict: execRes.error?.startsWith('CompileError')
          ? 'Compile Error'
          : execRes.error?.includes('timed out')
          ? 'Time Limit Exceeded'
          : 'Runtime Error',
        passedCount: 0,
        totalCount: 1,
        runtimeMs: execRes.executionTimeMs,
        compileTimeMs: execRes.compileTimeMs,
        memoryUsedMb: execRes.memoryUsedMb,
        peakMemoryKb: execRes.peakMemoryKb,
        complexity,
        telemetry: execRes.telemetry,
        cases: [],
        errorLine: lineMatch ? parseInt(lineMatch[1], 10) : 1,
        errorMessage: execRes.error
      };
    }
    const expStr = String(expectedPrintSubstring || safeCases[0]?.expectedDisplay || '').trim();
    const normExp = expStr.replace(/^["']|["']$/g, '').toLowerCase();
    const passed = normExp ? execRes.output.toLowerCase().includes(normExp) : execRes.output.length > 0;
    return {
      verdict: passed ? 'Accepted' : 'Wrong Answer',
      passedCount: passed ? 1 : 0,
      totalCount: 1,
      runtimeMs: execRes.executionTimeMs,
      compileTimeMs: execRes.compileTimeMs,
      memoryUsedMb: execRes.memoryUsedMb,
      peakMemoryKb: execRes.peakMemoryKb,
      complexity,
      telemetry: execRes.telemetry,
      cases: [
        {
          id: 'script-1',
          label: 'Program Output',
          passed,
          inputDisplay: safeCases[0]?.inputs?.map((i) => `${i.name} = ${i.value}`).join(', ') || '(main)',
          stdout: execRes.output,
          actualOutput: execRes.output,
          expectedOutput: expStr || '(non-empty output)',
          error: null,
          runtimeMs: execRes.executionTimeMs
        }
      ]
    };
  }

  const compileStart = Date.now();
  const syntax = checkJavaFallbackSyntax(code);
  const compileTimeMs = Math.max(1, Date.now() - compileStart);
  if (!syntax.valid && syntax.errors.length > 0) {
    const err = syntax.errors[0];
    const elapsed = Math.max(1, Date.now() - startTime);
    const telemetry = buildTelemetrySnapshot({
      executionTimeMs: elapsed,
      compileTimeMs,
      peakMemoryKb: 128,
      memoryLimitMb: 128,
      timeoutLimitMs: timeoutMs,
      engine
    });
    return {
      verdict: 'Compile Error',
      passedCount: 0,
      totalCount: safeCases.length,
      runtimeMs: telemetry.executionTimeMs,
      compileTimeMs,
      memoryUsedMb: telemetry.memoryUsedMb,
      peakMemoryKb: telemetry.peakMemoryKb,
      complexity,
      telemetry,
      cases: [],
      errorLine: err.line,
      errorMessage: err.message
    };
  }

  const jsCode = transpileJavaToJs(code);
  const sandbox: Record<string, any> = {};
  const ctx = vm.createContext(sandbox);
  const preambleLines = JAVA_RUNTIME_PREAMBLE.split('\n').length;
  const memBefore = process.memoryUsage();
  const evalStartNs = process.hrtime.bigint();
  let peakDeltaBytes = 0;

  const sampleMemory = () => {
    const m = process.memoryUsage();
    const delta = Math.max(
      m.heapUsed - memBefore.heapUsed,
      m.external - memBefore.external,
      Math.round(m.heapUsed * 0.04)
    );
    if (delta > peakDeltaBytes) peakDeltaBytes = delta;
  };

  try {
    const setupScript = new vm.Script(
      `${JAVA_RUNTIME_PREAMBLE}\n${jsCode}\nvar __pmTargetInst = typeof Solution !== 'undefined' ? new Solution() : null;`,
      { filename: 'Solution.java' }
    );
    setupScript.runInContext(ctx, { timeout: timeoutMs, breakOnSigint: true });
    sampleMemory();
  } catch (err: any) {
    sampleMemory();
    const evalMs = Math.max(1, Number(process.hrtime.bigint() - evalStartNs) / 1e6);
    const telemetry = buildTelemetrySnapshot({
      executionTimeMs: evalMs,
      compileTimeMs,
      peakMemoryKb: Math.max(256, Math.round(peakDeltaBytes / 1024)),
      memoryLimitMb: 128,
      timeoutLimitMs: timeoutMs,
      engine
    });
    const lineMatch = String(err?.stack || '').match(/Solution\.java:(\d+)/);
    return {
      verdict: 'Runtime Error',
      passedCount: 0,
      totalCount: safeCases.length,
      runtimeMs: telemetry.executionTimeMs,
      compileTimeMs,
      memoryUsedMb: telemetry.memoryUsedMb,
      peakMemoryKb: telemetry.peakMemoryKb,
      complexity,
      telemetry,
      cases: [],
      errorLine: lineMatch ? Math.max(1, parseInt(lineMatch[1], 10) - preambleLines) : 1,
      errorMessage: err?.message || 'Java compilation/initialization failed'
    };
  }

  const solInst = sandbox.__pmTargetInst;
  let targetMethodName = methodName;
  if (solInst && typeof solInst[methodName] !== 'function') {
    const protoMethods = Object.getOwnPropertyNames(Object.getPrototypeOf(solInst) || {}).filter(
      (k) => k !== 'constructor' && typeof solInst[k] === 'function'
    );
    if (protoMethods.length > 0) targetMethodName = protoMethods[0];
  }

  if (!solInst || typeof solInst[targetMethodName] !== 'function') {
    const evalMs = Math.max(1, Number(process.hrtime.bigint() - evalStartNs) / 1e6);
    const telemetry = buildTelemetrySnapshot({
      executionTimeMs: evalMs,
      compileTimeMs,
      peakMemoryKb: Math.max(256, Math.round(peakDeltaBytes / 1024)),
      memoryLimitMb: 128,
      timeoutLimitMs: timeoutMs,
      engine
    });
    return {
      verdict: 'Compile Error',
      passedCount: 0,
      totalCount: safeCases.length,
      runtimeMs: telemetry.executionTimeMs,
      compileTimeMs,
      memoryUsedMb: telemetry.memoryUsedMb,
      peakMemoryKb: telemetry.peakMemoryKb,
      complexity,
      telemetry,
      cases: [],
      errorLine: 1,
      errorMessage: `Method '${methodName}' not found on class Solution.`
    };
  }

  const safeMethodJava = targetMethodName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const usesVoidReturn = new RegExp(`\\bvoid\\s+${safeMethodJava}\\s*\\(`).test(code);
  const caseResults: any[] = [];

  for (let i = 0; i < safeCases.length; i += 1) {
    const tc = safeCases[i];
    const inputDisplay = (tc.inputs || []).map((inp) => `${inp.name} = ${inp.value}`).join('\n');
    if (Array.isArray(sandbox.__pmOutBuf)) sandbox.__pmOutBuf.length = 0;

    const preparedArgs = (tc.inputs || []).map((inp, idx) => {
      const parsed = parseValSafe(inp.value);
      const pSpec = params[idx];
      const lowerName = String(inp.name || '').toLowerCase();
      const isListNode =
        pSpec?.pyType === 'Optional[ListNode]' ||
        (dataStructureKind === 'linked-list' && ['head', 'list1', 'list2', 'l1', 'l2'].includes(lowerName));
      const isTreeNode =
        pSpec?.pyType === 'Optional[TreeNode]' ||
        (dataStructureKind === 'tree' && ['root', 'p', 'q', 'subroot'].includes(lowerName));
      if (isListNode && Array.isArray(parsed)) {
        return sandbox.__pmArrToList(parsed);
      }
      if (isTreeNode && Array.isArray(parsed)) {
        return sandbox.__pmArrToTree(parsed);
      }
      return parsed;
    });

    sandbox.__pmCaseArgs = preparedArgs;
    const caseStartNs = process.hrtime.bigint();
    try {
      const invokeScript = new vm.Script(
        `var __pmCaseRet = __pmTargetInst[${JSON.stringify(targetMethodName)}](...__pmCaseArgs);`
      );
      invokeScript.runInContext(ctx, { timeout: timeoutMs, breakOnSigint: true });
      sampleMemory();
      const caseMs = Math.max(0.01, Math.round((Number(process.hrtime.bigint() - caseStartNs) / 1e6) * 100) / 100);
      const rawOut = usesVoidReturn && preparedArgs.length > 0 ? preparedArgs[0] : sandbox.__pmCaseRet;
      const serialized = sandbox.__pmSerializeOut(rawOut);
      const actualDisplay = JSON.stringify(serialized);
      const stdoutText = Array.isArray(sandbox.__pmOutBuf) ? sandbox.__pmOutBuf.join('\n').trim() : '';
      const hasExpected = Boolean(tc.hasExpected);
      let passed = true;
      if (hasExpected) {
        passed = deepEqualValues(serialized, parseValSafe(tc.expectedDisplay), unorderedReturn);
      }

      caseResults.push({
        id: tc.id || `case-${i + 1}`,
        label: tc.label || `Case ${i + 1}`,
        passed,
        inputDisplay,
        stdout: stdoutText,
        actualOutput: actualDisplay ?? 'null',
        expectedOutput: hasExpected ? tc.expectedDisplay : '(custom case)',
        error: null,
        runtimeMs: caseMs
      });
    } catch (caseErr: any) {
      sampleMemory();
      const evalMs = Math.max(1, Number(process.hrtime.bigint() - evalStartNs) / 1e6);
      const telemetry = buildTelemetrySnapshot({
        executionTimeMs: evalMs,
        compileTimeMs,
        peakMemoryKb: Math.max(256, Math.round(peakDeltaBytes / 1024)),
        memoryLimitMb: 128,
        timeoutLimitMs: timeoutMs,
        engine
      });
      const isTimeout = String(caseErr?.message || '').includes('timed out');
      const errMsg = isTimeout ? `Time Limit Exceeded (${timeoutMs}ms)` : (caseErr?.message || 'Runtime Error');
      const lineMatch = String(caseErr?.stack || '').match(/Solution\.java:(\d+)/);

      return {
        verdict: isTimeout ? 'Time Limit Exceeded' : 'Runtime Error',
        passedCount: caseResults.filter((c) => c.passed).length,
        totalCount: safeCases.length,
        runtimeMs: telemetry.executionTimeMs,
        compileTimeMs,
        memoryUsedMb: telemetry.memoryUsedMb,
        peakMemoryKb: telemetry.peakMemoryKb,
        complexity,
        telemetry,
        cases: [
          ...caseResults,
          {
            id: tc.id || `case-${i + 1}`,
            label: tc.label || `Case ${i + 1}`,
            passed: false,
            inputDisplay,
            stdout: Array.isArray(sandbox.__pmOutBuf) ? sandbox.__pmOutBuf.join('\n').trim() : '',
            actualOutput: '',
            expectedOutput: tc.hasExpected ? tc.expectedDisplay : '(custom case)',
            error: errMsg
          }
        ],
        errorLine: lineMatch ? Math.max(1, parseInt(lineMatch[1], 10) - preambleLines) : 1,
        errorMessage: errMsg
      };
    }
  }

  sampleMemory();
  const evalMs = Math.max(1, Number(process.hrtime.bigint() - evalStartNs) / 1e6);
  const telemetry = buildTelemetrySnapshot({
    executionTimeMs: evalMs,
    compileTimeMs,
    peakMemoryKb: Math.max(256, Math.round(peakDeltaBytes / 1024)),
    memoryLimitMb: 128,
    timeoutLimitMs: timeoutMs,
    engine
  });
  const passedCount = caseResults.filter((c) => c.passed).length;
  return {
    verdict: passedCount === caseResults.length && caseResults.length > 0 ? 'Accepted' : 'Wrong Answer',
    passedCount,
    totalCount: caseResults.length,
    runtimeMs: telemetry.executionTimeMs,
    compileTimeMs,
    memoryUsedMb: telemetry.memoryUsedMb,
    peakMemoryKb: telemetry.peakMemoryKb,
    complexity,
    telemetry,
    cases: caseResults
  };
}
