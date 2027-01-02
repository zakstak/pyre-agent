// Optional. Marks the section being read in the .toc list, and folds the list when it sits above the text.
// Without this script the list stays open and its links still work.
(() => {
  const list = document.querySelector(".toc details");
  if (!list) return;
  const narrow = matchMedia("(max-width: 1160px)");
  const fold = () => {
    list.open = !narrow.matches;
  };
  narrow.addEventListener("change", fold);
  fold();

  const links = [...list.querySelectorAll('a[href^="#"]')];
  const sections = links.map((link) =>
    document.getElementById(link.hash.slice(1)),
  );
  const mark = () => {
    let current = 0;
    sections.forEach((section, i) => {
      if (section && section.getBoundingClientRect().top < innerHeight * 0.35)
        current = i;
    });
    const end =
      scrollY > 0 &&
      innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
    if (end) current = links.length - 1;
    links.forEach((link, i) => {
      if (i === current) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  };
  addEventListener("scroll", mark, { passive: true });
  addEventListener("resize", mark);
  mark();
})();
