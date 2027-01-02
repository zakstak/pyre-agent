"""Checks for the internal visual style: dark only, readable, no green, and complete."""

import colorsys
import hashlib
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
STYLE = ROOT / "skills/internal-visual-style"
REPORT = ROOT / "packages/session-resources"

TEXT_ROLES = (
    "text-heading",
    "text-primary",
    "text-secondary",
    "text-faint",
    "accent",
    "status-success",
    "status-warning",
    "status-danger",
)
CODE_ROLES = (
    "code-text",
    "code-comment",
    "code-keyword",
    "code-function",
    "code-type",
    "code-string",
)
# What the old style was made of. Nothing may bring it back.
RETIRED = re.compile(
    r"light-dark\(|prefers-color-scheme|data-palette|data-theme|theme-toggle|--pyre-|--palette-|theme\.js"
)


def _rgba(color: str) -> tuple[float, ...]:
    digits = color.removeprefix("#")
    channels = tuple(int(digits[i : i + 2], 16) / 255 for i in range(0, len(digits), 2))
    return channels if len(channels) == 4 else (*channels, 1.0)


def _over(top: tuple[float, ...], under: tuple[float, ...]) -> tuple[float, ...]:
    alpha = top[3]
    return (*(t * alpha + u * (1 - alpha) for t, u in zip(top[:3], under[:3])), 1.0)


def _luminance(color: tuple[float, ...]) -> float:
    linear = [
        c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in color[:3]
    ]
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]


def _contrast(one: tuple[float, ...], two: tuple[float, ...]) -> float:
    high, low = sorted((_luminance(one), _luminance(two)), reverse=True)
    return (high + 0.05) / (low + 0.05)


def _is_green(color: tuple[float, ...]) -> bool:
    hue, lightness, saturation = colorsys.rgb_to_hls(*color[:3])
    return 75 < hue * 360 < 170 and saturation > 0.15 and 0.08 < lightness < 0.95


class InternalVisualStyleTests(unittest.TestCase):
    def setUp(self):
        self.tokens = (STYLE / "assets/tokens.css").read_text()
        self.components = (STYLE / "assets/components.css").read_text()
        base = self.tokens.split("@media", 1)[0]
        self.values = dict(re.findall(r"(--[\w-]+):\s*([^;]+);", base))

    def color(self, role: str) -> tuple[float, ...]:
        value = self.values[f"--{role}"]
        while match := re.fullmatch(r"var\((--[\w-]+)\)", value):
            value = self.values[match.group(1)]
        return _rgba(value)

    def test_text_is_readable_on_the_page_and_on_code(self):
        page, code = self.color("bg-page"), self.color("bg-code")
        for role in TEXT_ROLES:
            for name, surface in (("page", page), ("code", code)):
                with self.subTest(role=role, surface=name):
                    self.assertGreaterEqual(_contrast(self.color(role), surface), 4.5)
        surfaces = {"code": code}
        for change in ("diff-added", "diff-removed"):
            surfaces[change] = _over(self.color(change), code)
        for name, surface in surfaces.items():
            for role in ("code-text", "status-success", "status-danger"):
                with self.subTest(role=role, surface=name):
                    self.assertGreaterEqual(_contrast(self.color(role), surface), 4.5)
        for role in CODE_ROLES:
            with self.subTest(role=role):
                self.assertGreaterEqual(_contrast(self.color(role), code), 4.5)
        chip = _over(self.color("bg-chip"), page)
        self.assertGreaterEqual(_contrast(self.color("text-heading"), chip), 4.5)
        button = _contrast(self.color("on-accent"), self.color("accent"))
        self.assertGreaterEqual(button, 4.5)

    def test_nothing_is_green(self):
        self.assertTrue(_is_green(_rgba("#34c08a")))
        for path in (
            STYLE / "assets/tokens.css",
            STYLE / "assets/components.css",
            STYLE / "assets/reference.html",
            REPORT / "assets/report.css",
        ):
            for color in re.findall(r"#[0-9a-fA-F]{6}\b", path.read_text()):
                with self.subTest(file=path.name, color=color):
                    self.assertFalse(_is_green(_rgba(color)))

    def test_it_is_dark_only_with_no_palettes(self):
        self.assertIn("color-scheme: dark;", self.tokens)
        paths = [p for p in STYLE.rglob("*") if p.suffix in {".css", ".html", ".js"}]
        paths += [
            REPORT / "assets/report.css",
            REPORT / "assets/report.js",
            REPORT / "templates/report.html",
        ]
        for path in paths:
            with self.subTest(file=path.name):
                self.assertIsNone(RETIRED.search(path.read_text()))

    def test_statuses_are_words_not_symbols(self):
        symbols = re.compile("[!×✓✔✕✖✗✘⚠●■\\U0001f300-\\U0001faff]")
        sheets = [STYLE / "assets/components.css", REPORT / "assets/report.css"]
        for path in sheets:
            for content in re.findall(r'content:[^;]*"([^"]*)"', path.read_text()):
                with self.subTest(file=path.name, content=content):
                    self.assertIsNone(symbols.search(content))
        page = (STYLE / "assets/reference.html").read_text()
        words = re.findall(r'class="status[^"]*">([^<]*)<', page)
        self.assertGreater(len(words), 2)
        for word in words:
            self.assertRegex(word, r"^[A-Z][a-z ]+$")

    def test_every_variable_in_use_is_defined(self):
        defined = set(re.findall(r"(--[\w-]+):", self.tokens + self.components))
        for path in (
            STYLE / "assets/components.css",
            STYLE / "assets/tailwind.css",
            STYLE / "assets/reference.html",
            REPORT / "assets/report.css",
        ):
            text = path.read_text()
            # `var(--x, fallback)` may be undefined; the report's markup sets a few inline.
            used = set(re.findall(r"var\((--[\w-]+)\)", text))
            local = set(re.findall(r"(--[\w-]+):", text))
            inline = {"--k", "--v", "--p"} if path.name == "report.css" else set()
            with self.subTest(file=path.name):
                self.assertEqual(used - defined - local - inline, set())

    def test_the_section_list_repeats_the_headings(self):
        page = (STYLE / "assets/reference.html").read_text()

        def words(markup: str) -> str:
            return " ".join(re.sub(r"<[^>]*>", "", markup).split())

        nav = page.split('<nav class="toc"', 1)[1].split("</nav>", 1)[0]
        listed = dict(
            re.findall(r'<a\s[^>]*?href="#(\w+)"\s*>(.*?)</a\s*>', nav, re.DOTALL)
        )
        headings = dict(
            re.findall(r'<section id="(\w+)">\s*<h2>(.*?)</h2>', page, re.DOTALL)
        )
        self.assertGreater(len(headings), 2)
        self.assertEqual(
            {k: words(v) for k, v in listed.items()},
            {k: words(v) for k, v in headings.items()},
        )

    def test_font_files_and_notices_match_the_guide(self):
        guide = (STYLE / "references/BRAND.md").read_text()
        for name in ("atkinson-hyperlegible-next", "atkinson-hyperlegible-mono"):
            data = (STYLE / f"assets/fonts/{name}.ttf").read_bytes()
            self.assertIn(hashlib.sha256(data).hexdigest(), guide)
        for name in ("OFL.txt", "atkinson-hyperlegible-mono-OFL.txt"):
            notice = (STYLE / "assets/fonts" / name).read_text()
            self.assertIn("SIL OPEN FONT LICENSE", notice)


if __name__ == "__main__":
    unittest.main()
