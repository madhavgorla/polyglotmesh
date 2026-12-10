import { LeetCodeParamSpec, LeetCodeTestCase } from '../data/leetcodeSpecs';
import { SolverLanguage } from '../types';

export type RandomDifficultyFilter = 'all' | 'easy' | 'medium' | 'hard';

export const RANDOM_TOPICS = [
  'All',
  'Arrays & Hashing',
  'Two Pointers',
  'Sliding Window',
  'Stack',
  'Binary Search',
  'Dynamic Programming',
  'Math & Bitwise',
  'Strings',
] as const;

export type RandomTopicFilter = (typeof RANDOM_TOPICS)[number];

export interface GeneratedRandomProblem {
  id: string;
  archetypeId: string;
  seed: number;
  title: string;
  topic: Exclude<RandomTopicFilter, 'All'>;
  difficulty: 'easy' | 'medium' | 'hard';
  isCustom?: boolean;
  description: string;
  constraints: string[];
  hints: string[];
  methodName: string;
  params: LeetCodeParamSpec[];
  returnType: {
    py: string;
    js: string;
    ts: string;
    java: string;
    c: string;
    cpp: string;
  };
  unorderedReturn?: boolean;
  testCases: LeetCodeTestCase[];
  hiddenTestCases: LeetCodeTestCase[];
  starterCode: Record<SolverLanguage, string>;
  consoleStarterCode: Record<SolverLanguage, string>;
  defaultStdin: string;
  visualFocusHint: string;
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function makeCase(
  id: string,
  label: string,
  inputs: Array<{ name: string; value: string }>,
  expectedDisplay: string
): LeetCodeTestCase {
  return {
    id,
    label,
    inputs,
    expectedDisplay,
    hasExpected: true,
  };
}

function buildPairSum(): GeneratedRandomProblem {
  const makeSample = (n: number) => {
    const nums = Array.from({ length: n }, () => randInt(1, 24));
    const i = randInt(0, n - 2);
    const j = randInt(i + 1, n - 1);
    const target = nums[i] + nums[j];
    // Compute first matching pair deterministically
    const seen = new Map<number, number>();
    let ans: [number, number] = [i, j];
    for (let k = 0; k < nums.length; k++) {
      const comp = target - nums[k];
      if (seen.has(comp)) {
        ans = [seen.get(comp)!, k];
        break;
      }
      if (!seen.has(nums[k])) seen.set(nums[k], k);
    }
    return { nums, target, ans };
  };

  const c1 = makeSample(5);
  const c2 = makeSample(6);
  const c3 = makeSample(4);
  const h1 = makeSample(7);
  const h2 = makeSample(8);

  return {
    id: `rand-pair-sum-${Date.now().toString(36)}`,
    archetypeId: 'pair-sum',
    seed: randInt(1000, 9999),
    title: 'Random Pair Target Indices',
    topic: 'Arrays & Hashing',
    difficulty: 'easy',
    description:
      'Given an integer array `nums` and an integer `target`, return the two distinct indices `[i, j]` such that `nums[i] + nums[j] == target`. You may assume a valid pair exists.',
    constraints: [
      '2 <= nums.length <= 10^4',
      '-10^6 <= nums[i], target <= 10^6',
      'Aim for O(n) time using a hash map',
    ],
    hints: [
      'Store each visited value and its index inside a dictionary/hash map.',
      'For element x, check whether (target - x) has already been seen.',
    ],
    methodName: 'findPair',
    params: [
      { name: 'nums', pyType: 'List[int]', jsType: 'number[]' },
      { name: 'target', pyType: 'int', jsType: 'number' },
    ],
    returnType: {
      py: 'List[int]',
      js: 'number[]',
      ts: 'number[]',
      java: 'int[]',
      c: 'int*',
      cpp: 'vector<int>',
    },
    unorderedReturn: true,
    testCases: [
      makeCase('c1', 'Case 1', [{ name: 'nums', value: JSON.stringify(c1.nums) }, { name: 'target', value: String(c1.target) }], JSON.stringify(c1.ans)),
      makeCase('c2', 'Case 2', [{ name: 'nums', value: JSON.stringify(c2.nums) }, { name: 'target', value: String(c2.target) }], JSON.stringify(c2.ans)),
      makeCase('c3', 'Case 3', [{ name: 'nums', value: JSON.stringify(c3.nums) }, { name: 'target', value: String(c3.target) }], JSON.stringify(c3.ans)),
    ],
    hiddenTestCases: [
      makeCase('h1', 'Hidden 1', [{ name: 'nums', value: JSON.stringify(h1.nums) }, { name: 'target', value: String(h1.target) }], JSON.stringify(h1.ans)),
      makeCase('h2', 'Hidden 2', [{ name: 'nums', value: JSON.stringify(h2.nums) }, { name: 'target', value: String(h2.target) }], JSON.stringify(h2.ans)),
    ],
    starterCode: {
      python: `class Solution:\n    def findPair(self, nums: List[int], target: int) -> List[int]:\n        seen = {}\n        for i, num in enumerate(nums):\n            need = target - num\n            if need in seen:\n                return [seen[need], i]\n            seen[num] = i\n        return []`,
      javascript: `function findPair(nums, target) {\n  const seen = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    const need = target - nums[i];\n    if (seen.has(need)) {\n      return [seen.get(need), i];\n    }\n    seen.set(nums[i], i);\n  }\n  return [];\n}`,
      typescript: `function findPair(nums: number[], target: number): number[] {\n  const seen = new Map<number, number>();\n  for (let i = 0; i < nums.length; i++) {\n    const need = target - nums[i];\n    if (seen.has(need)) {\n      return [seen.get(need)!, i];\n    }\n    seen.set(nums[i], i);\n  }\n  return [];\n}`,
      java: `class Solution {\n    public int[] findPair(int[] nums, int target) {\n        Map<Integer, Integer> seen = new HashMap<>();\n        for (int i = 0; i < nums.length; i++) {\n            int need = target - nums[i];\n            if (seen.containsKey(need)) {\n                return new int[]{seen.get(need), i};\n            }\n            seen.put(nums[i], i);\n        }\n        return new int[]{};\n    }\n}`,
      c: `int* findPair(int* nums, int numsSize, int target, int* returnSize) {\n    int* res = (int*)malloc(2 * sizeof(int));\n    for (int i = 0; i < numsSize; i++) {\n        for (int j = i + 1; j < numsSize; j++) {\n            if (nums[i] + nums[j] == target) {\n                res[0] = i;\n                res[1] = j;\n                *returnSize = 2;\n                return res;\n            }\n        }\n    }\n    *returnSize = 0;\n    return res;\n}`,
      cpp: `class Solution {\npublic:\n    vector<int> findPair(vector<int>& nums, int target) {\n        unordered_map<int, int> seen;\n        for (int i = 0; i < (int)nums.size(); i++) {\n            int need = target - nums[i];\n            if (seen.count(need)) {\n                return {seen[need], i};\n            }\n            seen[nums[i]] = i;\n        }\n        return {};\n    }\n};`,
    },
    defaultStdin: `${c1.nums.length} ${c1.target}\n${c1.nums.join(' ')}`,
    consoleStarterCode: {
      python: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn, target = data[0], data[1]\nnums = data[2:2 + n]\nseen = {}\nfor i, x in enumerate(nums):\n    if target - x in seen:\n        print(seen[target - x], i)\n        break\n    seen[x] = i`,
      javascript: `const tokens = readInput().trim().split(/\\s+/).map(Number);\nconst [n, target, ...nums] = tokens;\nconst seen = new Map();\nfor (let i = 0; i < n; i++) {\n  const need = target - nums[i];\n  if (seen.has(need)) {\n    console.log(seen.get(need), i);\n    break;\n  }\n  seen.set(nums[i], i);\n}`,
      typescript: `const tokens: number[] = readInput().trim().split(/\\s+/).map(Number);\nconst n = tokens[0];\nconst target = tokens[1];\nconst nums = tokens.slice(2, 2 + n);\nconst seen = new Map<number, number>();\nfor (let i = 0; i < nums.length; i++) {\n  const need = target - nums[i];\n  if (seen.has(need)) {\n    console.log(seen.get(need), i);\n    break;\n  }\n  seen.set(nums[i], i);\n}`,
      java: `import java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        int n = sc.nextInt();\n        int target = sc.nextInt();\n        int[] nums = new int[n];\n        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();\n        Map<Integer, Integer> seen = new HashMap<>();\n        for (int i = 0; i < n; i++) {\n            int need = target - nums[i];\n            if (seen.containsKey(need)) {\n                System.out.println(seen.get(need) + " " + i);\n                return;\n            }\n            seen.put(nums[i], i);\n        }\n    }\n}`,
      c: `#include <stdio.h>\nint main() {\n    int n, target;\n    if (scanf("%d %d", &n, &target) != 2) return 0;\n    int nums[128];\n    for (int i = 0; i < n; i++) scanf("%d", &nums[i]);\n    for (int i = 0; i < n; i++) {\n        for (int j = i + 1; j < n; j++) {\n            if (nums[i] + nums[j] == target) {\n                printf("%d %d\\n", i, j);\n                return 0;\n            }\n        }\n    }\n    return 0;\n}`,
      cpp: `#include <iostream>\n#include <vector>\n#include <unordered_map>\nusing namespace std;\nint main() {\n    int n, target;\n    if (!(cin >> n >> target)) return 0;\n    vector<int> nums(n);\n    for (int i = 0; i < n; i++) cin >> nums[i];\n    unordered_map<int, int> seen;\n    for (int i = 0; i < n; i++) {\n        int need = target - nums[i];\n        if (seen.count(need)) {\n            cout << seen[need] << " " << i << endl;\n            return 0;\n        }\n        seen[nums[i]] = i;\n    }\n    return 0;\n}`,
    },
    visualFocusHint: 'Watch the index pointer `i` scan `nums` while the `seen` map grows.',
  };
}

function buildSlidingWindowSum(): GeneratedRandomProblem {
  const solve = (nums: number[], k: number) => {
    let cur = 0;
    for (let i = 0; i < k; i++) cur += nums[i];
    let best = cur;
    for (let i = k; i < nums.length; i++) {
      cur += nums[i] - nums[i - k];
      if (cur > best) best = cur;
    }
    return best;
  };
  const gen = (len: number, k: number) => {
    const nums = Array.from({ length: len }, () => randInt(-8, 18));
    return { nums, k, ans: solve(nums, k) };
  };
  const c1 = gen(6, 3);
  const c2 = gen(7, 2);
  const c3 = gen(5, 4);
  const h1 = gen(8, 3);
  const h2 = gen(6, 1);

  return {
    id: `rand-window-max-${Date.now().toString(36)}`,
    archetypeId: 'window-max-sum',
    seed: randInt(1000, 9999),
    title: 'Maximum Window Sum of Size K',
    topic: 'Sliding Window',
    difficulty: 'easy',
    description:
      'Given an integer array `nums` and window size `k`, return the maximum possible sum of any contiguous subarray of exact length `k`.',
    constraints: ['1 <= k <= nums.length <= 10^4', '-10^4 <= nums[i] <= 10^4', 'Solve in O(n) time and O(1) space'],
    hints: [
      'Compute the sum of the first k elements as your initial window.',
      'Slide one step right at a time: add nums[right] and subtract nums[right - k].',
    ],
    methodName: 'maxWindowSum',
    params: [
      { name: 'nums', pyType: 'List[int]', jsType: 'number[]' },
      { name: 'k', pyType: 'int', jsType: 'number' },
    ],
    returnType: { py: 'int', js: 'number', ts: 'number', java: 'int', c: 'int', cpp: 'int' },
    testCases: [
      makeCase('c1', 'Case 1', [{ name: 'nums', value: JSON.stringify(c1.nums) }, { name: 'k', value: String(c1.k) }], String(c1.ans)),
      makeCase('c2', 'Case 2', [{ name: 'nums', value: JSON.stringify(c2.nums) }, { name: 'k', value: String(c2.k) }], String(c2.ans)),
      makeCase('c3', 'Case 3', [{ name: 'nums', value: JSON.stringify(c3.nums) }, { name: 'k', value: String(c3.k) }], String(c3.ans)),
    ],
    hiddenTestCases: [
      makeCase('h1', 'Hidden 1', [{ name: 'nums', value: JSON.stringify(h1.nums) }, { name: 'k', value: String(h1.k) }], String(h1.ans)),
      makeCase('h2', 'Hidden 2', [{ name: 'nums', value: JSON.stringify(h2.nums) }, { name: 'k', value: String(h2.k) }], String(h2.ans)),
    ],
    starterCode: {
      python: `class Solution:\n    def maxWindowSum(self, nums: List[int], k: int) -> int:\n        window = sum(nums[:k])\n        best = window\n        for i in range(k, len(nums)):\n            window += nums[i] - nums[i - k]\n            if window > best:\n                best = window\n        return best`,
      javascript: `function maxWindowSum(nums, k) {\n  let windowSum = 0;\n  for (let i = 0; i < k; i++) windowSum += nums[i];\n  let best = windowSum;\n  for (let i = k; i < nums.length; i++) {\n    windowSum += nums[i] - nums[i - k];\n    best = Math.max(best, windowSum);\n  }\n  return best;\n}`,
      typescript: `function maxWindowSum(nums: number[], k: number): number {\n  let windowSum = 0;\n  for (let i = 0; i < k; i++) windowSum += nums[i];\n  let best = windowSum;\n  for (let i = k; i < nums.length; i++) {\n    windowSum += nums[i] - nums[i - k];\n    if (windowSum > best) best = windowSum;\n  }\n  return best;\n}`,
      java: `class Solution {\n    public int maxWindowSum(int[] nums, int k) {\n        int windowSum = 0;\n        for (int i = 0; i < k; i++) windowSum += nums[i];\n        int best = windowSum;\n        for (int i = k; i < nums.length; i++) {\n            windowSum += nums[i] - nums[i - k];\n            best = Math.max(best, windowSum);\n        }\n        return best;\n    }\n}`,
      c: `int maxWindowSum(int* nums, int numsSize, int k) {\n    int windowSum = 0;\n    for (int i = 0; i < k; i++) windowSum += nums[i];\n    int best = windowSum;\n    for (int i = k; i < numsSize; i++) {\n        windowSum += nums[i] - nums[i - k];\n        if (windowSum > best) best = windowSum;\n    }\n    return best;\n}`,
      cpp: `class Solution {\npublic:\n    int maxWindowSum(vector<int>& nums, int k) {\n        int windowSum = 0;\n        for (int i = 0; i < k; i++) windowSum += nums[i];\n        int best = windowSum;\n        for (int i = k; i < (int)nums.size(); i++) {\n            windowSum += nums[i] - nums[i - k];\n            best = max(best, windowSum);\n        }\n        return best;\n    }\n};`,
    },
    defaultStdin: `${c1.nums.length} ${c1.k}\n${c1.nums.join(' ')}`,
    consoleStarterCode: {
      python: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn, k = data[0], data[1]\nnums = data[2:2 + n]\nwin = sum(nums[:k])\nbest = win\nfor i in range(k, n):\n    win += nums[i] - nums[i - k]\n    best = max(best, win)\nprint(best)`,
      javascript: `const tokens = readInput().trim().split(/\\s+/).map(Number);\nconst n = tokens[0], k = tokens[1];\nconst nums = tokens.slice(2, 2 + n);\nlet win = 0;\nfor (let i = 0; i < k; i++) win += nums[i];\nlet best = win;\nfor (let i = k; i < n; i++) {\n  win += nums[i] - nums[i - k];\n  best = Math.max(best, win);\n}\nconsole.log(best);`,
      typescript: `const tokens: number[] = readInput().trim().split(/\\s+/).map(Number);\nconst n = tokens[0], k = tokens[1];\nconst nums = tokens.slice(2, 2 + n);\nlet win = 0;\nfor (let i = 0; i < k; i++) win += nums[i];\nlet best = win;\nfor (let i = k; i < n; i++) {\n  win += nums[i] - nums[i - k];\n  best = Math.max(best, win);\n}\nconsole.log(best);`,
      java: `import java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        int n = sc.nextInt(), k = sc.nextInt();\n        int[] nums = new int[n];\n        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();\n        int win = 0;\n        for (int i = 0; i < k; i++) win += nums[i];\n        int best = win;\n        for (int i = k; i < n; i++) {\n            win += nums[i] - nums[i - k];\n            best = Math.max(best, win);\n        }\n        System.out.println(best);\n    }\n}`,
      c: `#include <stdio.h>\nint main() {\n    int n, k;\n    if (scanf("%d %d", &n, &k) != 2) return 0;\n    int nums[128];\n    for (int i = 0; i < n; i++) scanf("%d", &nums[i]);\n    int win = 0;\n    for (int i = 0; i < k; i++) win += nums[i];\n    int best = win;\n    for (int i = k; i < n; i++) {\n        win += nums[i] - nums[i - k];\n        if (win > best) best = win;\n    }\n    printf("%d\\n", best);\n    return 0;\n}`,
      cpp: `#include <iostream>\n#include <vector>\n#include <algorithm>\nusing namespace std;\nint main() {\n    int n, k;\n    if (!(cin >> n >> k)) return 0;\n    vector<int> nums(n);\n    for (int i = 0; i < n; i++) cin >> nums[i];\n    int win = 0;\n    for (int i = 0; i < k; i++) win += nums[i];\n    int best = win;\n    for (int i = k; i < n; i++) {\n        win += nums[i] - nums[i - k];\n        best = max(best, win);\n    }\n    cout << best << endl;\n    return 0;\n}`,
    },
    visualFocusHint: 'Step through the loop to observe `window`/`win` and `best` updating on each slide.',
  };
}

function buildTwoPointersSorted(): GeneratedRandomProblem {
  const gen = (n: number) => {
    const nums: number[] = [];
    let cur = randInt(1, 5);
    for (let i = 0; i < n; i++) {
      cur += randInt(1, 6);
      nums.push(cur);
    }
    const i = randInt(0, n - 2);
    const j = randInt(i + 1, n - 1);
    const target = nums[i] + nums[j];
    let l = 0, r = n - 1;
    while (l < r) {
      const s = nums[l] + nums[r];
      if (s === target) break;
      if (s < target) l++;
      else r--;
    }
    return { nums, target, ans: [l, r] };
  };
  const c1 = gen(6);
  const c2 = gen(7);
  const c3 = gen(5);
  const h1 = gen(8);
  const h2 = gen(9);

  return {
    id: `rand-two-ptr-${Date.now().toString(36)}`,
    archetypeId: 'two-pointers',
    seed: randInt(1000, 9999),
    title: 'Two-Pointer Converging Pair',
    topic: 'Two Pointers',
    difficulty: 'medium',
    description:
      'Given a strictly sorted integer array `nums` and a `target`, use two pointers (`left` and `right`) to find the two 0-based indices whose elements sum to `target`. Return `[left, right]`.',
    constraints: ['nums is sorted ascending', '2 <= nums.length <= 10^4', 'Use O(1) extra space'],
    hints: [
      'Initialize left = 0 and right = nums.length - 1.',
      'If nums[left] + nums[right] < target, move left++; otherwise move right--.',
    ],
    methodName: 'sortedTwoSum',
    params: [
      { name: 'nums', pyType: 'List[int]', jsType: 'number[]' },
      { name: 'target', pyType: 'int', jsType: 'number' },
    ],
    returnType: { py: 'List[int]', js: 'number[]', ts: 'number[]', java: 'int[]', c: 'int*', cpp: 'vector<int>' },
    testCases: [
      makeCase('c1', 'Case 1', [{ name: 'nums', value: JSON.stringify(c1.nums) }, { name: 'target', value: String(c1.target) }], JSON.stringify(c1.ans)),
      makeCase('c2', 'Case 2', [{ name: 'nums', value: JSON.stringify(c2.nums) }, { name: 'target', value: String(c2.target) }], JSON.stringify(c2.ans)),
      makeCase('c3', 'Case 3', [{ name: 'nums', value: JSON.stringify(c3.nums) }, { name: 'target', value: String(c3.target) }], JSON.stringify(c3.ans)),
    ],
    hiddenTestCases: [
      makeCase('h1', 'Hidden 1', [{ name: 'nums', value: JSON.stringify(h1.nums) }, { name: 'target', value: String(h1.target) }], JSON.stringify(h1.ans)),
      makeCase('h2', 'Hidden 2', [{ name: 'nums', value: JSON.stringify(h2.nums) }, { name: 'target', value: String(h2.target) }], JSON.stringify(h2.ans)),
    ],
    starterCode: {
      python: `class Solution:\n    def sortedTwoSum(self, nums: List[int], target: int) -> List[int]:\n        left, right = 0, len(nums) - 1\n        while left < right:\n            total = nums[left] + nums[right]\n            if total == target:\n                return [left, right]\n            if total < target:\n                left += 1\n            else:\n                right -= 1\n        return []`,
      javascript: `function sortedTwoSum(nums, target) {\n  let left = 0, right = nums.length - 1;\n  while (left < right) {\n    const total = nums[left] + nums[right];\n    if (total === target) return [left, right];\n    if (total < target) left++;\n    else right--;\n  }\n  return [];\n}`,
      typescript: `function sortedTwoSum(nums: number[], target: number): number[] {\n  let left = 0, right = nums.length - 1;\n  while (left < right) {\n    const total = nums[left] + nums[right];\n    if (total === target) return [left, right];\n    if (total < target) left++;\n    else right--;\n  }\n  return [];\n}`,
      java: `class Solution {\n    public int[] sortedTwoSum(int[] nums, int target) {\n        int left = 0, right = nums.length - 1;\n        while (left < right) {\n            int total = nums[left] + nums[right];\n            if (total == target) return new int[]{left, right};\n            if (total < target) left++;\n            else right--;\n        }\n        return new int[]{};\n    }\n}`,
      c: `int* sortedTwoSum(int* nums, int numsSize, int target, int* returnSize) {\n    int* res = (int*)malloc(2 * sizeof(int));\n    int left = 0, right = numsSize - 1;\n    while (left < right) {\n        int total = nums[left] + nums[right];\n        if (total == target) {\n            res[0] = left; res[1] = right;\n            *returnSize = 2;\n            return res;\n        }\n        if (total < target) left++;\n        else right--;\n    }\n    *returnSize = 0;\n    return res;\n}`,
      cpp: `class Solution {\npublic:\n    vector<int> sortedTwoSum(vector<int>& nums, int target) {\n        int left = 0, right = (int)nums.size() - 1;\n        while (left < right) {\n            int total = nums[left] + nums[right];\n            if (total == target) return {left, right};\n            if (total < target) left++;\n            else right--;\n        }\n        return {};\n    }\n};`,
    },
    defaultStdin: `${c1.nums.length} ${c1.target}\n${c1.nums.join(' ')}`,
    consoleStarterCode: {
      python: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn, target = data[0], data[1]\nnums = data[2:2 + n]\nleft, right = 0, n - 1\nwhile left < right:\n    s = nums[left] + nums[right]\n    if s == target:\n        print(left, right)\n        break\n    elif s < target:\n        left += 1\n    else:\n        right -= 1`,
      javascript: `const tokens = readInput().trim().split(/\\s+/).map(Number);\nconst n = tokens[0], target = tokens[1];\nconst nums = tokens.slice(2, 2 + n);\nlet left = 0, right = n - 1;\nwhile (left < right) {\n  const s = nums[left] + nums[right];\n  if (s === target) { console.log(left, right); break; }\n  if (s < target) left++; else right--;\n}`,
      typescript: `const tokens: number[] = readInput().trim().split(/\\s+/).map(Number);\nconst n = tokens[0], target = tokens[1];\nconst nums = tokens.slice(2, 2 + n);\nlet left = 0, right = n - 1;\nwhile (left < right) {\n  const s = nums[left] + nums[right];\n  if (s === target) { console.log(left, right); break; }\n  if (s < target) left++; else right--;\n}`,
      java: `import java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        int n = sc.nextInt(), target = sc.nextInt();\n        int[] nums = new int[n];\n        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();\n        int left = 0, right = n - 1;\n        while (left < right) {\n            int total = nums[left] + nums[right];\n            if (total == target) { System.out.println(left + " " + right); return; }\n            if (total < target) left++; else right--;\n        }\n    }\n}`,
      c: `#include <stdio.h>\nint main() {\n    int n, target;\n    if (scanf("%d %d", &n, &target) != 2) return 0;\n    int nums[128];\n    for (int i = 0; i < n; i++) scanf("%d", &nums[i]);\n    int left = 0, right = n - 1;\n    while (left < right) {\n        int total = nums[left] + nums[right];\n        if (total == target) { printf("%d %d\\n", left, right); return 0; }\n        if (total < target) left++;\n        else right--;\n    }\n    return 0;\n}`,
      cpp: `#include <iostream>\n#include <vector>\nusing namespace std;\nint main() {\n    int n, target;\n    if (!(cin >> n >> target)) return 0;\n    vector<int> nums(n);\n    for (int i = 0; i < n; i++) cin >> nums[i];\n    int left = 0, right = n - 1;\n    while (left < right) {\n        int total = nums[left] + nums[right];\n        if (total == target) {\n            cout << left << " " << right << endl;\n            return 0;\n        }\n        if (total < target) left++;\n        else right--;\n    }\n    return 0;\n}`,
    },
    visualFocusHint: 'Watch `left` and `right` pointers converge inward across the sorted array.',
  };
}

function buildValidBrackets(): GeneratedRandomProblem {
  const isValid = (s: string) => {
    const st: string[] = [];
    const pairs: Record<string, string> = { ')': '(', ']': '[', '}': '{' };
    for (const ch of s) {
      if (ch === '(' || ch === '[' || ch === '{') st.push(ch);
      else if (st.pop() !== pairs[ch]) return false;
    }
    return st.length === 0;
  };
  const genBalanced = (pairsCount: number): string => {
    const kinds = ['()', '[]', '{}'];
    let res = '';
    for (let i = 0; i < pairsCount; i++) {
      const k = kinds[randInt(0, 2)];
      if (Math.random() < 0.5) res = k[0] + res + k[1];
      else res = res + k;
    }
    return res;
  };
  const genBroken = (pairsCount: number): string => {
    const base = genBalanced(pairsCount).split('');
    const idx = randInt(0, base.length - 1);
    const alts = ['(', ')', '[', ']', '{', '}'];
    base[idx] = alts[randInt(0, alts.length - 1)];
    const candidate = base.join('');
    return isValid(candidate) ? candidate + ')' : candidate;
  };

  const s1 = genBalanced(3);
  const s2 = genBroken(3);
  const s3 = genBalanced(4);
  const s4 = genBroken(4);
  const s5 = genBalanced(2);

  return {
    id: `rand-brackets-${Date.now().toString(36)}`,
    archetypeId: 'valid-brackets',
    seed: randInt(1000, 9999),
    title: 'Balanced Delimiter Stream',
    topic: 'Stack',
    difficulty: 'easy',
    description:
      'Given a string `s` consisting only of `(`, `)`, `[`, `]`, `{`, and `}`, return `true` if every opening bracket is closed in the exact LIFO order, and `false` otherwise.',
    constraints: ['1 <= s.length <= 10^4', 'Characters only from ()[]{}'],
    hints: [
      'Push each opening bracket onto a stack.',
      'On a closing bracket, confirm the stack is non-empty and its top matches.',
    ],
    methodName: 'isBalanced',
    params: [{ name: 's', pyType: 'str', jsType: 'string' }],
    returnType: { py: 'bool', js: 'boolean', ts: 'boolean', java: 'boolean', c: 'bool', cpp: 'bool' },
    testCases: [
      makeCase('c1', 'Case 1', [{ name: 's', value: JSON.stringify(s1) }], String(isValid(s1))),
      makeCase('c2', 'Case 2', [{ name: 's', value: JSON.stringify(s2) }], String(isValid(s2))),
      makeCase('c3', 'Case 3', [{ name: 's', value: JSON.stringify(s3) }], String(isValid(s3))),
    ],
    hiddenTestCases: [
      makeCase('h1', 'Hidden 1', [{ name: 's', value: JSON.stringify(s4) }], String(isValid(s4))),
      makeCase('h2', 'Hidden 2', [{ name: 's', value: JSON.stringify(s5) }], String(isValid(s5))),
    ],
    starterCode: {
      python: `class Solution:\n    def isBalanced(self, s: str) -> bool:\n        stack = []\n        pairs = {')': '(', ']': '[', '}': '{'}\n        for ch in s:\n            if ch in '([{':\n                stack.append(ch)\n            elif not stack or stack.pop() != pairs.get(ch):\n                return False\n        return len(stack) == 0`,
      javascript: `function isBalanced(s) {\n  const stack = [];\n  const pairs = { ')': '(', ']': '[', '}': '{' };\n  for (const ch of s) {\n    if (ch === '(' || ch === '[' || ch === '{') {\n      stack.push(ch);\n    } else if (stack.pop() !== pairs[ch]) {\n      return false;\n    }\n  }\n  return stack.length === 0;\n}`,
      typescript: `function isBalanced(s: string): boolean {\n  const stack: string[] = [];\n  const pairs: Record<string, string> = { ')': '(', ']': '[', '}': '{' };\n  for (const ch of s) {\n    if (ch === '(' || ch === '[' || ch === '{') {\n      stack.push(ch);\n    } else if (stack.pop() !== pairs[ch]) {\n      return false;\n    }\n  }\n  return stack.length === 0;\n}`,
      java: `class Solution {\n    public boolean isBalanced(String s) {\n        Stack<Character> stack = new Stack<>();\n        for (int i = 0; i < s.length(); i++) {\n            char ch = s.charAt(i);\n            if (ch == '(' || ch == '[' || ch == '{') {\n                stack.push(ch);\n            } else {\n                if (stack.isEmpty()) return false;\n                char top = stack.pop();\n                if ((ch == ')' && top != '(') || (ch == ']' && top != '[') || (ch == '}' && top != '{')) return false;\n            }\n        }\n        return stack.isEmpty();\n    }\n}`,
      c: `bool isBalanced(char* s) {\n    int n = (int)strlen(s);\n    char stack[256];\n    int top = 0;\n    for (int i = 0; i < n; i++) {\n        char ch = s[i];\n        if (ch == '(' || ch == '[' || ch == '{') {\n            stack[top++] = ch;\n        } else {\n            if (top == 0) return false;\n            char prev = stack[--top];\n            if ((ch == ')' && prev != '(') || (ch == ']' && prev != '[') || (ch == '}' && prev != '{')) return false;\n        }\n    }\n    return top == 0;\n}`,
      cpp: `class Solution {\npublic:\n    bool isBalanced(string s) {\n        vector<char> st;\n        for (char ch : s) {\n            if (ch == '(' || ch == '[' || ch == '{') {\n                st.push_back(ch);\n            } else {\n                if (st.empty()) return false;\n                char top = st.back();\n                st.pop_back();\n                if ((ch == ')' && top != '(') || (ch == ']' && top != '[') || (ch == '}' && top != '{')) return false;\n            }\n        }\n        return st.empty();\n    }\n};`,
    },
    defaultStdin: s1,
    consoleStarterCode: {
      python: `s = input().strip()\nstack = []\npairs = {')': '(', ']': '[', '}': '{'}\nok = True\nfor ch in s:\n    if ch in '([{':\n        stack.append(ch)\n    elif not stack or stack.pop() != pairs.get(ch):\n        ok = False\n        break\nprint("true" if ok and not stack else "false")`,
      javascript: `const s = readline().trim();\nconst stack = [];\nconst pairs = { ')': '(', ']': '[', '}': '{' };\nlet ok = true;\nfor (const ch of s) {\n  if ('([{'.includes(ch)) stack.push(ch);\n  else if (stack.pop() !== pairs[ch]) { ok = false; break; }\n}\nconsole.log(ok && stack.length === 0 ? 'true' : 'false');`,
      typescript: `const s: string = readline().trim();\nconst stack: string[] = [];\nconst pairs: Record<string, string> = { ')': '(', ']': '[', '}': '{' };\nlet ok = true;\nfor (const ch of s) {\n  if ('([{'.includes(ch)) stack.push(ch);\n  else if (stack.pop() !== pairs[ch]) { ok = false; break; }\n}\nconsole.log(ok && stack.length === 0 ? 'true' : 'false');`,
      java: `import java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        String s = sc.next();\n        Stack<Character> st = new Stack<>();\n        boolean ok = true;\n        for (int i = 0; i < s.length(); i++) {\n            char ch = s.charAt(i);\n            if (ch == '(' || ch == '[' || ch == '{') st.push(ch);\n            else {\n                if (st.isEmpty()) { ok = false; break; }\n                char top = st.pop();\n                if ((ch == ')' && top != '(') || (ch == ']' && top != '[') || (ch == '}' && top != '{')) { ok = false; break; }\n            }\n        }\n        System.out.println(ok && st.isEmpty());\n    }\n}`,
      c: `#include <stdio.h>\n#include <string.h>\n#include <stdbool.h>\nint main() {\n    char s[256];\n    if (scanf("%255s", s) != 1) return 0;\n    char st[256];\n    int top = 0;\n    bool ok = true;\n    for (int i = 0; s[i]; i++) {\n        char ch = s[i];\n        if (ch == '(' || ch == '[' || ch == '{') st[top++] = ch;\n        else {\n            if (top == 0) { ok = false; break; }\n            char p = st[--top];\n            if ((ch == ')' && p != '(') || (ch == ']' && p != '[') || (ch == '}' && p != '{')) { ok = false; break; }\n        }\n    }\n    printf("%s\\n", (ok && top == 0) ? "true" : "false");\n    return 0;\n}`,
      cpp: `#include <iostream>\n#include <vector>\n#include <string>\nusing namespace std;\nint main() {\n    string s;\n    if (!(cin >> s)) return 0;\n    vector<char> st;\n    bool ok = true;\n    for (char ch : s) {\n        if (ch == '(' || ch == '[' || ch == '{') st.push_back(ch);\n        else {\n            if (st.empty()) { ok = false; break; }\n            char p = st.back(); st.pop_back();\n            if ((ch == ')' && p != '(') || (ch == ']' && p != '[') || (ch == '}' && p != '{')) { ok = false; break; }\n        }\n    }\n    cout << (ok && st.empty() ? "true" : "false") << endl;\n    return 0;\n}`,
    },
    visualFocusHint: 'Step through the string to inspect the LIFO stack pushing and popping brackets.',
  };
}

function buildBinarySearchBound(): GeneratedRandomProblem {
  const lowerBound = (nums: number[], target: number) => {
    let lo = 0, hi = nums.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (nums[mid] < target) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  };
  const gen = (n: number) => {
    const nums: number[] = [];
    let v = randInt(1, 5);
    for (let i = 0; i < n; i++) {
      v += randInt(0, 4);
      nums.push(v);
    }
    const target = Math.random() < 0.7 ? nums[randInt(0, n - 1)] : nums[randInt(0, n - 1)] + 1;
    return { nums, target, ans: lowerBound(nums, target) };
  };
  const c1 = gen(7);
  const c2 = gen(8);
  const c3 = gen(6);
  const h1 = gen(9);
  const h2 = { nums: [2, 5, 8, 12], target: 20, ans: 4 };

  return {
    id: `rand-bsearch-${Date.now().toString(36)}`,
    archetypeId: 'binary-search-bound',
    seed: randInt(1000, 9999),
    title: 'Binary Search Lower Bound',
    topic: 'Binary Search',
    difficulty: 'easy',
    description:
      'Given a non-decreasing array `nums` and an integer `target`, return the smallest index `idx` such that `nums[idx] >= target`. If every element is smaller than `target`, return `nums.length`.',
    constraints: ['nums is non-decreasing', '0 <= nums.length <= 10^4', 'Required complexity: O(log n)'],
    hints: [
      'Maintain search interval [lo, hi] where hi starts at nums.length.',
      'Check mid = lo + (hi - lo) // 2; shift lo = mid + 1 if nums[mid] < target.',
    ],
    methodName: 'lowerBound',
    params: [
      { name: 'nums', pyType: 'List[int]', jsType: 'number[]' },
      { name: 'target', pyType: 'int', jsType: 'number' },
    ],
    returnType: { py: 'int', js: 'number', ts: 'number', java: 'int', c: 'int', cpp: 'int' },
    testCases: [
      makeCase('c1', 'Case 1', [{ name: 'nums', value: JSON.stringify(c1.nums) }, { name: 'target', value: String(c1.target) }], String(c1.ans)),
      makeCase('c2', 'Case 2', [{ name: 'nums', value: JSON.stringify(c2.nums) }, { name: 'target', value: String(c2.target) }], String(c2.ans)),
      makeCase('c3', 'Case 3', [{ name: 'nums', value: JSON.stringify(c3.nums) }, { name: 'target', value: String(c3.target) }], String(c3.ans)),
    ],
    hiddenTestCases: [
      makeCase('h1', 'Hidden 1', [{ name: 'nums', value: JSON.stringify(h1.nums) }, { name: 'target', value: String(h1.target) }], String(h1.ans)),
      makeCase('h2', 'Hidden 2', [{ name: 'nums', value: JSON.stringify(h2.nums) }, { name: 'target', value: String(h2.target) }], String(h2.ans)),
    ],
    starterCode: {
      python: `class Solution:\n    def lowerBound(self, nums: List[int], target: int) -> int:\n        lo, hi = 0, len(nums)\n        while lo < hi:\n            mid = (lo + hi) // 2\n            if nums[mid] < target:\n                lo = mid + 1\n            else:\n                hi = mid\n        return lo`,
      javascript: `function lowerBound(nums, target) {\n  let lo = 0, hi = nums.length;\n  while (lo < hi) {\n    const mid = (lo + hi) >> 1;\n    if (nums[mid] < target) lo = mid + 1;\n    else hi = mid;\n  }\n  return lo;\n}`,
      typescript: `function lowerBound(nums: number[], target: number): number {\n  let lo = 0, hi = nums.length;\n  while (lo < hi) {\n    const mid = (lo + hi) >> 1;\n    if (nums[mid] < target) lo = mid + 1;\n    else hi = mid;\n  }\n  return lo;\n}`,
      java: `class Solution {\n    public int lowerBound(int[] nums, int target) {\n        int lo = 0, hi = nums.length;\n        while (lo < hi) {\n            int mid = lo + (hi - lo) / 2;\n            if (nums[mid] < target) lo = mid + 1;\n            else hi = mid;\n        }\n        return lo;\n    }\n}`,
      c: `int lowerBound(int* nums, int numsSize, int target) {\n    int lo = 0, hi = numsSize;\n    while (lo < hi) {\n        int mid = lo + (hi - lo) / 2;\n        if (nums[mid] < target) lo = mid + 1;\n        else hi = mid;\n    }\n    return lo;\n}`,
      cpp: `class Solution {\npublic:\n    int lowerBound(vector<int>& nums, int target) {\n        int lo = 0, hi = (int)nums.size();\n        while (lo < hi) {\n            int mid = lo + (hi - lo) / 2;\n            if (nums[mid] < target) lo = mid + 1;\n            else hi = mid;\n        }\n        return lo;\n    }\n};`,
    },
    defaultStdin: `${c1.nums.length} ${c1.target}\n${c1.nums.join(' ')}`,
    consoleStarterCode: {
      python: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn, target = data[0], data[1]\nnums = data[2:2 + n]\nlo, hi = 0, n\nwhile lo < hi:\n    mid = (lo + hi) // 2\n    if nums[mid] < target:\n        lo = mid + 1\n    else:\n        hi = mid\nprint(lo)`,
      javascript: `const tokens = readInput().trim().split(/\\s+/).map(Number);\nconst n = tokens[0], target = tokens[1];\nconst nums = tokens.slice(2, 2 + n);\nlet lo = 0, hi = n;\nwhile (lo < hi) {\n  const mid = (lo + hi) >> 1;\n  if (nums[mid] < target) lo = mid + 1;\n  else hi = mid;\n}\nconsole.log(lo);`,
      typescript: `const tokens: number[] = readInput().trim().split(/\\s+/).map(Number);\nconst n = tokens[0], target = tokens[1];\nconst nums = tokens.slice(2, 2 + n);\nlet lo = 0, hi = n;\nwhile (lo < hi) {\n  const mid = (lo + hi) >> 1;\n  if (nums[mid] < target) lo = mid + 1;\n  else hi = mid;\n}\nconsole.log(lo);`,
      java: `import java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        int n = sc.nextInt(), target = sc.nextInt();\n        int[] nums = new int[n];\n        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();\n        int lo = 0, hi = n;\n        while (lo < hi) {\n            int mid = lo + (hi - lo) / 2;\n            if (nums[mid] < target) lo = mid + 1;\n            else hi = mid;\n        }\n        System.out.println(lo);\n    }\n}`,
      c: `#include <stdio.h>\nint main() {\n    int n, target;\n    if (scanf("%d %d", &n, &target) != 2) return 0;\n    int nums[128];\n    for (int i = 0; i < n; i++) scanf("%d", &nums[i]);\n    int lo = 0, hi = n;\n    while (lo < hi) {\n        int mid = lo + (hi - lo) / 2;\n        if (nums[mid] < target) lo = mid + 1;\n        else hi = mid;\n    }\n    printf("%d\\n", lo);\n    return 0;\n}`,
      cpp: `#include <iostream>\n#include <vector>\nusing namespace std;\nint main() {\n    int n, target;\n    if (!(cin >> n >> target)) return 0;\n    vector<int> nums(n);\n    for (int i = 0; i < n; i++) cin >> nums[i];\n    int lo = 0, hi = n;\n    while (lo < hi) {\n        int mid = lo + (hi - lo) / 2;\n        if (nums[mid] < target) lo = mid + 1;\n        else hi = mid;\n    }\n    cout << lo << endl;\n    return 0;\n}`,
    },
    visualFocusHint: 'Inspect how `lo`, `mid`, and `hi` halve the search range on each step.',
  };
}

function buildKadaneDP(): GeneratedRandomProblem {
  const kadane = (nums: number[]) => {
    let cur = nums[0];
    let best = nums[0];
    for (let i = 1; i < nums.length; i++) {
      cur = Math.max(nums[i], cur + nums[i]);
      if (cur > best) best = cur;
    }
    return best;
  };
  const gen = (n: number) => {
    const nums = Array.from({ length: n }, () => randInt(-9, 11));
    return { nums, ans: kadane(nums) };
  };
  const c1 = gen(7);
  const c2 = gen(8);
  const c3 = gen(5);
  const h1 = gen(9);
  const h2 = { nums: [-4, -2, -7, -1, -5], ans: -1 };

  return {
    id: `rand-kadane-${Date.now().toString(36)}`,
    archetypeId: 'kadane-max-subarray',
    seed: randInt(1000, 9999),
    title: 'Maximum Contiguous Subarray Sum',
    topic: 'Dynamic Programming',
    difficulty: 'medium',
    description:
      'Given an integer array `nums` containing positive and negative values, find the contiguous non-empty subarray with the largest sum and return its sum.',
    constraints: ['1 <= nums.length <= 10^5', '-10^4 <= nums[i] <= 10^4', 'Handles all-negative arrays cleanly'],
    hints: [
      'Track cur = max(nums[i], cur + nums[i]) as the best subarray ending at index i.',
      'Update global best = max(best, cur) after each element.',
    ],
    methodName: 'maxSubarray',
    params: [{ name: 'nums', pyType: 'List[int]', jsType: 'number[]' }],
    returnType: { py: 'int', js: 'number', ts: 'number', java: 'int', c: 'int', cpp: 'int' },
    testCases: [
      makeCase('c1', 'Case 1', [{ name: 'nums', value: JSON.stringify(c1.nums) }], String(c1.ans)),
      makeCase('c2', 'Case 2', [{ name: 'nums', value: JSON.stringify(c2.nums) }], String(c2.ans)),
      makeCase('c3', 'Case 3', [{ name: 'nums', value: JSON.stringify(c3.nums) }], String(c3.ans)),
    ],
    hiddenTestCases: [
      makeCase('h1', 'Hidden 1', [{ name: 'nums', value: JSON.stringify(h1.nums) }], String(h1.ans)),
      makeCase('h2', 'All Negative', [{ name: 'nums', value: JSON.stringify(h2.nums) }], String(h2.ans)),
    ],
    starterCode: {
      python: `class Solution:\n    def maxSubarray(self, nums: List[int]) -> int:\n        cur = nums[0]\n        best = nums[0]\n        for i in range(1, len(nums)):\n            cur = max(nums[i], cur + nums[i])\n            best = max(best, cur)\n        return best`,
      javascript: `function maxSubarray(nums) {\n  let cur = nums[0];\n  let best = nums[0];\n  for (let i = 1; i < nums.length; i++) {\n    cur = Math.max(nums[i], cur + nums[i]);\n    best = Math.max(best, cur);\n  }\n  return best;\n}`,
      typescript: `function maxSubarray(nums: number[]): number {\n  let cur = nums[0];\n  let best = nums[0];\n  for (let i = 1; i < nums.length; i++) {\n    cur = Math.max(nums[i], cur + nums[i]);\n    best = Math.max(best, cur);\n  }\n  return best;\n}`,
      java: `class Solution {\n    public int maxSubarray(int[] nums) {\n        int cur = nums[0];\n        int best = nums[0];\n        for (int i = 1; i < nums.length; i++) {\n            cur = Math.max(nums[i], cur + nums[i]);\n            best = Math.max(best, cur);\n        }\n        return best;\n    }\n}`,
      c: `int maxSubarray(int* nums, int numsSize) {\n    int cur = nums[0];\n    int best = nums[0];\n    for (int i = 1; i < numsSize; i++) {\n        int cand = cur + nums[i];\n        cur = nums[i] > cand ? nums[i] : cand;\n        if (cur > best) best = cur;\n    }\n    return best;\n}`,
      cpp: `class Solution {\npublic:\n    int maxSubarray(vector<int>& nums) {\n        int cur = nums[0];\n        int best = nums[0];\n        for (int i = 1; i < (int)nums.size(); i++) {\n            cur = max(nums[i], cur + nums[i]);\n            best = max(best, cur);\n        }\n        return best;\n    }\n};`,
    },
    defaultStdin: `${c1.nums.length}\n${c1.nums.join(' ')}`,
    consoleStarterCode: {
      python: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn = data[0]\nnums = data[1:1 + n]\ncur = best = nums[0]\nfor x in nums[1:]:\n    cur = max(x, cur + x)\n    best = max(best, cur)\nprint(best)`,
      javascript: `const tokens = readInput().trim().split(/\\s+/).map(Number);\nconst nums = tokens.slice(1, 1 + tokens[0]);\nlet cur = nums[0], best = nums[0];\nfor (let i = 1; i < nums.length; i++) {\n  cur = Math.max(nums[i], cur + nums[i]);\n  best = Math.max(best, cur);\n}\nconsole.log(best);`,
      typescript: `const tokens: number[] = readInput().trim().split(/\\s+/).map(Number);\nconst nums = tokens.slice(1, 1 + tokens[0]);\nlet cur = nums[0], best = nums[0];\nfor (let i = 1; i < nums.length; i++) {\n  cur = Math.max(nums[i], cur + nums[i]);\n  best = Math.max(best, cur);\n}\nconsole.log(best);`,
      java: `import java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        int n = sc.nextInt();\n        int[] nums = new int[n];\n        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();\n        int cur = nums[0], best = nums[0];\n        for (int i = 1; i < n; i++) {\n            cur = Math.max(nums[i], cur + nums[i]);\n            best = Math.max(best, cur);\n        }\n        System.out.println(best);\n    }\n}`,
      c: `#include <stdio.h>\nint main() {\n    int n;\n    if (scanf("%d", &n) != 1 || n <= 0) return 0;\n    int nums[128];\n    for (int i = 0; i < n; i++) scanf("%d", &nums[i]);\n    int cur = nums[0], best = nums[0];\n    for (int i = 1; i < n; i++) {\n        int cand = cur + nums[i];\n        cur = nums[i] > cand ? nums[i] : cand;\n        if (cur > best) best = cur;\n    }\n    printf("%d\\n", best);\n    return 0;\n}`,
      cpp: `#include <iostream>\n#include <vector>\n#include <algorithm>\nusing namespace std;\nint main() {\n    int n;\n    if (!(cin >> n) || n <= 0) return 0;\n    vector<int> nums(n);\n    for (int i = 0; i < n; i++) cin >> nums[i];\n    int cur = nums[0], best = nums[0];\n    for (int i = 1; i < n; i++) {\n        cur = max(nums[i], cur + nums[i]);\n        best = max(best, cur);\n    }\n    cout << best << endl;\n    return 0;\n}`,
    },
    visualFocusHint: 'Watch `cur` reset whenever a negative prefix drags down the running sum.',
  };
}

function buildUniqueWindowString(): GeneratedRandomProblem {
  const longestUnique = (s: string) => {
    const pos = new Map<string, number>();
    let left = 0, best = 0;
    for (let right = 0; right < s.length; right++) {
      const ch = s[right];
      if (pos.has(ch) && pos.get(ch)! >= left) {
        left = pos.get(ch)! + 1;
      }
      pos.set(ch, right);
      best = Math.max(best, right - left + 1);
    }
    return best;
  };
  const randStr = (len: number) => {
    const alphabet = 'abcde';
    return Array.from({ length: len }, () => alphabet[randInt(0, alphabet.length - 1)]).join('');
  };
  const s1 = randStr(8);
  const s2 = randStr(10);
  const s3 = randStr(6);
  const h1 = randStr(12);
  const h2 = 'aaaaaa';

  return {
    id: `rand-unique-sub-${Date.now().toString(36)}`,
    archetypeId: 'longest-unique-window',
    seed: randInt(1000, 9999),
    title: 'Longest Distinct Character Window',
    topic: 'Strings',
    difficulty: 'medium',
    description:
      'Given a string `s`, return the length of the longest contiguous substring that contains no repeating characters.',
    constraints: ['0 <= s.length <= 10^4', 'Lowercase English characters', 'Use sliding window in O(n)'],
    hints: [
      'Track each character’s most recent index in a map.',
      'When seeing a repeated character inside the active window, jump left to lastIdx + 1.',
    ],
    methodName: 'longestUnique',
    params: [{ name: 's', pyType: 'str', jsType: 'string' }],
    returnType: { py: 'int', js: 'number', ts: 'number', java: 'int', c: 'int', cpp: 'int' },
    testCases: [
      makeCase('c1', 'Case 1', [{ name: 's', value: JSON.stringify(s1) }], String(longestUnique(s1))),
      makeCase('c2', 'Case 2', [{ name: 's', value: JSON.stringify(s2) }], String(longestUnique(s2))),
      makeCase('c3', 'Case 3', [{ name: 's', value: JSON.stringify(s3) }], String(longestUnique(s3))),
    ],
    hiddenTestCases: [
      makeCase('h1', 'Hidden 1', [{ name: 's', value: JSON.stringify(h1) }], String(longestUnique(h1))),
      makeCase('h2', 'All Identical', [{ name: 's', value: JSON.stringify(h2) }], '1'),
    ],
    starterCode: {
      python: `class Solution:\n    def longestUnique(self, s: str) -> int:\n        last = {}\n        left = 0\n        best = 0\n        for right, ch in enumerate(s):\n            if ch in last and last[ch] >= left:\n                left = last[ch] + 1\n            last[ch] = right\n            best = max(best, right - left + 1)\n        return best`,
      javascript: `function longestUnique(s) {\n  const last = new Map();\n  let left = 0, best = 0;\n  for (let right = 0; right < s.length; right++) {\n    const ch = s[right];\n    if (last.has(ch) && last.get(ch) >= left) {\n      left = last.get(ch) + 1;\n    }\n    last.set(ch, right);\n    best = Math.max(best, right - left + 1);\n  }\n  return best;\n}`,
      typescript: `function longestUnique(s: string): number {\n  const last = new Map<string, number>();\n  let left = 0, best = 0;\n  for (let right = 0; right < s.length; right++) {\n    const ch = s[right];\n    if (last.has(ch) && last.get(ch)! >= left) {\n      left = last.get(ch)! + 1;\n    }\n    last.set(ch, right);\n    best = Math.max(best, right - left + 1);\n  }\n  return best;\n}`,
      java: `class Solution {\n    public int longestUnique(String s) {\n        Map<Character, Integer> last = new HashMap<>();\n        int left = 0, best = 0;\n        for (int right = 0; right < s.length(); right++) {\n            char ch = s.charAt(right);\n            if (last.containsKey(ch) && last.get(ch) >= left) {\n                left = last.get(ch) + 1;\n            }\n            last.put(ch, right);\n            best = Math.max(best, right - left + 1);\n        }\n        return best;\n    }\n}`,
      c: `int longestUnique(char* s) {\n    int last[256];\n    for (int i = 0; i < 256; i++) last[i] = -1;\n    int left = 0, best = 0;\n    for (int right = 0; s[right]; right++) {\n        unsigned char ch = (unsigned char)s[right];\n        if (last[ch] >= left) left = last[ch] + 1;\n        last[ch] = right;\n        int len = right - left + 1;\n        if (len > best) best = len;\n    }\n    return best;\n}`,
      cpp: `class Solution {\npublic:\n    int longestUnique(string s) {\n        vector<int> last(256, -1);\n        int left = 0, best = 0;\n        for (int right = 0; right < (int)s.size(); right++) {\n            unsigned char ch = (unsigned char)s[right];\n            if (last[ch] >= left) left = last[ch] + 1;\n            last[ch] = right;\n            best = max(best, right - left + 1);\n        }\n        return best;\n    }\n};`,
    },
    defaultStdin: s1,
    consoleStarterCode: {
      python: `s = input().strip()\nlast = {}\nleft = best = 0\nfor right, ch in enumerate(s):\n    if ch in last and last[ch] >= left:\n        left = last[ch] + 1\n    last[ch] = right\n    best = max(best, right - left + 1)\nprint(best)`,
      javascript: `const s = readline().trim();\nconst last = new Map();\nlet left = 0, best = 0;\nfor (let right = 0; right < s.length; right++) {\n  const ch = s[right];\n  if (last.has(ch) && last.get(ch) >= left) left = last.get(ch) + 1;\n  last.set(ch, right);\n  best = Math.max(best, right - left + 1);\n}\nconsole.log(best);`,
      typescript: `const s: string = readline().trim();\nconst last = new Map<string, number>();\nlet left = 0, best = 0;\nfor (let right = 0; right < s.length; right++) {\n  const ch = s[right];\n  if (last.has(ch) && last.get(ch)! >= left) left = last.get(ch)! + 1;\n  last.set(ch, right);\n  best = Math.max(best, right - left + 1);\n}\nconsole.log(best);`,
      java: `import java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        String s = sc.next();\n        Map<Character, Integer> last = new HashMap<>();\n        int left = 0, best = 0;\n        for (int right = 0; right < s.length(); right++) {\n            char ch = s.charAt(right);\n            if (last.containsKey(ch) && last.get(ch) >= left) left = last.get(ch) + 1;\n            last.put(ch, right);\n            best = Math.max(best, right - left + 1);\n        }\n        System.out.println(best);\n    }\n}`,
      c: `#include <stdio.h>\nint main() {\n    char s[256];\n    if (scanf("%255s", s) != 1) return 0;\n    int last[256];\n    for (int i = 0; i < 256; i++) last[i] = -1;\n    int left = 0, best = 0;\n    for (int right = 0; s[right]; right++) {\n        unsigned char ch = (unsigned char)s[right];\n        if (last[ch] >= left) left = last[ch] + 1;\n        last[ch] = right;\n        int len = right - left + 1;\n        if (len > best) best = len;\n    }\n    printf("%d\\n", best);\n    return 0;\n}`,
      cpp: `#include <iostream>\n#include <vector>\n#include <string>\nusing namespace std;\nint main() {\n    string s;\n    if (!(cin >> s)) return 0;\n    vector<int> last(256, -1);\n    int left = 0, best = 0;\n    for (int right = 0; right < (int)s.size(); right++) {\n        unsigned char ch = (unsigned char)s[right];\n        if (last[ch] >= left) left = last[ch] + 1;\n        last[ch] = right;\n        best = max(best, right - left + 1);\n    }\n    cout << best << endl;\n    return 0;\n}`,
    },
    visualFocusHint: 'Track `left` and `right` pointers expanding and shrinking over `s`.',
  };
}

function buildSingleXorUnique(): GeneratedRandomProblem {
  const gen = (pairs: number) => {
    const vals: number[] = [];
    const used = new Set<number>();
    while (used.size < pairs + 1) {
      used.add(randInt(1, 50));
    }
    const list = Array.from(used);
    const unique = list[0];
    vals.push(unique);
    for (let i = 1; i < list.length; i++) {
      vals.push(list[i], list[i]);
    }
    return { nums: shuffle(vals), ans: unique };
  };
  const c1 = gen(3);
  const c2 = gen(4);
  const c3 = gen(2);
  const h1 = gen(5);
  const h2 = { nums: [42], ans: 42 };

  return {
    id: `rand-xor-${Date.now().toString(36)}`,
    archetypeId: 'xor-unique',
    seed: randInt(1000, 9999),
    title: 'Single Unpaired Number (XOR)',
    topic: 'Math & Bitwise',
    difficulty: 'easy',
    description:
      'Every integer in `nums` appears exactly twice except for one unique element. Return that single unpaired integer in O(n) time and O(1) extra space.',
    constraints: ['1 <= nums.length <= 10^4', 'Exactly one element appears once', 'Bitwise XOR solves in O(1) space'],
    hints: [
      'Recall that a ^ a = 0 and a ^ 0 = a.',
      'XORing all elements cancels every duplicate pair cleanly.',
    ],
    methodName: 'singleNumber',
    params: [{ name: 'nums', pyType: 'List[int]', jsType: 'number[]' }],
    returnType: { py: 'int', js: 'number', ts: 'number', java: 'int', c: 'int', cpp: 'int' },
    testCases: [
      makeCase('c1', 'Case 1', [{ name: 'nums', value: JSON.stringify(c1.nums) }], String(c1.ans)),
      makeCase('c2', 'Case 2', [{ name: 'nums', value: JSON.stringify(c2.nums) }], String(c2.ans)),
      makeCase('c3', 'Case 3', [{ name: 'nums', value: JSON.stringify(c3.nums) }], String(c3.ans)),
    ],
    hiddenTestCases: [
      makeCase('h1', 'Hidden 1', [{ name: 'nums', value: JSON.stringify(h1.nums) }], String(h1.ans)),
      makeCase('h2', 'Single Element', [{ name: 'nums', value: JSON.stringify(h2.nums) }], String(h2.ans)),
    ],
    starterCode: {
      python: `class Solution:\n    def singleNumber(self, nums: List[int]) -> int:\n        acc = 0\n        for x in nums:\n            acc ^= x\n        return acc`,
      javascript: `function singleNumber(nums) {\n  let acc = 0;\n  for (const x of nums) {\n    acc ^= x;\n  }\n  return acc;\n}`,
      typescript: `function singleNumber(nums: number[]): number {\n  let acc = 0;\n  for (const x of nums) {\n    acc ^= x;\n  }\n  return acc;\n}`,
      java: `class Solution {\n    public int singleNumber(int[] nums) {\n        int acc = 0;\n        for (int x : nums) {\n            acc ^= x;\n        }\n        return acc;\n    }\n}`,
      c: `int singleNumber(int* nums, int numsSize) {\n    int acc = 0;\n    for (int i = 0; i < numsSize; i++) {\n        acc ^= nums[i];\n    }\n    return acc;\n}`,
      cpp: `class Solution {\npublic:\n    int singleNumber(vector<int>& nums) {\n        int acc = 0;\n        for (int x : nums) {\n            acc ^= x;\n        }\n        return acc;\n    }\n};`,
    },
    defaultStdin: `${c1.nums.length}\n${c1.nums.join(' ')}`,
    consoleStarterCode: {
      python: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nnums = data[1:1 + data[0]]\nacc = 0\nfor x in nums:\n    acc ^= x\nprint(acc)`,
      javascript: `const tokens = readInput().trim().split(/\\s+/).map(Number);\nconst nums = tokens.slice(1, 1 + tokens[0]);\nlet acc = 0;\nfor (const x of nums) acc ^= x;\nconsole.log(acc);`,
      typescript: `const tokens: number[] = readInput().trim().split(/\\s+/).map(Number);\nconst nums = tokens.slice(1, 1 + tokens[0]);\nlet acc = 0;\nfor (const x of nums) acc ^= x;\nconsole.log(acc);`,
      java: `import java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        int n = sc.nextInt(), acc = 0;\n        for (int i = 0; i < n; i++) acc ^= sc.nextInt();\n        System.out.println(acc);\n    }\n}`,
      c: `#include <stdio.h>\nint main() {\n    int n, x, acc = 0;\n    if (scanf("%d", &n) != 1) return 0;\n    for (int i = 0; i < n; i++) { scanf("%d", &x); acc ^= x; }\n    printf("%d\\n", acc);\n    return 0;\n}`,
      cpp: `#include <iostream>\nusing namespace std;\nint main() {\n    int n, x, acc = 0;\n    if (!(cin >> n)) return 0;\n    for (int i = 0; i < n; i++) { cin >> x; acc ^= x; }\n    cout << acc << endl;\n    return 0;\n}`,
    },
    visualFocusHint: 'Watch `acc` XOR each element so matching pairs cancel to 0.',
  };
}

function buildCoinChangeHard(): GeneratedRandomProblem {
  const solve = (coins: number[], amount: number) => {
    const dp = new Array(amount + 1).fill(amount + 1);
    dp[0] = 0;
    for (let a = 1; a <= amount; a++) {
      for (const c of coins) {
        if (c <= a) dp[a] = Math.min(dp[a], 1 + dp[a - c]);
      }
    }
    return dp[amount] > amount ? -1 : dp[amount];
  };
  const gen = () => {
    const coins = [1, randInt(2, 4), randInt(5, 8)];
    const amount = randInt(9, 17);
    return { coins, amount, ans: solve(coins, amount) };
  };
  const c1 = gen();
  const c2 = { coins: [2, 5], amount: randInt(7, 13), ans: 0 };
  c2.ans = solve(c2.coins, c2.amount);
  const c3 = gen();
  const h1 = { coins: [3, 7], amount: 5, ans: -1 };
  const h2 = { coins: [1, 3, 4], amount: 6, ans: 2 };

  return {
    id: `rand-coin-dp-${Date.now().toString(36)}`,
    archetypeId: 'coin-change',
    seed: randInt(1000, 9999),
    title: 'Minimum Coin Change DP',
    topic: 'Dynamic Programming',
    difficulty: 'hard',
    description:
      'Given an array of distinct coin denominations `coins` and a total `amount`, return the fewest number of coins needed to make `amount`. Return `-1` if `amount` cannot be formed.',
    constraints: ['1 <= coins.length <= 12', '0 <= amount <= 2000', 'Infinite supply of each coin'],
    hints: [
      'Initialize dp[0..amount] = amount + 1, with dp[0] = 0.',
      'For each sub-amount a from 1..amount, take min(dp[a], 1 + dp[a - coin]).',
    ],
    methodName: 'minCoins',
    params: [
      { name: 'coins', pyType: 'List[int]', jsType: 'number[]' },
      { name: 'amount', pyType: 'int', jsType: 'number' },
    ],
    returnType: { py: 'int', js: 'number', ts: 'number', java: 'int', c: 'int', cpp: 'int' },
    testCases: [
      makeCase('c1', 'Case 1', [{ name: 'coins', value: JSON.stringify(c1.coins) }, { name: 'amount', value: String(c1.amount) }], String(c1.ans)),
      makeCase('c2', 'Case 2', [{ name: 'coins', value: JSON.stringify(c2.coins) }, { name: 'amount', value: String(c2.amount) }], String(c2.ans)),
      makeCase('c3', 'Case 3', [{ name: 'coins', value: JSON.stringify(c3.coins) }, { name: 'amount', value: String(c3.amount) }], String(c3.ans)),
    ],
    hiddenTestCases: [
      makeCase('h1', 'Impossible', [{ name: 'coins', value: JSON.stringify(h1.coins) }, { name: 'amount', value: String(h1.amount) }], '-1'),
      makeCase('h2', 'Greedy Trap', [{ name: 'coins', value: JSON.stringify(h2.coins) }, { name: 'amount', value: String(h2.amount) }], '2'),
    ],
    starterCode: {
      python: `class Solution:\n    def minCoins(self, coins: List[int], amount: int) -> int:\n        dp = [amount + 1] * (amount + 1)\n        dp[0] = 0\n        for a in range(1, amount + 1):\n            for c in coins:\n                if c <= a and 1 + dp[a - c] < dp[a]:\n                    dp[a] = 1 + dp[a - c]\n        return -1 if dp[amount] > amount else dp[amount]`,
      javascript: `function minCoins(coins, amount) {\n  const dp = new Array(amount + 1).fill(amount + 1);\n  dp[0] = 0;\n  for (let a = 1; a <= amount; a++) {\n    for (const c of coins) {\n      if (c <= a) dp[a] = Math.min(dp[a], 1 + dp[a - c]);\n    }\n  }\n  return dp[amount] > amount ? -1 : dp[amount];\n}`,
      typescript: `function minCoins(coins: number[], amount: number): number {\n  const dp: number[] = new Array(amount + 1).fill(amount + 1);\n  dp[0] = 0;\n  for (let a = 1; a <= amount; a++) {\n    for (const c of coins) {\n      if (c <= a) dp[a] = Math.min(dp[a], 1 + dp[a - c]);\n    }\n  }\n  return dp[amount] > amount ? -1 : dp[amount];\n}`,
      java: `class Solution {\n    public int minCoins(int[] coins, int amount) {\n        int[] dp = new int[amount + 1];\n        Arrays.fill(dp, amount + 1);\n        dp[0] = 0;\n        for (int a = 1; a <= amount; a++) {\n            for (int c : coins) {\n                if (c <= a) dp[a] = Math.min(dp[a], 1 + dp[a - c]);\n            }\n        }\n        return dp[amount] > amount ? -1 : dp[amount];\n    }\n}`,
      c: `int minCoins(int* coins, int coinsSize, int amount) {\n    int dp[2048];\n    for (int i = 0; i <= amount; i++) dp[i] = amount + 1;\n    dp[0] = 0;\n    for (int a = 1; a <= amount; a++) {\n        for (int i = 0; i < coinsSize; i++) {\n            int c = coins[i];\n            if (c <= a && 1 + dp[a - c] < dp[a]) dp[a] = 1 + dp[a - c];\n        }\n    }\n    return dp[amount] > amount ? -1 : dp[amount];\n}`,
      cpp: `class Solution {\npublic:\n    int minCoins(vector<int>& coins, int amount) {\n        vector<int> dp(amount + 1, amount + 1);\n        dp[0] = 0;\n        for (int a = 1; a <= amount; a++) {\n            for (int c : coins) {\n                if (c <= a) dp[a] = min(dp[a], 1 + dp[a - c]);\n            }\n        }\n        return dp[amount] > amount ? -1 : dp[amount];\n    }\n};`,
    },
    defaultStdin: `${c1.coins.length} ${c1.amount}\n${c1.coins.join(' ')}`,
    consoleStarterCode: {
      python: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn, amount = data[0], data[1]\ncoins = data[2:2 + n]\ndp = [amount + 1] * (amount + 1)\ndp[0] = 0\nfor a in range(1, amount + 1):\n    for c in coins:\n        if c <= a:\n            dp[a] = min(dp[a], 1 + dp[a - c])\nprint(-1 if dp[amount] > amount else dp[amount])`,
      javascript: `const tokens = readInput().trim().split(/\\s+/).map(Number);\nconst n = tokens[0], amount = tokens[1];\nconst coins = tokens.slice(2, 2 + n);\nconst dp = new Array(amount + 1).fill(amount + 1);\ndp[0] = 0;\nfor (let a = 1; a <= amount; a++) {\n  for (const c of coins) if (c <= a) dp[a] = Math.min(dp[a], 1 + dp[a - c]);\n}\nconsole.log(dp[amount] > amount ? -1 : dp[amount]);`,
      typescript: `const tokens: number[] = readInput().trim().split(/\\s+/).map(Number);\nconst n = tokens[0], amount = tokens[1];\nconst coins = tokens.slice(2, 2 + n);\nconst dp: number[] = new Array(amount + 1).fill(amount + 1);\ndp[0] = 0;\nfor (let a = 1; a <= amount; a++) {\n  for (const c of coins) if (c <= a) dp[a] = Math.min(dp[a], 1 + dp[a - c]);\n}\nconsole.log(dp[amount] > amount ? -1 : dp[amount]);`,
      java: `import java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        int n = sc.nextInt(), amount = sc.nextInt();\n        int[] coins = new int[n];\n        for (int i = 0; i < n; i++) coins[i] = sc.nextInt();\n        int[] dp = new int[amount + 1];\n        Arrays.fill(dp, amount + 1);\n        dp[0] = 0;\n        for (int a = 1; a <= amount; a++) {\n            for (int c : coins) if (c <= a) dp[a] = Math.min(dp[a], 1 + dp[a - c]);\n        }\n        System.out.println(dp[amount] > amount ? -1 : dp[amount]);\n    }\n}`,
      c: `#include <stdio.h>\nint main() {\n    int n, amount;\n    if (scanf("%d %d", &n, &amount) != 2) return 0;\n    int coins[64], dp[2048];\n    for (int i = 0; i < n; i++) scanf("%d", &coins[i]);\n    for (int i = 0; i <= amount; i++) dp[i] = amount + 1;\n    dp[0] = 0;\n    for (int a = 1; a <= amount; a++) {\n        for (int i = 0; i < n; i++) if (coins[i] <= a && 1 + dp[a - coins[i]] < dp[a]) dp[a] = 1 + dp[a - coins[i]];\n    }\n    printf("%d\\n", dp[amount] > amount ? -1 : dp[amount]);\n    return 0;\n}`,
      cpp: `#include <iostream>\n#include <vector>\n#include <algorithm>\nusing namespace std;\nint main() {\n    int n, amount;\n    if (!(cin >> n >> amount)) return 0;\n    vector<int> coins(n), dp(amount + 1, amount + 1);\n    for (int i = 0; i < n; i++) cin >> coins[i];\n    dp[0] = 0;\n    for (int a = 1; a <= amount; a++) {\n        for (int c : coins) if (c <= a) dp[a] = min(dp[a], 1 + dp[a - c]);\n    }\n    cout << (dp[amount] > amount ? -1 : dp[amount]) << endl;\n    return 0;\n}`,
    },
    visualFocusHint: 'Watch the `dp` array fill step-by-step from `dp[0]` up to `dp[amount]`.',
  };
}

const ARCHETYPES: Array<{
  topic: Exclude<RandomTopicFilter, 'All'>;
  difficulty: 'easy' | 'medium' | 'hard';
  build: () => GeneratedRandomProblem;
}> = [
  { topic: 'Arrays & Hashing', difficulty: 'easy', build: buildPairSum },
  { topic: 'Sliding Window', difficulty: 'easy', build: buildSlidingWindowSum },
  { topic: 'Two Pointers', difficulty: 'medium', build: buildTwoPointersSorted },
  { topic: 'Stack', difficulty: 'easy', build: buildValidBrackets },
  { topic: 'Binary Search', difficulty: 'easy', build: buildBinarySearchBound },
  { topic: 'Dynamic Programming', difficulty: 'medium', build: buildKadaneDP },
  { topic: 'Strings', difficulty: 'medium', build: buildUniqueWindowString },
  { topic: 'Math & Bitwise', difficulty: 'easy', build: buildSingleXorUnique },
  { topic: 'Dynamic Programming', difficulty: 'hard', build: buildCoinChangeHard },
];

export function generateRandomProblem(params?: {
  topic?: RandomTopicFilter;
  difficulty?: RandomDifficultyFilter;
  avoidArchetypeId?: string;
}): GeneratedRandomProblem {
  const topic = params?.topic || 'All';
  const difficulty = params?.difficulty || 'all';
  let pool = ARCHETYPES.filter((a) => {
    if (topic !== 'All' && a.topic !== topic) return false;
    if (difficulty !== 'all' && a.difficulty !== difficulty) return false;
    return true;
  });
  if (pool.length === 0) {
    pool = ARCHETYPES.filter((a) => (topic === 'All' ? true : a.topic === topic));
  }
  if (pool.length === 0) {
    pool = ARCHETYPES;
  }
  const distinctPool = pool.filter((a) => {
    const sample = a.build();
    return sample.archetypeId !== params?.avoidArchetypeId;
  });
  const chosenPool = distinctPool.length > 0 ? distinctPool : pool;
  const pick = chosenPool[Math.floor(Math.random() * chosenPool.length)];
  return pick.build();
}

export function createCustomFreestyleProblem(): GeneratedRandomProblem {
  return {
    id: `custom-freestyle-${Date.now().toString(36)}`,
    archetypeId: 'custom',
    seed: randInt(1000, 9999),
    title: 'Custom Freestyle Problem',
    topic: 'Arrays & Hashing',
    difficulty: 'medium',
    isCustom: true,
    description:
      'Write or paste your own campus OA / Codeforces / lab problem statement here, edit custom stdin or test cases, and debug or visualise line-by-line across all 6 languages.',
    constraints: ['Supports custom stdin + stdout in main() mode', 'Supports step-by-step live memory visualization'],
    hints: ['Switch between Console main() and Judge Function modes using the toolbar toggle.'],
    methodName: 'solve',
    params: [{ name: 'nums', pyType: 'List[int]', jsType: 'number[]' }],
    returnType: { py: 'int', js: 'number', ts: 'number', java: 'int', c: 'int', cpp: 'int' },
    testCases: [
      makeCase('c1', 'Case 1', [{ name: 'nums', value: '[3, 1, 4, 1, 5]' }], '14'),
    ],
    hiddenTestCases: [],
    starterCode: {
      python: `class Solution:\n    def solve(self, nums: List[int]) -> int:\n        total = 0\n        for i, x in enumerate(nums):\n            total += x\n        return total`,
      javascript: `function solve(nums) {\n  let total = 0;\n  for (let i = 0; i < nums.length; i++) {\n    total += nums[i];\n  }\n  return total;\n}`,
      typescript: `function solve(nums: number[]): number {\n  let total = 0;\n  for (let i = 0; i < nums.length; i++) {\n    total += nums[i];\n  }\n  return total;\n}`,
      java: `class Solution {\n    public int solve(int[] nums) {\n        int total = 0;\n        for (int i = 0; i < nums.length; i++) {\n            total += nums[i];\n        }\n        return total;\n    }\n}`,
      c: `int solve(int* nums, int numsSize) {\n    int total = 0;\n    for (int i = 0; i < numsSize; i++) {\n        total += nums[i];\n    }\n    return total;\n}`,
      cpp: `class Solution {\npublic:\n    int solve(vector<int>& nums) {\n        int total = 0;\n        for (int i = 0; i < (int)nums.size(); i++) {\n            total += nums[i];\n        }\n        return total;\n    }\n};`,
    },
    defaultStdin: '5\n3 1 4 1 5',
    consoleStarterCode: {
      python: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn = data[0]\nnums = data[1:1 + n]\ntotal = 0\nfor i, x in enumerate(nums):\n    total += x\nprint("Sum =", total)`,
      javascript: `const tokens = readInput().trim().split(/\\s+/).map(Number);\nconst nums = tokens.slice(1, 1 + tokens[0]);\nlet total = 0;\nfor (let i = 0; i < nums.length; i++) {\n  total += nums[i];\n}\nconsole.log("Sum =", total);`,
      typescript: `const tokens: number[] = readInput().trim().split(/\\s+/).map(Number);\nconst nums = tokens.slice(1, 1 + tokens[0]);\nlet total = 0;\nfor (let i = 0; i < nums.length; i++) {\n  total += nums[i];\n}\nconsole.log("Sum =", total);`,
      java: `import java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        int n = sc.nextInt();\n        int[] nums = new int[n];\n        int total = 0;\n        for (int i = 0; i < n; i++) {\n            nums[i] = sc.nextInt();\n            total += nums[i];\n        }\n        System.out.println("Sum = " + total);\n    }\n}`,
      c: `#include <stdio.h>\nint main() {\n    int n, x;\n    if (scanf("%d", &n) != 1) return 0;\n    int total = 0;\n    for (int i = 0; i < n; i++) {\n        scanf("%d", &x);\n        total += x;\n    }\n    printf("Sum = %d\\n", total);\n    return 0;\n}`,
      cpp: `#include <iostream>\n#include <vector>\nusing namespace std;\nint main() {\n    int n;\n    if (!(cin >> n)) return 0;\n    vector<int> nums(n);\n    int total = 0;\n    for (int i = 0; i < n; i++) {\n        cin >> nums[i];\n        total += nums[i];\n    }\n    cout << "Sum = " << total << endl;\n    return 0;\n}`,
    },
    visualFocusHint: 'Inspect variables, loops, and arrays in real time while stepping.',
  };
}

export type PlaygroundPresetId =
  | 'hello-world'
  | 'stdin-io'
  | 'array-visualiser'
  | 'recursion-stack'
  | 'blank';

export const PLAYGROUND_PRESETS: Array<{
  id: PlaygroundPresetId;
  label: string;
  tagline: string;
}> = [
  { id: 'hello-world', label: 'Hello World', tagline: 'Quick start output' },
  { id: 'stdin-io', label: 'Stdin I/O', tagline: 'Read custom input' },
  { id: 'array-visualiser', label: 'Array & Pointers', tagline: 'Live bar visualiser' },
  { id: 'recursion-stack', label: 'Recursion Stack', tagline: 'Call-stack frames' },
  { id: 'blank', label: 'Blank File', tagline: 'Empty scratchpad' },
];

export function createPlaygroundPreset(presetId: PlaygroundPresetId = 'hello-world'): GeneratedRandomProblem {
  const seed = randInt(1000, 9999);

  if (presetId === 'hello-world') {
    return {
      id: `playground-hello-${Date.now().toString(36)}`,
      archetypeId: 'playground-hello-world',
      seed,
      title: 'Hello World · Open Playground',
      topic: 'Arrays & Hashing',
      difficulty: 'easy',
      isCustom: true,
      description:
        'Open multi-language scratchpad (like LeetCode Playground). Write any freeform program, test ideas, paste random problems not in the list, or click Visualise / Debug to inspect lines and variables.',
      constraints: [
        'Runs full standalone main() / top-level scripts in Python, JS, TS, Java, C, and C++',
        'Supports custom Stdin input, gutter breakpoints, and live memory frames',
      ],
      hints: ['Click Visualise or Debug to step through line-by-line even on Hello World scripts.'],
      methodName: 'solve',
      params: [{ name: 'nums', pyType: 'List[int]', jsType: 'number[]' }],
      returnType: { py: 'str', js: 'string', ts: 'string', java: 'String', c: 'char*', cpp: 'string' },
      testCases: [makeCase('c1', 'Case 1', [{ name: 'nums', value: '[1, 2, 3]' }], '6')],
      hiddenTestCases: [],
      defaultStdin: 'PolyglotMesh',
      starterCode: {
        python: `class Solution:\n    def solve(self, nums: List[int]) -> int:\n        return sum(nums)`,
        javascript: `function solve(nums) {\n  return nums.reduce((a, b) => a + b, 0);\n}`,
        typescript: `function solve(nums: number[]): number {\n  return nums.reduce((a, b) => a + b, 0);\n}`,
        java: `class Solution {\n    public int solve(int[] nums) {\n        int sum = 0;\n        for (int x : nums) sum += x;\n        return sum;\n    }\n}`,
        c: `int solve(int* nums, int numsSize) {\n    int sum = 0;\n    for (int i = 0; i < numsSize; i++) sum += nums[i];\n    return sum;\n}`,
        cpp: `class Solution {\npublic:\n    int solve(vector<int>& nums) {\n        int sum = 0;\n        for (int x : nums) sum += x;\n        return sum;\n    }\n};`,
      },
      consoleStarterCode: {
        python: `greeting = "Hello, World!"\nprint(greeting)\n\nfor i in range(1, 4):\n    print(f"Step {i}: ready to code!")`,
        javascript: `const greeting = "Hello, World!";\nconsole.log(greeting);\n\nfor (let i = 1; i <= 3; i++) {\n  console.log("Step " + i + ": ready to code!");\n}`,
        typescript: `const greeting: string = "Hello, World!";\nconsole.log(greeting);\n\nfor (let i: number = 1; i <= 3; i++) {\n  console.log(\`Step \${i}: ready to code!\`);\n}`,
        java: `public class Main {\n    public static void main(String[] args) {\n        String greeting = "Hello, World!";\n        System.out.println(greeting);\n        for (int i = 1; i <= 3; i++) {\n            System.out.println("Step " + i + ": ready to code!");\n        }\n    }\n}`,
        c: `#include <stdio.h>\n\nint main() {\n    const char* greeting = "Hello, World!";\n    printf("%s\\n", greeting);\n    for (int i = 1; i <= 3; i++) {\n        printf("Step %d: ready to code!\\n", i);\n    }\n    return 0;\n}`,
        cpp: `#include <iostream>\n#include <string>\nusing namespace std;\n\nint main() {\n    string greeting = "Hello, World!";\n    cout << greeting << endl;\n    for (int i = 1; i <= 3; i++) {\n        cout << "Step " << i << ": ready to code!" << endl;\n    }\n    return 0;\n}`,
      },
      visualFocusHint: 'Watch `greeting` and loop counter `i` update on each step.',
    };
  }

  if (presetId === 'stdin-io') {
    const base = createCustomFreestyleProblem();
    return {
      ...base,
      id: `playground-stdin-${Date.now().toString(36)}`,
      archetypeId: 'playground-stdin-io',
      title: 'Custom Stdin I/O Scratchpad',
      description:
        'Paste custom input into Stdin on the left or bottom panel and read it using input(), readline(), Scanner, scanf, or cin.',
    };
  }

  if (presetId === 'array-visualiser') {
    return {
      id: `playground-array-${Date.now().toString(36)}`,
      archetypeId: 'playground-array-visualiser',
      seed,
      title: 'Array Scan & Pointer Visualiser',
      topic: 'Two Pointers',
      difficulty: 'easy',
      isCustom: true,
      description:
        'Experiment with sorting, two pointers, or linear scans. Click Visualise to see live numeric bars and pointer tags (`i`, `j`, `maxVal`) animate step-by-step.',
      constraints: ['Edit `arr` values or loop logic freely', 'Works across all 6 languages'],
      hints: ['Click Visualise in the top bar to watch `i` and `j` walk the array.'],
      methodName: 'solve',
      params: [{ name: 'nums', pyType: 'List[int]', jsType: 'number[]' }],
      returnType: { py: 'int', js: 'number', ts: 'number', java: 'int', c: 'int', cpp: 'int' },
      testCases: [makeCase('c1', 'Case 1', [{ name: 'nums', value: '[7, 2, 9, 4, 6, 1]' }], '9')],
      hiddenTestCases: [],
      defaultStdin: '6\n7 2 9 4 6 1',
      starterCode: {
        python: `class Solution:\n    def solve(self, nums: List[int]) -> int:\n        return max(nums)`,
        javascript: `function solve(nums) {\n  return Math.max(...nums);\n}`,
        typescript: `function solve(nums: number[]): number {\n  return Math.max(...nums);\n}`,
        java: `class Solution {\n    public int solve(int[] nums) {\n        int best = nums[0];\n        for (int x : nums) if (x > best) best = x;\n        return best;\n    }\n}`,
        c: `int solve(int* nums, int numsSize) {\n    int best = nums[0];\n    for (int i = 1; i < numsSize; i++) if (nums[i] > best) best = nums[i];\n    return best;\n}`,
        cpp: `class Solution {\npublic:\n    int solve(vector<int>& nums) {\n        int best = nums[0];\n        for (int x : nums) if (x > best) best = x;\n        return best;\n    }\n};`,
      },
      consoleStarterCode: {
        python: `arr = [7, 2, 9, 4, 6, 1]\nleft, right = 0, len(arr) - 1\nwhile left < right:\n    if arr[left] > arr[right]:\n        arr[left], arr[right] = arr[right], arr[left]\n    left += 1\n    right -= 1\nprint("Result:", arr)`,
        javascript: `const arr = [7, 2, 9, 4, 6, 1];\nlet left = 0, right = arr.length - 1;\nwhile (left < right) {\n  if (arr[left] > arr[right]) {\n    const tmp = arr[left];\n    arr[left] = arr[right];\n    arr[right] = tmp;\n  }\n  left++;\n  right--;\n}\nconsole.log("Result:", arr);`,
        typescript: `const arr: number[] = [7, 2, 9, 4, 6, 1];\nlet left: number = 0;\nlet right: number = arr.length - 1;\nwhile (left < right) {\n  if (arr[left] > arr[right]) {\n    const tmp: number = arr[left];\n    arr[left] = arr[right];\n    arr[right] = tmp;\n  }\n  left++;\n  right--;\n}\nconsole.log("Result:", arr);`,
        java: `import java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        int[] arr = {7, 2, 9, 4, 6, 1};\n        int left = 0, right = arr.length - 1;\n        while (left < right) {\n            if (arr[left] > arr[right]) {\n                int tmp = arr[left];\n                arr[left] = arr[right];\n                arr[right] = tmp;\n            }\n            left++;\n            right--;\n        }\n        System.out.println("Result: " + Arrays.toString(arr));\n    }\n}`,
        c: `#include <stdio.h>\nint main() {\n    int arr[] = {7, 2, 9, 4, 6, 1};\n    int n = 6;\n    int left = 0, right = n - 1;\n    while (left < right) {\n        if (arr[left] > arr[right]) {\n            int tmp = arr[left];\n            arr[left] = arr[right];\n            arr[right] = tmp;\n        }\n        left++;\n        right--;\n    }\n    for (int i = 0; i < n; i++) printf("%d ", arr[i]);\n    printf("\\n");\n    return 0;\n}`,
        cpp: `#include <iostream>\n#include <vector>\nusing namespace std;\nint main() {\n    vector<int> arr = {7, 2, 9, 4, 6, 1};\n    int left = 0, right = (int)arr.size() - 1;\n    while (left < right) {\n        if (arr[left] > arr[right]) {\n            int tmp = arr[left];\n            arr[left] = arr[right];\n            arr[right] = tmp;\n        }\n        left++;\n        right--;\n    }\n    for (int x : arr) cout << x << " ";\n    cout << endl;\n    return 0;\n}`,
      },
      visualFocusHint: 'Watch `arr` elements swap while `left` and `right` pointers move inward.',
    };
  }

  if (presetId === 'recursion-stack') {
    return {
      id: `playground-recursion-${Date.now().toString(36)}`,
      archetypeId: 'playground-recursion-stack',
      seed,
      title: 'Recursion & Call-Stack Demo',
      topic: 'Dynamic Programming',
      difficulty: 'easy',
      isCustom: true,
      description:
        'Test recursive helper functions and inspect how stack frames push, hold local parameters (`n`, `res`), and return step-by-step.',
      constraints: ['Try changing `n` or adding memoization'],
      hints: ['Use Step Trace or Visualise & Memory to watch recursion frames stack up.'],
      methodName: 'solve',
      params: [{ name: 'n', pyType: 'int', jsType: 'number' }],
      returnType: { py: 'int', js: 'number', ts: 'number', java: 'int', c: 'int', cpp: 'int' },
      testCases: [makeCase('c1', 'Case 1', [{ name: 'n', value: '5' }], '5')],
      hiddenTestCases: [],
      defaultStdin: '5',
      starterCode: {
        python: `class Solution:\n    def solve(self, n: int) -> int:\n        if n <= 1:\n            return n\n        return self.solve(n - 1) + self.solve(n - 2)`,
        javascript: `function solve(n) {\n  if (n <= 1) return n;\n  return solve(n - 1) + solve(n - 2);\n}`,
        typescript: `function solve(n: number): number {\n  if (n <= 1) return n;\n  return solve(n - 1) + solve(n - 2);\n}`,
        java: `class Solution {\n    public int solve(int n) {\n        if (n <= 1) return n;\n        return solve(n - 1) + solve(n - 2);\n    }\n}`,
        c: `int solve(int n) {\n    if (n <= 1) return n;\n    return solve(n - 1) + solve(n - 2);\n}`,
        cpp: `class Solution {\npublic:\n    int solve(int n) {\n        if (n <= 1) return n;\n        return solve(n - 1) + solve(n - 2);\n    }\n};`,
      },
      consoleStarterCode: {
        python: `def fib(n):\n    if n <= 1:\n        return n\n    left = fib(n - 1)\n    right = fib(n - 2)\n    return left + right\n\nans = fib(5)\nprint("fib(5) =", ans)`,
        javascript: `function fib(n) {\n  if (n <= 1) return n;\n  const left = fib(n - 1);\n  const right = fib(n - 2);\n  return left + right;\n}\n\nconst ans = fib(5);\nconsole.log("fib(5) =", ans);`,
        typescript: `function fib(n: number): number {\n  if (n <= 1) return n;\n  const left: number = fib(n - 1);\n  const right: number = fib(n - 2);\n  return left + right;\n}\n\nconst ans: number = fib(5);\nconsole.log("fib(5) =", ans);`,
        java: `public class Main {\n    static int fib(int n) {\n        if (n <= 1) return n;\n        int left = fib(n - 1);\n        int right = fib(n - 2);\n        return left + right;\n    }\n    public static void main(String[] args) {\n        int ans = fib(5);\n        System.out.println("fib(5) = " + ans);\n    }\n}`,
        c: `#include <stdio.h>\n\nint fib(int n) {\n    if (n <= 1) return n;\n    int left = fib(n - 1);\n    int right = fib(n - 2);\n    return left + right;\n}\n\nint main() {\n    int ans = fib(5);\n    printf("fib(5) = %d\\n", ans);\n    return 0;\n}`,
        cpp: `#include <iostream>\nusing namespace std;\n\nint fib(int n) {\n    if (n <= 1) return n;\n    int left = fib(n - 1);\n    int right = fib(n - 2);\n    return left + right;\n}\n\nint main() {\n    int ans = fib(5);\n    cout << "fib(5) = " << ans << endl;\n    return 0;\n}`,
      },
      visualFocusHint: 'Watch `fib(n)` push new frames onto the Call Stack panel.',
    };
  }

  // Blank Scratchpad
  return {
    id: `playground-blank-${Date.now().toString(36)}`,
    archetypeId: 'playground-blank',
    seed,
    title: 'Blank Playground File',
    topic: 'Arrays & Hashing',
    difficulty: 'easy',
    isCustom: true,
    description:
      'Clean blank scratchpad. Write any code from scratch or paste a random problem statement here to test, debug, and visualise.',
    constraints: ['Supports all 6 languages + optional stdin'],
    hints: ['Write your code on the right and click Run, Debug, or Visualise.'],
    methodName: 'solve',
    params: [{ name: 'nums', pyType: 'List[int]', jsType: 'number[]' }],
    returnType: { py: 'int', js: 'number', ts: 'number', java: 'int', c: 'int', cpp: 'int' },
    testCases: [makeCase('c1', 'Case 1', [{ name: 'nums', value: '[1, 2, 3]' }], '6')],
    hiddenTestCases: [],
    defaultStdin: '',
    starterCode: {
      python: `class Solution:\n    def solve(self, nums: List[int]) -> int:\n        pass`,
      javascript: `function solve(nums) {\n  // Write your solution here\n}`,
      typescript: `function solve(nums: number[]): number {\n  // Write your solution here\n  return 0;\n}`,
      java: `class Solution {\n    public int solve(int[] nums) {\n        return 0;\n    }\n}`,
      c: `int solve(int* nums, int numsSize) {\n    return 0;\n}`,
      cpp: `class Solution {\npublic:\n    int solve(vector<int>& nums) {\n        return 0;\n    }\n};`,
    },
    consoleStarterCode: {
      python: `# Write any Python code here\n`,
      javascript: `// Write any JavaScript code here\n`,
      typescript: `// Write any TypeScript code here\n`,
      java: `import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        // Write your Java code here\n    }\n}`,
      c: `#include <stdio.h>\n\nint main() {\n    // Write your C code here\n    return 0;\n}`,
      cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n    // Write your C++ code here\n    return 0;\n}`,
    },
    visualFocusHint: 'Add code and click Visualise or Debug to trace execution line by line.',
  };
}
