import { createRequire } from 'module';
import path from 'path';
import { fileURLToPath } from 'url';
import { buildTelemetrySnapshot } from './serverPolyglot.ts';

const runtimeFilename =
  typeof __filename === 'string'
    ? __filename
    : typeof import.meta !== 'undefined' && import.meta.url
    ? fileURLToPath(import.meta.url)
    : path.join(process.cwd(), 'serverPythonWasm.ts');

const localRequire =
  typeof require === 'function' ? require : createRequire(runtimeFilename);

let pyodidePromise: Promise<any> | null = null;
let pyQueue: Promise<void> = Promise.resolve();

async function getPyodide(): Promise<any> {
  if (!pyodidePromise) {
    pyodidePromise = (async () => {
      const pyodidePkg = localRequire('pyodide');
      const loadPyodide =
        pyodidePkg?.loadPyodide || pyodidePkg?.default?.loadPyodide;
      if (typeof loadPyodide !== 'function') {
        throw new Error('Failed to resolve loadPyodide from pyodide package.');
      }

      let indexURL: string;
      try {
        indexURL =
          path.dirname(localRequire.resolve('pyodide/package.json')) + path.sep;
      } catch {
        indexURL = path.join(process.cwd(), 'node_modules', 'pyodide') + path.sep;
      }

      return loadPyodide({ indexURL });
    })();
  }
  return pyodidePromise;
}

async function withPyodide<T>(fn: (py: any) => Promise<T>): Promise<T> {
  const prev = pyQueue;
  let release!: () => void;
  pyQueue = new Promise<void>((resolve) => {
    release = resolve;
  });
  await prev;
  try {
    const py = await getPyodide();
    return await fn(py);
  } finally {
    release();
  }
}

export async function checkPythonWasmSyntax(code: string): Promise<{
  valid: boolean;
  errors: Array<{ line: number; column: number; message: string; text?: string }>;
}> {
  try {
    return await withPyodide(async (py) => {
      py.globals.set('__pm_syn_code', code);
      const resultJson = await py.runPythonAsync(`
import ast, json
def __pm_check_syn(src):
    try:
        ast.parse(src)
        return json.dumps({'valid': True, 'errors': []})
    except SyntaxError as e:
        return json.dumps({
            'valid': False,
            'errors': [{
                'line': e.lineno or 1,
                'column': e.offset or 1,
                'message': f"SyntaxError: {e.msg}",
                'text': (e.text or '').strip()
            }]
        })
    except Exception as e:
        return json.dumps({'valid': False, 'errors': [{'line': 1, 'column': 1, 'message': str(e)}]})
__pm_check_syn(__pm_syn_code)
`);
      return JSON.parse(String(resultJson));
    });
  } catch {
    return { valid: true, errors: [] };
  }
}

export async function debugPythonWasm(
  code: string,
  stdinText: string,
  deadlineMs: number
): Promise<any> {
  const startTime = Date.now();
  const pyEngine = 'Python 3.13 WASM Isolated Trace (GraalPy Compatible)';
  try {
    const parsed = await withPyodide(async (py) => {
      py.globals.set(
        '__pm_dbg_payload',
        JSON.stringify({ code, stdin: stdinText, deadlineMs })
      );
      const resultJson = await py.runPythonAsync(`
import ast, io, json, sys, traceback, math, heapq, bisect, collections, time, tracemalloc
from collections import defaultdict, deque, Counter
from typing import List, Dict, Set, Tuple, Optional, Any, Callable

def __pm_run_debug(raw_payload):
    payload = json.loads(raw_payload)
    user_code = payload.get("code", "")
    stdin_str = payload.get("stdin", "")
    deadline_sec = max(0.5, float(payload.get("deadlineMs", 3000)) / 1000.0)

    class ListNode:
        def __init__(self, val=0, next=None):
            self.val = val
            self.next = next

    class TreeNode:
        def __init__(self, val=0, left=None, right=None):
            self.val = val
            self.left = left
            self.right = right

    def __array_to_list_node(arr):
        if not isinstance(arr, list) or len(arr) == 0:
            return None
        dummy = ListNode(0)
        curr = dummy
        for v in arr:
            curr.next = ListNode(v)
            curr = curr.next
        return dummy.next

    def __array_to_tree_node(arr):
        if not isinstance(arr, list) or len(arr) == 0 or arr[0] is None:
            return None
        root = TreeNode(arr[0])
        q = deque([root])
        idx = 1
        while q and idx < len(arr):
            node = q.popleft()
            if idx < len(arr) and arr[idx] is not None:
                node.left = TreeNode(arr[idx])
                q.append(node.left)
            idx += 1
            if idx < len(arr) and arr[idx] is not None:
                node.right = TreeNode(arr[idx])
                q.append(node.right)
            idx += 1
        return root

    try:
        ast.parse(user_code)
    except SyntaxError as e:
        line = e.lineno or 1
        col = e.offset or 1
        msg = f"SyntaxError: {e.msg}"
        return json.dumps({
            "success": False,
            "language": "python",
            "steps": [{
                "step": 1,
                "line": line,
                "event": "exception",
                "functionName": "<module>",
                "locals": {},
                "stack": [{"functionName": "<module>", "line": line, "locals": {}}],
                "stdout": "",
                "error": {"type": "SyntaxError", "message": msg, "line": line, "column": col},
                "caption": f"{msg} (line {line})"
            }],
            "syntaxError": {"line": line, "column": col, "message": msg},
            "runtimeError": None,
            "finalOutput": "",
            "execMs": 1,
            "peakMemoryKb": 128
        })

    MAX_STEPS = 350
    steps = []
    truncated = False
    timed_out = False
    stdout_buf = io.StringIO()
    old_stdout = sys.stdout
    old_stdin = sys.stdin
    sys.stdout = stdout_buf
    sys.stdin = io.StringIO(stdin_str)

    def safe_val(v, depth=0):
        if v is None or isinstance(v, (bool, int, float, str)):
            return v
        if depth >= 3:
            return repr(v)[:80]
        if isinstance(v, (list, tuple)):
            return [safe_val(x, depth + 1) for x in list(v)[:60]]
        if isinstance(v, set):
            return [safe_val(x, depth + 1) for x in list(v)[:60]]
        if isinstance(v, dict):
            out = {}
            for idx, (k, val) in enumerate(v.items()):
                if idx >= 40:
                    break
                out[str(k)] = safe_val(val, depth + 1)
            return out
        if hasattr(v, "__dict__"):
            out = {"__type__": type(v).__name__}
            for idx, (k, val) in enumerate(vars(v).items()):
                if idx >= 20 or str(k).startswith("_"):
                    continue
                out[str(k)] = safe_val(val, depth + 1)
            return out
        return repr(v)[:100]

    def extract_locals(frame):
        out = {}
        for k, v in frame.f_locals.items():
            if k.startswith("__") or callable(v) or isinstance(v, type):
                continue
            if isinstance(v, type(sys)):
                continue
            out[k] = safe_val(v)
        return out

    def extract_stack(frame):
        chain = []
        curr = frame
        while curr is not None:
            if curr.f_code.co_filename == "<user_code>":
                chain.append({
                    "functionName": curr.f_code.co_name,
                    "line": curr.f_lineno,
                    "locals": extract_locals(curr)
                })
            curr = curr.f_back
        chain.reverse()
        return chain

    class TraceLimitReached(Exception):
        pass

    class TraceTimeout(Exception):
        pass

    last_line = 1
    __t0 = time.perf_counter()

    def tracer(frame, event, arg):
        nonlocal truncated, timed_out, last_line
        if frame.f_code.co_filename != "<user_code>":
            return tracer
        if (time.perf_counter() - __t0) > deadline_sec:
            timed_out = True
            raise TraceTimeout()
        if len(steps) >= MAX_STEPS:
            truncated = True
            raise TraceLimitReached()

        fn_name = frame.f_code.co_name
        line = frame.f_lineno
        last_line = line
        locs = extract_locals(frame)
        stack = extract_stack(frame)
        out_text = stdout_buf.getvalue()

        if event == "call":
            if fn_name != "<module>":
                steps.append({
                    "step": len(steps) + 1,
                    "line": line,
                    "event": "call",
                    "functionName": fn_name,
                    "locals": locs,
                    "stack": stack,
                    "stdout": out_text,
                    "error": None,
                    "caption": f"Enter {fn_name}()"
                })
        elif event == "line":
            steps.append({
                "step": len(steps) + 1,
                "line": line,
                "event": "line",
                "functionName": fn_name,
                "locals": locs,
                "stack": stack,
                "stdout": out_text,
                "error": None,
                "caption": f"Line {line} in {fn_name}"
            })
        elif event == "return":
            if fn_name != "<module>":
                ret_val = safe_val(arg)
                steps.append({
                    "step": len(steps) + 1,
                    "line": line,
                    "event": "return",
                    "functionName": fn_name,
                    "locals": locs,
                    "stack": stack,
                    "returnValue": ret_val,
                    "stdout": out_text,
                    "error": None,
                    "caption": f"Return {json.dumps(ret_val)} from {fn_name}"
                })
        return tracer

    runtime_err = None
    if tracemalloc.is_tracing():
        tracemalloc.stop()
    tracemalloc.start()
    __pm_t0_ns = time.perf_counter_ns()
    try:
        compiled = compile(user_code, "<user_code>", "exec")
        ns = {
            "__name__": "__main__",
            "List": List, "Dict": Dict, "Set": Set, "Tuple": Tuple,
            "Optional": Optional, "Any": Any, "Callable": Callable,
            "defaultdict": defaultdict, "deque": deque, "Counter": Counter,
            "math": math, "heapq": heapq, "bisect": bisect, "collections": collections,
            "ListNode": ListNode, "TreeNode": TreeNode,
            "__array_to_list_node": __array_to_list_node,
            "__array_to_tree_node": __array_to_tree_node,
        }
        sys.settrace(tracer)
        exec(compiled, ns, ns)
    except TraceLimitReached:
        pass
    except TraceTimeout:
        runtime_err = {
            "type": "TimeoutError",
            "message": f"Debug trace exceeded deadline of {int(deadline_sec * 1000)}ms",
            "line": last_line
        }
    except Exception as e:
        sys.settrace(None)
        tb = traceback.extract_tb(e.__traceback__)
        err_line = last_line
        for entry in reversed(tb):
            if entry.filename == "<user_code>":
                err_line = entry.lineno
                break
        runtime_err = {
            "type": type(e).__name__,
            "message": str(e),
            "line": err_line
        }
        prev_stack = steps[-1]["stack"] if steps else [{"functionName": "<module>", "line": err_line, "locals": {}}]
        prev_locs = steps[-1]["locals"] if steps else {}
        prev_fn = steps[-1]["functionName"] if steps else "<module>"
        steps.append({
            "step": len(steps) + 1,
            "line": err_line,
            "event": "exception",
            "functionName": prev_fn,
            "locals": prev_locs,
            "stack": prev_stack,
            "stdout": stdout_buf.getvalue(),
            "error": runtime_err,
            "caption": f"{type(e).__name__} at line {err_line}: {e}"
        })
    finally:
        sys.settrace(None)
        sys.stdout = old_stdout
        sys.stdin = old_stdin

    exec_ms = max(1, round((time.perf_counter_ns() - __pm_t0_ns) / 1_000_000, 2))
    _, peak_b = tracemalloc.get_traced_memory()
    tracemalloc.stop()
    peak_kb = max(128, round(peak_b / 1024))

    return json.dumps({
        "success": runtime_err is None,
        "language": "python",
        "steps": steps,
        "syntaxError": None,
        "runtimeError": runtime_err,
        "finalOutput": stdout_buf.getvalue(),
        "truncated": truncated,
        "execMs": exec_ms,
        "peakMemoryKb": peak_kb
    })

__pm_run_debug(__pm_dbg_payload)
`);
      return JSON.parse(String(resultJson));
    });

    const elapsed = Math.max(1, Date.now() - startTime);
    const telemetry = buildTelemetrySnapshot({
      executionTimeMs: Number(parsed.execMs) || elapsed,
      peakMemoryKb: Number(parsed.peakMemoryKb) || 512,
      timeoutLimitMs: deadlineMs,
      engine: pyEngine
    });

    return {
      ...parsed,
      executionTimeMs: telemetry.executionTimeMs,
      memoryUsedMb: telemetry.memoryUsedMb,
      peakMemoryKb: telemetry.peakMemoryKb,
      engine: pyEngine,
      telemetry
    };
  } catch (err: any) {
    return {
      success: false,
      language: 'python',
      steps: [],
      runtimeError: {
        type: 'DebuggerError',
        message: err?.message || 'Python WASM debugger failed',
        line: 1
      },
      finalOutput: '',
      executionTimeMs: Math.max(1, Date.now() - startTime),
      engine: pyEngine
    };
  }
}

export async function executePythonWasm(
  code: string,
  stdinText: string,
  deadlineMs: number
): Promise<{
  success: boolean;
  output: string;
  error: string | null;
  executionTimeMs: number;
  peakMemoryKb: number;
  memoryUsedMb: number;
  engine: string;
  telemetry: ReturnType<typeof buildTelemetrySnapshot>;
}> {
  const startTime = Date.now();
  const pyEngine = 'Python 3.13 WASM Isolated Runtime (GraalPy Compatible)';
  try {
    const parsed = await withPyodide(async (py) => {
      py.globals.set(
        '__pm_exec_payload',
        JSON.stringify({ code, stdin: stdinText, deadlineMs })
      );
      const resultJson = await py.runPythonAsync(`
import io, json, sys, time, traceback, tracemalloc

def __pm_run_exec(raw_payload):
    payload = json.loads(raw_payload)
    user_src = payload.get("code", "")
    stdin_str = payload.get("stdin", "")
    deadline_sec = max(0.5, float(payload.get("deadlineMs", 3000)) / 1000.0)

    out_buf = io.StringIO()
    old_stdout = sys.stdout
    old_stdin = sys.stdin
    sys.stdout = out_buf
    sys.stdin = io.StringIO(stdin_str)

    if tracemalloc.is_tracing():
        tracemalloc.stop()
    tracemalloc.start()
    t0 = time.perf_counter()
    t0_ns = time.perf_counter_ns()
    err_msg = None
    tick = 0

    class __ExecTimeout(BaseException):
        pass

    def __deadline_tracer(frame, event, arg):
        nonlocal tick
        if frame.f_code.co_filename == "<script>":
            tick += 1
            if tick % 200 == 0 and (time.perf_counter() - t0) > deadline_sec:
                raise __ExecTimeout(f"Execution timed out: Exceeded deadline of {int(deadline_sec * 1000)}ms.")
        return __deadline_tracer

    try:
        compiled = compile(user_src, "<script>", "exec")
        sys.settrace(__deadline_tracer)
        exec(compiled, {"__name__": "__main__"})
    except __ExecTimeout as te:
        err_msg = str(te)
    except BaseException:
        sys.settrace(None)
        err_msg = traceback.format_exc().strip()
    finally:
        sys.settrace(None)
        sys.stdout = old_stdout
        sys.stdin = old_stdin

    exec_ms = max(1, round((time.perf_counter_ns() - t0_ns) / 1_000_000, 2))
    _, peak_b = tracemalloc.get_traced_memory()
    tracemalloc.stop()
    peak_kb = max(128, round(peak_b / 1024))
    return json.dumps({
        "success": err_msg is None,
        "output": out_buf.getvalue().rstrip("\\n"),
        "error": err_msg,
        "execMs": exec_ms,
        "peakMemoryKb": peak_kb
    })

__pm_run_exec(__pm_exec_payload)
`);
      return JSON.parse(String(resultJson));
    });

    const elapsed = Math.max(1, Date.now() - startTime);
    const telemetry = buildTelemetrySnapshot({
      executionTimeMs: Number(parsed.execMs) || elapsed,
      peakMemoryKb: Number(parsed.peakMemoryKb) || 256,
      timeoutLimitMs: deadlineMs,
      engine: pyEngine
    });

    const finalOutput = parsed.success
      ? parsed.output || '(Script executed successfully with no stdout)'
      : parsed.output || '';

    return {
      success: Boolean(parsed.success),
      output: finalOutput,
      error: parsed.error || null,
      executionTimeMs: telemetry.executionTimeMs,
      peakMemoryKb: telemetry.peakMemoryKb,
      memoryUsedMb: telemetry.memoryUsedMb,
      engine: pyEngine,
      telemetry
    };
  } catch (err: any) {
    const elapsed = Math.max(1, Date.now() - startTime);
    const telemetry = buildTelemetrySnapshot({
      executionTimeMs: elapsed,
      peakMemoryKb: 256,
      timeoutLimitMs: deadlineMs,
      engine: pyEngine
    });
    return {
      success: false,
      output: '',
      error: err?.message || 'Python WASM execution failed',
      executionTimeMs: telemetry.executionTimeMs,
      peakMemoryKb: telemetry.peakMemoryKb,
      memoryUsedMb: telemetry.memoryUsedMb,
      engine: pyEngine,
      telemetry
    };
  }
}

export async function judgePythonWasm(
  payload: {
    code: string;
    methodName: string;
    unorderedReturn: boolean;
    dataStructureKind: string | null;
    testCases: any[];
    expectedPrintSubstring: string;
  },
  deadlineMs: number
): Promise<any> {
  const startTime = Date.now();
  const pyJudgeEngine = 'Python 3.13 WASM Isolated Judge';
  try {
    const parsed = await withPyodide(async (py) => {
      py.globals.set(
        '__pm_judge_payload',
        JSON.stringify({ ...payload, deadlineMs })
      );
      const resultJson = await py.runPythonAsync(`
import sys, json, io, ast, copy, math, collections, heapq, bisect, itertools, functools, re, types, traceback, time, tracemalloc
from typing import List, Dict, Set, Tuple, Optional, Any, Callable
from collections import defaultdict, deque, Counter
from contextlib import redirect_stdout

def __pm_run_judge(raw_payload):
    payload = json.loads(raw_payload)
    user_code = payload["code"]
    method_name = payload.get("methodName", "solve")
    unordered = bool(payload.get("unorderedReturn", False))
    ds_kind = payload.get("dataStructureKind")
    test_cases = payload.get("testCases", [])
    expected_sub = payload.get("expectedPrintSubstring", "")
    deadline_sec = max(0.5, float(payload.get("deadlineMs", 3000)) / 1000.0)

    class ListNode:
        def __init__(self, val=0, next=None):
            self.val = val
            self.next = next

    class TreeNode:
        def __init__(self, val=0, left=None, right=None):
            self.val = val
            self.left = left
            self.right = right

    def array_to_list(arr):
        if not isinstance(arr, list) or len(arr) == 0:
            return None
        dummy = ListNode(0)
        curr = dummy
        for v in arr:
            curr.next = ListNode(v)
            curr = curr.next
        return dummy.next

    def list_to_array(head):
        out = []
        seen = set()
        curr = head
        while curr is not None and id(curr) not in seen and len(out) < 5000:
            seen.add(id(curr))
            out.append(curr.val)
            curr = curr.next
        return out

    def array_to_tree(arr):
        if not isinstance(arr, list) or len(arr) == 0 or arr[0] is None:
            return None
        root = TreeNode(arr[0])
        q = deque([root])
        idx = 1
        while q and idx < len(arr):
            node = q.popleft()
            if idx < len(arr) and arr[idx] is not None:
                node.left = TreeNode(arr[idx])
                q.append(node.left)
            idx += 1
            if idx < len(arr) and arr[idx] is not None:
                node.right = TreeNode(arr[idx])
                q.append(node.right)
            idx += 1
        return root

    def tree_to_array(root):
        if root is None:
            return []
        out = []
        q = deque([root])
        while q and len(out) < 5000:
            node = q.popleft()
            if node is not None:
                out.append(node.val)
                q.append(node.left)
                q.append(node.right)
            else:
                out.append(None)
        while out and out[-1] is None:
            out.pop()
        return out

    def analyze_py_complexity(tree, src):
        max_depth = 0
        has_sort = ".sort(" in src or "sorted(" in src
        has_recursion = False
        has_aux = any(tok in src for tok in ["{}", "set(", "dict(", "defaultdict(", "Counter(", "deque("])

        def visit(node, depth, fn_names):
            nonlocal max_depth, has_recursion
            is_loop = isinstance(node, (ast.For, ast.AsyncFor, ast.While))
            next_depth = depth + 1 if is_loop else depth
            if next_depth > max_depth:
                max_depth = next_depth
            next_fns = fn_names
            if isinstance(node, ast.FunctionDef):
                next_fns = fn_names + [node.name]
            if isinstance(node, ast.Call):
                if isinstance(node.func, ast.Name) and node.func.id in next_fns:
                    has_recursion = True
                elif isinstance(node.func, ast.Attribute) and node.func.attr in next_fns:
                    has_recursion = True
            for child in ast.iter_child_nodes(node):
                visit(child, next_depth, next_fns)

        visit(tree, 0, [])
        if max_depth >= 3:
            t = "O(n^3)"
        elif max_depth == 2:
            t = "O(n^2)"
        elif has_sort and max_depth <= 1:
            t = "O(n log n)"
        elif max_depth == 1 and ("// 2" in src or ">> 1" in src):
            t = "O(log n)"
        elif max_depth == 1:
            t = "O(n)"
        elif has_recursion:
            t = "O(n) / recursive"
        else:
            t = "O(1)"

        s = "O(n)" if has_aux else ("O(h) stack" if has_recursion else "O(1)")
        notes = []
        if max_depth > 0:
            notes.append(f"Loop depth: {max_depth}")
        if has_sort:
            notes.append("Sorting detected")
        if has_recursion:
            notes.append("Recursion detected")
        if has_aux:
            notes.append("Auxiliary structure allocated")
        if not notes:
            notes.append("Constant-time direct evaluation")
        return {"time": t, "space": s, "notes": notes}

    def parse_literal(raw):
        text = str(raw).strip()
        try:
            return json.loads(text)
        except Exception:
            try:
                return ast.literal_eval(text)
            except Exception:
                return text

    def canonical_sort(val):
        if isinstance(val, list):
            items = [canonical_sort(x) for x in val]
            return sorted(items, key=lambda x: json.dumps(x, sort_keys=True))
        if isinstance(val, tuple):
            return canonical_sort(list(val))
        if isinstance(val, dict):
            return {str(k): canonical_sort(v) for k, v in sorted(val.items())}
        return val

    def deep_equal(a, b, is_unordered):
        if isinstance(a, tuple):
            a = list(a)
        if isinstance(b, tuple):
            b = list(b)
        if isinstance(a, bool) or isinstance(b, bool):
            return type(a) is type(b) and a == b
        if isinstance(a, (int, float)) and isinstance(b, (int, float)):
            return abs(a - b) <= 1e-5
        if isinstance(a, list) and isinstance(b, list):
            if len(a) != len(b):
                return False
            if not is_unordered:
                return all(deep_equal(x, y, False) for x, y in zip(a, b))
            return canonical_sort(a) == canonical_sort(b)
        if isinstance(a, dict) and isinstance(b, dict):
            if set(a.keys()) != set(b.keys()):
                return False
            return all(deep_equal(a[k], b[k], False) for k in a)
        return a == b

    def to_json_safe(val):
        if isinstance(val, ListNode):
            return list_to_array(val)
        if isinstance(val, TreeNode):
            return tree_to_array(val)
        if isinstance(val, tuple):
            return [to_json_safe(x) for x in val]
        if isinstance(val, set):
            return [to_json_safe(x) for x in sorted(val, key=lambda x: str(x))]
        if isinstance(val, list):
            return [to_json_safe(x) for x in val]
        if isinstance(val, dict):
            return {str(k): to_json_safe(v) for k, v in val.items()}
        return val

    def extract_solution_line(exc):
        tb = traceback.extract_tb(exc.__traceback__)
        for frame in reversed(tb):
            if frame.filename == "<solution>":
                return frame.lineno
        return 1

    ns = {
        "List": List, "Dict": Dict, "Set": Set, "Tuple": Tuple,
        "Optional": Optional, "Any": Any, "Callable": Callable,
        "ListNode": ListNode, "TreeNode": TreeNode,
        "math": math, "collections": collections, "heapq": heapq,
        "bisect": bisect, "itertools": itertools, "functools": functools,
        "re": re, "defaultdict": defaultdict, "deque": deque, "Counter": Counter
    }

    if tracemalloc.is_tracing():
        tracemalloc.stop()
    tracemalloc.start()
    __pm_t0_ns = time.perf_counter_ns()
    __pm_t0 = time.perf_counter()

    def finish_metrics():
        exec_ms = max(1, round((time.perf_counter_ns() - __pm_t0_ns) / 1_000_000, 2))
        _, peak_b = tracemalloc.get_traced_memory()
        if tracemalloc.is_tracing():
            tracemalloc.stop()
        return exec_ms, max(128, round(peak_b / 1024))

    class __JudgeTimeout(Exception):
        pass

    __tick = 0
    def __judge_tracer(frame, event, arg):
        nonlocal __tick
        if frame.f_code.co_filename == "<solution>":
            __tick += 1
            if __tick % 200 == 0 and (time.perf_counter() - __pm_t0) > deadline_sec:
                raise __JudgeTimeout(f"Time Limit Exceeded ({int(deadline_sec * 1000)}ms)")
        return __judge_tracer

    try:
        ast_tree = ast.parse(user_code, filename="<solution>")
        py_complexity = analyze_py_complexity(ast_tree, user_code)
        compiled = compile(ast_tree, "<solution>", "exec")
    except SyntaxError as syn:
        exec_ms, peak_kb = finish_metrics()
        return json.dumps({
            "verdict": "Compile Error",
            "passedCount": 0,
            "totalCount": len(test_cases),
            "execMs": exec_ms,
            "peakMemoryKb": peak_kb,
            "cases": [],
            "errorLine": syn.lineno or 1,
            "errorMessage": f"{syn.msg} (col {syn.offset or 1})"
        })

    top_buf = io.StringIO()
    try:
        with redirect_stdout(top_buf):
            sys.settrace(__judge_tracer)
            exec(compiled, ns)
        sys.settrace(None)
    except __JudgeTimeout as te:
        sys.settrace(None)
        exec_ms, peak_kb = finish_metrics()
        return json.dumps({
            "verdict": "Time Limit Exceeded",
            "passedCount": 0,
            "totalCount": len(test_cases),
            "execMs": exec_ms,
            "peakMemoryKb": peak_kb,
            "complexity": py_complexity,
            "cases": [],
            "errorLine": 1,
            "errorMessage": str(te)
        })
    except Exception as exc:
        sys.settrace(None)
        exec_ms, peak_kb = finish_metrics()
        return json.dumps({
            "verdict": "Runtime Error",
            "passedCount": 0,
            "totalCount": len(test_cases),
            "execMs": exec_ms,
            "peakMemoryKb": peak_kb,
            "complexity": py_complexity,
            "cases": [],
            "errorLine": extract_solution_line(exc),
            "errorMessage": f"{type(exc).__name__}: {exc}"
        })

    target_fn = None
    if "Solution" in ns and isinstance(ns["Solution"], type):
        try:
            inst = ns["Solution"]()
            if hasattr(inst, method_name) and callable(getattr(inst, method_name)):
                target_fn = getattr(inst, method_name)
            else:
                for attr in dir(inst):
                    if not attr.startswith("_") and callable(getattr(inst, attr)):
                        target_fn = getattr(inst, attr)
                        break
        except Exception:
            pass

    if target_fn is None and method_name in ns and callable(ns[method_name]):
        target_fn = ns[method_name]

    if target_fn is None:
        user_fns = [
            v for k, v in ns.items()
            if isinstance(v, types.FunctionType) and getattr(v, "__code__", None) and v.__code__.co_filename == "<solution>"
        ]
        if user_fns:
            target_fn = user_fns[-1]

    if target_fn is None:
        exec_ms, peak_kb = finish_metrics()
        global_out = top_buf.getvalue().strip()
        expected_str = str(expected_sub or (test_cases[0].get("expectedDisplay", "") if test_cases else "")).strip()
        norm_exp = expected_str.strip("\\"'").lower()
        passed = (norm_exp in global_out.lower()) if norm_exp else len(global_out) > 0
        inp_disp = ", ".join(f'{i["name"]} = {i["value"]}' for i in test_cases[0].get("inputs", [])) if test_cases else "(script)"
        return json.dumps({
            "verdict": "Accepted" if passed else "Wrong Answer",
            "passedCount": 1 if passed else 0,
            "totalCount": 1,
            "execMs": exec_ms,
            "peakMemoryKb": peak_kb,
            "complexity": py_complexity,
            "cases": [{
                "id": "script-1",
                "label": "Script Output",
                "passed": passed,
                "inputDisplay": inp_disp,
                "stdout": global_out,
                "actualOutput": global_out or "(no output)",
                "expectedOutput": expected_str or "(non-empty output)",
                "error": None,
                "runtimeMs": exec_ms
            }]
        })

    results = []
    for idx, tc in enumerate(test_cases):
        inputs = tc.get("inputs", [])
        raw_args = []
        for item in inputs:
            val = parse_literal(item["value"])
            pname = str(item.get("name", "")).lower()
            if ds_kind == "linked-list" and isinstance(val, list) and pname in ("head", "list1", "list2", "l1", "l2"):
                raw_args.append(array_to_list(val))
            elif ds_kind == "tree" and isinstance(val, list) and pname in ("root", "p", "q", "subroot"):
                raw_args.append(array_to_tree(val))
            else:
                raw_args.append(val)
        input_disp = "\\n".join(f'{item["name"]} = {item["value"]}' for item in inputs)
        case_buf = io.StringIO()
        case_t0 = time.perf_counter_ns()
        try:
            call_args = copy.deepcopy(raw_args)
            with redirect_stdout(case_buf):
                sys.settrace(__judge_tracer)
                actual = target_fn(*call_args)
            sys.settrace(None)
            case_ms = max(0.01, round((time.perf_counter_ns() - case_t0) / 1_000_000, 2))
            has_exp = bool(tc.get("hasExpected", False))
            exp_disp = tc.get("expectedDisplay", "")
            exp_val = parse_literal(exp_disp) if has_exp else None
            if actual is None and len(call_args) > 0 and isinstance(exp_val, list):
                actual = call_args[0]
            actual_safe = to_json_safe(actual)
            actual_str = json.dumps(actual_safe)
            passed = True
            if has_exp:
                passed = deep_equal(actual_safe, exp_val, unordered)
            results.append({
                "id": tc.get("id", f"case-{idx+1}"),
                "label": tc.get("label", f"Case {idx+1}"),
                "passed": passed,
                "inputDisplay": input_disp,
                "stdout": case_buf.getvalue().rstrip("\\n"),
                "actualOutput": actual_str,
                "expectedOutput": exp_disp if has_exp else "(custom case)",
                "error": None,
                "runtimeMs": case_ms
            })
        except __JudgeTimeout as te:
            sys.settrace(None)
            exec_ms, peak_kb = finish_metrics()
            results.append({
                "id": tc.get("id", f"case-{idx+1}"),
                "label": tc.get("label", f"Case {idx+1}"),
                "passed": False,
                "inputDisplay": input_disp,
                "stdout": case_buf.getvalue().rstrip("\\n"),
                "actualOutput": "",
                "expectedOutput": tc.get("expectedDisplay", ""),
                "error": str(te),
                "runtimeMs": max(0.01, round((time.perf_counter_ns() - case_t0) / 1_000_000, 2))
            })
            return json.dumps({
                "verdict": "Time Limit Exceeded",
                "passedCount": sum(1 for r in results if r["passed"]),
                "totalCount": len(test_cases),
                "execMs": exec_ms,
                "peakMemoryKb": peak_kb,
                "complexity": py_complexity,
                "cases": results,
                "errorLine": 1,
                "errorMessage": str(te)
            })
        except Exception as exc:
            sys.settrace(None)
            case_ms = max(0.01, round((time.perf_counter_ns() - case_t0) / 1_000_000, 2))
            exec_ms, peak_kb = finish_metrics()
            err_msg = f"{type(exc).__name__}: {exc}"
            results.append({
                "id": tc.get("id", f"case-{idx+1}"),
                "label": tc.get("label", f"Case {idx+1}"),
                "passed": False,
                "inputDisplay": input_disp,
                "stdout": case_buf.getvalue().rstrip("\\n"),
                "actualOutput": "",
                "expectedOutput": tc.get("expectedDisplay", ""),
                "error": err_msg,
                "runtimeMs": case_ms
            })
            return json.dumps({
                "verdict": "Runtime Error",
                "passedCount": sum(1 for r in results if r["passed"]),
                "totalCount": len(test_cases),
                "execMs": exec_ms,
                "peakMemoryKb": peak_kb,
                "complexity": py_complexity,
                "cases": results,
                "errorLine": extract_solution_line(exc),
                "errorMessage": err_msg
            })

    exec_ms, peak_kb = finish_metrics()
    passed_count = sum(1 for r in results if r["passed"])
    return json.dumps({
        "verdict": "Accepted" if (passed_count == len(results) and len(results) > 0) else "Wrong Answer",
        "passedCount": passed_count,
        "totalCount": len(results),
        "execMs": exec_ms,
        "peakMemoryKb": peak_kb,
        "complexity": py_complexity,
        "cases": results
    })

__pm_run_judge(__pm_judge_payload)
`);
      return JSON.parse(String(resultJson));
    });

    const wallElapsed = Math.max(1, Date.now() - startTime);
    const telemetry = buildTelemetrySnapshot({
      executionTimeMs: Number(parsed.execMs) || wallElapsed,
      peakMemoryKb: Number(parsed.peakMemoryKb) || 512,
      timeoutLimitMs: deadlineMs,
      engine: pyJudgeEngine
    });

    return {
      ...parsed,
      runtimeMs: telemetry.executionTimeMs,
      memoryUsedMb: telemetry.memoryUsedMb,
      peakMemoryKb: telemetry.peakMemoryKb,
      telemetry
    };
  } catch (err: any) {
    const wallElapsed = Math.max(1, Date.now() - startTime);
    const telemetry = buildTelemetrySnapshot({
      executionTimeMs: wallElapsed,
      peakMemoryKb: 256,
      timeoutLimitMs: deadlineMs,
      engine: pyJudgeEngine
    });
    return {
      verdict: 'Runtime Error',
      passedCount: 0,
      totalCount: payload.testCases.length,
      runtimeMs: telemetry.executionTimeMs,
      memoryUsedMb: telemetry.memoryUsedMb,
      peakMemoryKb: telemetry.peakMemoryKb,
      telemetry,
      cases: [],
      errorLine: 1,
      errorMessage: err?.message || 'Python WASM judge failed'
    };
  }
}

export async function interopPythonWasm(
  inputPricingMap: Record<string, any>,
  userLogic: string
): Promise<{ success: boolean; transformedResult: any; error: string | null }> {
  try {
    return await withPyodide(async (py) => {
      py.globals.set(
        '__pm_interop_payload',
        JSON.stringify({ pricingData: inputPricingMap, userLogic })
      );
      const resultJson = await py.runPythonAsync(`
import json
def __pm_run_interop(raw_payload):
    p = json.loads(raw_payload)
    pricingData = p["pricingData"]
    ns = {"pricingData": pricingData, "result": None}
    try:
        exec(p["userLogic"], ns)
        res = ns.get("result")
        if res is None:
            return json.dumps({"success": False, "transformedResult": None, "error": "Guest Python interop script must assign a dictionary to 'result'"})
        return json.dumps({"success": True, "transformedResult": res, "error": None})
    except Exception as e:
        return json.dumps({"success": False, "transformedResult": None, "error": str(e)})
__pm_run_interop(__pm_interop_payload)
`);
      return JSON.parse(String(resultJson));
    });
  } catch (err: any) {
    return {
      success: false,
      transformedResult: null,
      error: err?.message || 'Python WASM interop failed'
    };
  }
}
