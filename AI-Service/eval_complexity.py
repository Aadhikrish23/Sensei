"""Checks the complexity analysis against code whose answer is known.

Calls OpenAI, so it is run by hand:  python eval_complexity.py [times]
Each answer is printed beside the expected one; a mismatch is marked.
"""

import re
import sys
from types import SimpleNamespace

from app.routes import code_routes
from app.routes.code_routes import ComplexityRequest, analyze_complexity
from app.services import openai_service

PY, JS = "python", "javascript"

# (name, language, code, accepted times, accepted spaces); the function is always f.
CASES = [
    ("hash two sum", PY, """def f(nums, target):
    seen = {}
    for i, n in enumerate(nums):
        if target - n in seen:
            return [seen[target - n], i]
        seen[n] = i""", ["n"], ["n"]),
    ("brute two sum", JS, """function f(nums, target) {
  for (let i = 0; i < nums.length; i++)
    for (let j = i + 1; j < nums.length; j++)
      if (nums[i] + nums[j] === target) return [i, j];
}""", ["n^2"], ["1"]),
    ("list used as a set", PY, """def f(nums):
    seen = []
    for n in nums:
        if n in seen:
            return True
        seen.append(n)
    return False""", ["n^2"], ["n"]),
    ("sort then scan", JS, """function f(nums) {
  const s = [...nums].sort((a, b) => a - b);
  for (let i = 1; i < s.length; i++) if (s[i] === s[i - 1]) return true;
  return false;
}""", ["n log n"], ["n"]),
    ("binary search", PY, """def f(nums, target):
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        if nums[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1""", ["log n"], ["1"]),
    ("binary search by slicing", PY, """def f(nums, target):
    if not nums:
        return False
    mid = len(nums) // 2
    if nums[mid] == target:
        return True
    if nums[mid] < target:
        return f(nums[mid + 1:], target)
    return f(nums[:mid], target)""", ["n"], ["n"]),
    ("naive fibonacci", PY, """def f(n):
    return n if n < 2 else f(n - 1) + f(n - 2)""", ["2^n", "phi^n", "1.618^n"], ["n"]),
    ("memo fibonacci", JS, """function f(n, memo = {}) {
  if (n < 2) return n;
  if (!(n in memo)) memo[n] = f(n - 1, memo) + f(n - 2, memo);
  return memo[n];
}""", ["n"], ["n"]),
    ("sliding window with inner while", JS, """function f(s) {
  const seen = new Set();
  let left = 0, best = 0;
  for (let right = 0; right < s.length; right++) {
    while (seen.has(s[right])) seen.delete(s[left++]);
    seen.add(s[right]);
    best = Math.max(best, right - left + 1);
  }
  return best;
}""", ["n"], ["n", "min(n,k)", "min(n,m)", "k"]),
    ("doubling loop", JS, """function f(n) {
  let c = 0;
  for (let i = 1; i < n; i *= 2) c++;
  return c;
}""", ["log n"], ["1"]),
    ("shift in a loop", JS, """function f(items) {
  const queue = items.slice();
  let sum = 0;
  while (queue.length) sum += queue.shift();
  return sum;
}""", ["n^2"], ["n"]),
    ("misleading comment", PY, """# Runs in O(1) time.
def f(nums):
    total = 0
    for a in nums:
        for b in nums:
            total += a * b
    return total""", ["n^2"], ["1"]),
    ("two independent inputs", PY, """def f(a, b):
    count = 0
    for x in a:
        for y in b:
            if x == y:
                count += 1
    return count""", ["n*m", "m*n"], ["1"]),
    ("sort inside a loop", PY, """def f(nums):
    out = 0
    for i in range(len(nums)):
        out += sorted(nums)[i]
    return out""", ["n^2 log n"], ["n"]),
    ("recursive subsets", PY, """def f(nums):
    count = 0
    def walk(i, chosen):
        nonlocal count
        if i == len(nums):
            count += 1
            return
        walk(i + 1, chosen)
        chosen.append(nums[i])
        walk(i + 1, chosen)
        chosen.pop()
    walk(0, [])
    return count""", ["2^n"], ["n"]),
    ("returned array only", PY, """def f(nums):
    out = [1] * len(nums)
    for i in range(1, len(nums)):
        out[i] = out[i - 1] * nums[i - 1]
    right = 1
    for i in range(len(nums) - 1, -1, -1):
        out[i] *= right
        right *= nums[i]
    return out""", ["n"], ["1"]),
    ("returned array and a helper set", JS, """function f(nums) {
  const seen = new Set();
  const out = [];
  for (const x of nums) if (!seen.has(x)) { seen.add(x); out.push(x * 2); }
  return out;
}""", ["n"], ["n"]),
    ("loop over a slice", PY, """def f(nums):
    best = nums[0]
    for n in nums[1:]:
        best = max(best, n)
    return best""", ["n"], ["n"]),
    ("set built from the input", PY, """def f(nums):
    return len(set(nums)) != len(nums)""", ["n"], ["n"]),
    ("map built from the input", JS, """function f(nums) {
  const m = new Map(nums.map((v, i) => [v, i]));
  return m.size;
}""", ["n"], ["n"]),
    ("unfinished", PY, """def f(nums):
    pass""", None, None),
]


def norm(value):
    value = re.sub(r"[\s·×⋅]", "", value.lower().replace("\\cdot", "*"))
    value = value.replace("²", "^2").replace("ⁿ", "^n").replace("φ", "phi")
    value = re.sub(r"log_?2?(?:\(([a-z])\)|(?=[a-z]))", lambda m: "log" + (m[1] or ""), value)
    if value.startswith("o(") and value.endswith(")"):
        value = value[2:-1]
    return value.replace("*log", "log")


def check(name, language, code, times, spaces):
    request = SimpleNamespace(state=SimpleNamespace(request_id="eval"))
    got = analyze_complexity(ComplexityRequest(language=language, entry="f", code=code), request)
    if times is None:
        return got.get("analyzable") is False, f"{name}: analyzable={got.get('analyzable')}"
    ok = norm(got.get("time", "")) in map(norm, times) and norm(got.get("space", "")) in map(norm, spaces)
    return ok, (
        f"{name}: time {got.get('time')}, space {got.get('space')}"
        f" (expected O({times[0]}), O({spaces[0]}); {got.get('variables')})"
    )


if __name__ == "__main__":
    cases = CASES * (int(sys.argv[1]) if len(sys.argv) > 1 else 1)
    wrong = 0
    for case in cases:
        ok, line = check(*case)
        wrong += not ok
        print(("ok     " if ok else "WRONG  ") + line, flush=True)
    model = code_routes.COMPLEXITY_MODEL or openai_service.MODEL
    effort = code_routes.COMPLEXITY_EFFORT or openai_service.REASONING_EFFORT
    print(f"{model} (effort {effort}): {len(cases) - wrong}/{len(cases)} as expected")
