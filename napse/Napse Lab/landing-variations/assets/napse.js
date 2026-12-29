/* NAPSE landing kit — reveal on scroll, tabs de cenário, cards expansíveis */
(function () {
  // Reveal
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => e.isIntersecting && e.target.classList.add("in")),
    { threshold: 0.12 }
  );
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

  // Cards de mês expansíveis (roadmap)
  document.querySelectorAll(".mes").forEach((m) =>
    m.addEventListener("click", () => m.classList.toggle("open"))
  );

  // Tabs de cenário: elementos com data-scn alternam conteúdo via data-c / data-e / data-a
  const tabs = document.querySelectorAll(".tab[data-scn]");
  function applyScenario(key) {
    tabs.forEach((t) => t.classList.toggle("active", t.dataset.scn === key));
    document.querySelectorAll("[data-c]").forEach((el) => {
      const map = { c: el.dataset.c, e: el.dataset.e, a: el.dataset.a };
      if (map[key] !== undefined) el.textContent = map[key];
    });
    document.querySelectorAll("[data-show]").forEach((el) => {
      el.style.display = el.dataset.show.split(",").includes(key) ? "" : "none";
    });
  }
  tabs.forEach((t) => t.addEventListener("click", () => applyScenario(t.dataset.scn)));
  if (tabs.length) applyScenario("e"); // default: equilibrado

  // Calculadora simples (landing studio)
  const calc = document.getElementById("calc");
  if (calc) {
    const upd = () => {
      const h = +document.getElementById("c-horas").value;
      const v = +document.getElementById("c-valor").value;
      const custo = Math.round(h * 4.33 * v);
      document.getElementById("c-horas-l").textContent = h + " h/semana";
      document.getElementById("c-valor-l").textContent = "R$ " + v + "/h";
      document.getElementById("c-out").textContent = "R$ " + custo.toLocaleString("pt-BR") + "/mês";
    };
    calc.querySelectorAll("input").forEach((i) => i.addEventListener("input", upd));
    upd();
  }
})();
