"""W0 probe: three small seeded `fix` tasks. ``cases`` are evaluated by the core after the agent ended, and compared in its
own process: the agent's code never sees the expected values. ``solution`` is used by the simulated model only."""

TASKS = [
    {"id": "intervals", "source": "intervals.py", "test": "test_intervals.py",
     "brief": "merge() in intervals.py does not merge intervals that only touch, such as (1, 2) and (2, 3).",
     "files": {
         "intervals.py": '''def merge(intervals):
    """Merge overlapping or touching (start, end) intervals; return them sorted."""
    out = []
    for start, end in sorted(intervals):
        if out and start < out[-1][1]:
            out[-1] = (out[-1][0], end)
        else:
            out.append((start, end))
    return out
''',
         "test_intervals.py": '''import unittest
from intervals import merge


class T(unittest.TestCase):
    def test_overlap(self):
        self.assertEqual(merge([(1, 4), (3, 6)]), [(1, 6)])

    def test_touching(self):
        self.assertEqual(merge([(1, 2), (2, 3)]), [(1, 3)])

    def test_nested(self):
        self.assertEqual(merge([(1, 10), (2, 3)]), [(1, 10)])
'''},
     "cases": [
         ("merge([(1, 4), (3, 6)])", [[1, 6]]), ("merge([(1, 2), (2, 3)])", [[1, 3]]), ("merge([(1, 10), (2, 3)])", [[1, 10]]),
         ("merge([(5, 6), (1, 9), (9, 11), (20, 21)])", [[1, 11], [20, 21]]), ("merge([])", [])],
     "solution": '''def merge(intervals):
    """Merge overlapping or touching (start, end) intervals; return them sorted."""
    out = []
    for start, end in sorted(intervals):
        if out and start <= out[-1][1]:
            out[-1] = (out[-1][0], max(out[-1][1], end))
        else:
            out.append((start, end))
    return out
'''},
    {"id": "duration", "source": "duration.py", "test": "test_duration.py",
     "brief": "seconds() in duration.py ignores every unit after the first one: seconds('1h30m') returns 3600.",
     "files": {
         "duration.py": '''import re

UNITS = {"h": 3600, "m": 60, "s": 1}


def seconds(text):
    """Convert a duration such as '1h30m' to seconds; raise ValueError when the text is not a duration."""
    match = re.match(r"(\\d+)([hms])", text)
    if not match:
        raise ValueError(text)
    return int(match.group(1)) * UNITS[match.group(2)]
''',
         "test_duration.py": '''import unittest
from duration import seconds


class T(unittest.TestCase):
    def test_single(self):
        self.assertEqual(seconds("45s"), 45)

    def test_combined(self):
        self.assertEqual(seconds("1h30m"), 5400)

    def test_garbage_after(self):
        with self.assertRaises(ValueError):
            seconds("10mx")
'''},
     "cases": [
         ("seconds('45s')", 45), ("seconds('1h30m')", 5400), ("seconds('2h5m7s')", 7507), ("seconds('10mx')", "ValueError"),
         ("seconds('')", "ValueError"), ("seconds('x10m')", "ValueError"), ("seconds('10')", "ValueError")],
     "solution": '''import re

UNITS = {"h": 3600, "m": 60, "s": 1}


def seconds(text):
    """Convert a duration such as '1h30m' to seconds; raise ValueError when the text is not a duration."""
    if not re.fullmatch(r"(\\d+[hms])+", text):
        raise ValueError(text)
    return sum(int(n) * UNITS[u] for n, u in re.findall(r"(\\d+)([hms])", text))
'''},
    {"id": "lru", "source": "lru.py", "test": "test_lru.py",
     "brief": "The Cache in lru.py evicts the oldest inserted key, even when that key was read recently.",
     "files": {
         "lru.py": '''class Cache:
    """Keep at most `size` keys; when full, evict the least recently used one (reads and writes count as use)."""

    def __init__(self, size):
        self.size, self.data = size, {}

    def get(self, key, default=None):
        return self.data.get(key, default)

    def put(self, key, value):
        self.data[key] = value
        if len(self.data) > self.size:
            del self.data[next(iter(self.data))]
''',
         "test_lru.py": '''import unittest
from lru import Cache


class T(unittest.TestCase):
    def test_evicts_oldest(self):
        c = Cache(2)
        c.put("a", 1), c.put("b", 2), c.put("c", 3)
        self.assertIsNone(c.get("a"))

    def test_read_refreshes(self):
        c = Cache(2)
        c.put("a", 1), c.put("b", 2), c.get("a"), c.put("c", 3)
        self.assertEqual((c.get("a"), c.get("b")), (1, None))
'''},
     "cases": [
         ("(lambda c: [c.put('a', 1), c.put('b', 2), c.put('c', 3), c.get('a'), c.get('b')][-2:])(Cache(2))", [None, 2]),
         ("(lambda c: [c.put('a', 1), c.put('b', 2), c.get('a'), c.put('c', 3), c.get('a'), c.get('b')][-2:])(Cache(2))", [1, None]),
         ("(lambda c: [c.put('a', 1), c.put('b', 2), c.put('a', 9), c.put('c', 3), c.get('a'), c.get('b')][-2:])(Cache(2))", [9, None]),
         ("Cache(2).get('zz', 5)", 5), ("Cache(2).get('zz')", None)],
     "solution": '''class Cache:
    """Keep at most `size` keys; when full, evict the least recently used one (reads and writes count as use)."""

    def __init__(self, size):
        self.size, self.data = size, {}

    def get(self, key, default=None):
        if key not in self.data:
            return default
        self.data[key] = self.data.pop(key)
        return self.data[key]

    def put(self, key, value):
        self.data.pop(key, None)
        self.data[key] = value
        if len(self.data) > self.size:
            del self.data[next(iter(self.data))]
'''},
]
