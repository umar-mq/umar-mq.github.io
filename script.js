// [bracketed] words are the phrases that connect to the three parts, in order.
const PROBLEMS = [
  {
    shape: "enquiries",
    text: "We answer [the same questions] [day and night] and still [lose good leads].",
    parts: [
      ["Knowledge base", "Holds your real answers, taken from your own documents."],
      ["AI assistant", "Replies on your website and passes hard cases to a person."],
      ["CRM", "Records each enquiry with an owner and a next step."],
    ],
    result: "Every enquiry gets an answer, and someone to follow it up.",
  },
  {
    shape: "data",
    text: "We [read order emails], [retype each one] and [update three spreadsheets].",
    parts: [
      ["Inbox reader", "Picks out orders and attachments as they arrive."],
      ["Data extraction", "Pulls the details out and flags anything that looks wrong."],
      ["One shared record", "Updates Odoo or your database once, for everyone."],
    ],
    result: "Orders enter themselves. Your team checks only the odd ones.",
  },
  {
    shape: "files",
    text: "AI must [read our files], [know our terms] and [never leave the building].",
    parts: [
      ["Private search", "Finds the right passage in your documents and cites it."],
      ["Finetuned model", "Trained on your examples, so it speaks your language."],
      ["Your own server", "Runs the whole system on hardware you control."],
    ],
    result: "Staff ask in plain words, and nothing is sent outside.",
  },
  {
    shape: "software",
    text: "Our [old system] does half the job, and [one person] [knows how it works].",
    parts: [
      ["Data migration", "Moves your records across and checks they match."],
      ["New web app", "Built around your process, with a login for each person."],
      ["Handover notes", "Explains how it runs, so no one person holds the keys."],
    ],
    result: "The whole team can use it, and any developer can maintain it.",
  },
];

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const stage = $("#stage");
const wires = $(".wires");
const tabs = $$('[role="tab"]');

// 3D block sculptures. Without WebGL the canvases are removed and the page works as normal.
function blocks(id, names, options) {
  const canvas = $(id);
  try {
    const scene = Blocks.mount(canvas, names, { calm: calm.matches, ...options });
    scene.build(names[0], true);
    return scene;
  } catch {
    canvas.remove();
    return null;
  }
}
const hero = blocks("#blocks", PROBLEMS.map((p) => p.shape), { yaw: -0.5 });

// The closing question mark turns into a tick when a contact option is pointed at.
let ask = null;
new IntersectionObserver((entries, self) => {
  if (!entries.some((e) => e.isIntersecting)) return;
  self.disconnect();
  ask = blocks("#ask", ["ask", "done"], { yaw: -0.4, rubble: 18 });
}, { rootMargin: "100px" }).observe($("#ask"));
$$(".contact a, .contact button").forEach((el) => {
  for (const type of ["pointerenter", "focus"]) el.addEventListener(type, () => ask?.build("done"));
  for (const type of ["pointerleave", "blur"]) el.addEventListener(type, () => ask?.build("ask"));
});

function svg(tag, attrs) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const k in attrs) el.setAttribute(k, attrs[k]);
  wires.append(el);
  return el;
}

// Vertical, across, vertical, with rounded corners.
function route(x1, y1, x2, y2) {
  const dx = x2 - x1;
  if (Math.abs(dx) < 2) return `M${x1} ${y1}V${y2}`;
  const mid = (y1 + y2) / 2;
  const r = Math.min(10, Math.abs(dx) / 2, (y2 - y1) / 2);
  const s = Math.sign(dx);
  return `M${x1} ${y1}V${mid - r}Q${x1} ${mid} ${x1 + s * r} ${mid}H${x2 - s * r}Q${x2} ${mid} ${x2} ${mid + r}V${y2}`;
}

function drawWires(animate) {
  wires.replaceChildren();
  if (getComputedStyle(wires).display === "none") return;
  const o = stage.getBoundingClientRect();
  const box = (el) => {
    const b = el.getBoundingClientRect();
    return { x: b.left - o.left + b.width / 2, top: b.top - o.top, bottom: b.bottom - o.top, w: b.width };
  };
  const from = $$(".problem mark").map(box);
  const parts = $$(".part").map(box);
  const out = box($(".result"));
  const reach = out.w / 2 - 28;
  const ends = parts.map((p) => out.x + Math.max(-reach, Math.min(reach, p.x - out.x)));
  // A phrase almost above its part gets a straight wire instead of a tiny kink.
  from.forEach((f, i) => { if (Math.abs(f.x - parts[i].x) < 28) f.x = parts[i].x; });
  const lines = [
    ...parts.map((p, i) => ({ a: [from[i].x, from[i].bottom], b: [p.x, p.top], delay: i * 110 })),
    ...parts.map((p, i) => ({ a: [p.x, p.bottom], b: [ends[i], out.top], delay: 620 + i * 110 })),
  ];
  const paths = lines.map((l) => ({ ...l, el: svg("path", { d: route(...l.a, ...l.b) }) }));
  for (const l of lines) {
    svg("circle", { class: "port", cx: l.a[0], cy: l.a[1], r: 5 });
    svg("circle", { class: "port", cx: l.b[0], cy: l.b[1], r: 5 });
  }
  if (!animate || calm.matches) return;
  for (const { el, delay } of paths) {
    const len = el.getTotalLength();
    el.style.strokeDasharray = len;
    el.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: 520, delay, easing: "cubic-bezier(.16,1,.3,1)", fill: "backwards" })
      .finished.then(() => (el.style.strokeDasharray = "none"), () => {});
    const dot = svg("circle", { class: "pulse", r: 7 });
    dot.style.offsetPath = `path("${el.getAttribute("d")}")`;
    dot.animate(
      [{ offsetDistance: "0%", opacity: 1 }, { offsetDistance: "100%", opacity: 1 }],
      { duration: 700, delay: 1250 + (delay >= 620 ? 700 : 0), easing: "cubic-bezier(.65,0,.35,1)" }
    );
  }
}

function show(i, focus) {
  const p = PROBLEMS[i];
  tabs.forEach((t, n) => {
    t.setAttribute("aria-selected", n === i);
    t.tabIndex = n === i ? 0 : -1;
  });
  if (focus) tabs[i].focus();
  stage.setAttribute("aria-labelledby", `tab-${i}`);
  const phrases = [];
  $(".problem").replaceChildren(
    ...p.text.split(/(\[.+?\])/).filter(Boolean).map((bit) => {
      if (bit[0] !== "[") return bit;
      const m = document.createElement("mark");
      m.textContent = bit.slice(1, -1);
      phrases.push(m.textContent);
      return m;
    })
  );
  $$(".parts li").forEach((li, n) => {
    $(".from", li).textContent = phrases[n];
    $("h2", li).textContent = p.parts[n][0];
    $("p", li).textContent = p.parts[n][1];
  });
  $(".result").textContent = p.result;
  drawWires(true);
  hero?.build(p.shape);
}

tabs.forEach((t, i) => {
  t.addEventListener("click", () => show(i));
  t.addEventListener("keydown", (e) => {
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    show((to + tabs.length) % tabs.length, true);
  });
});

document.fonts.ready.then(() => {
  drawWires(true);
  let width = stage.offsetWidth;
  new ResizeObserver(() => {
    if (stage.offsetWidth === width) return;
    width = stage.offsetWidth;
    drawWires(false);
  }).observe(stage);
});

// Private AI: own hardware or cloud
const PLACES = {
  own: ["Suits confidential files, steady heavy use and work that has to run offline.", "Your team, your documents and the AI model all sit inside your building"],
  cloud: ["Suits a quick start, lighter use and tasks that need the very largest models. I build these too.", "Your team and documents are inside your building, and requests travel out to an AI model on the internet"],
};
$$(".switch button").forEach((b) =>
  b.addEventListener("click", () => {
    const place = b.dataset.place;
    $$(".switch button").forEach((x) => x.setAttribute("aria-pressed", x === b));
    $(".plan").dataset.place = place;
    $(".place-note").textContent = PLACES[place][0];
    $(".plan").setAttribute("aria-label", PLACES[place][1]);
  })
);

// Contact
$("#copy").addEventListener("click", async () => {
  const say = $(".copied");
  try {
    await navigator.clipboard.writeText("umar.mq04@gmail.com");
    say.textContent = "Address copied";
  } catch {
    say.textContent = "Couldn’t copy. Select the address above instead.";
  }
  setTimeout(() => (say.textContent = ""), 4000);
});

// Small-screen menu closes after a choice, on Escape, or on an outside tap
const menu = $(".menu");
menu.addEventListener("click", (e) => e.target.closest("a") && (menu.open = false));
document.addEventListener("click", (e) => !menu.contains(e.target) && (menu.open = false));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && menu.open) {
    menu.open = false;
    $("summary", menu).focus();
  }
});

// Certificates: a 3D deck. Click, drag, swipe, use the arrows or tab through it.
const deck = $(".cert-list");
const cards = $$("li", deck);
const certNow = $(".cert-now");
const steps = $$(".cert-step");
let front = -1;
let dragged = false;

function bring(i) {
  i = Math.max(0, Math.min(cards.length - 1, i));
  if (i === front) return;
  front = i;
  cards.forEach((li, n) => {
    const d = n - i;
    li.classList.toggle("now", d === 0);
    for (const [k, v] of Object.entries({ "--n": n, "--d": d, "--a": Math.abs(d), "--s": Math.sign(d), "--rx": "0deg", "--ry": "0deg" })) li.style.setProperty(k, v);
  });
  const { field, issuer, action } = cards[i].dataset;
  $(".certs").style.setProperty("--field", field);
  $("h3", certNow).textContent = $("span", cards[i]).textContent;
  $("p", certNow).textContent = issuer;
  Object.assign($("a", certNow), { href: $("a", cards[i]).href, textContent: action });
  steps[0].disabled = i === 0;
  steps[1].disabled = i === cards.length - 1;
}

deck.classList.add("deck");
$(".cert-bar").hidden = false;
bring(2);
steps.forEach((b) => b.addEventListener("click", () => bring(front + Number(b.dataset.step))));
cards.forEach((li, i) => {
  const link = $("a", li);
  link.addEventListener("click", (e) => {
    if (dragged || i !== front) e.preventDefault();
    if (!dragged) bring(i);
  });
  link.addEventListener("focus", () => link.matches(":focus-visible") && bring(i));
  link.addEventListener("dragstart", (e) => e.preventDefault());
  if (calm.matches) return;
  li.addEventListener("pointermove", (e) => {
    if (i !== front || e.pointerType !== "mouse") return;
    const r = deck.getBoundingClientRect();
    li.style.setProperty("--ry", `${((e.clientX - r.left) / r.width - 0.5) * 34}deg`);
    li.style.setProperty("--rx", `${((e.clientY - r.top) / r.height - 0.5) * -14}deg`);
  });
  li.addEventListener("pointerleave", () => {
    li.style.setProperty("--ry", "0deg");
    li.style.setProperty("--rx", "0deg");
  });
});
deck.addEventListener("pointerdown", (down) => {
  if (down.button) return;
  const from = front;
  const stepWidth = cards[0].offsetWidth * 0.34;
  dragged = false;
  const move = (e) => {
    const dx = e.clientX - down.clientX;
    if (Math.abs(dx) > 8) {
      dragged = true;
      deck.classList.add("dragging");
    }
    if (dragged) bring(from - Math.round(dx / stepWidth));
  };
  const stop = () => {
    removeEventListener("pointermove", move);
    removeEventListener("pointerup", stop);
    removeEventListener("pointercancel", stop);
    deck.classList.remove("dragging");
  };
  addEventListener("pointermove", move);
  addEventListener("pointerup", stop);
  addEventListener("pointercancel", stop);
});
// Dealt out from a stack the first time it scrolls into view
if (!calm.matches) {
  deck.classList.add("stacked");
  new IntersectionObserver((entries, self) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    self.disconnect();
    deck.classList.remove("stacked");
  }, { threshold: 0.45 }).observe(deck);
}

// The client screenshot leans towards the pointer
const device = $(".device");
if (!calm.matches && matchMedia("(hover: hover)").matches) {
  device.addEventListener("pointermove", (e) => {
    const r = device.getBoundingClientRect();
    device.style.setProperty("--ry", `${((e.clientX - r.left) / r.width - 0.5) * 12}deg`);
    device.style.setProperty("--rx", `${((e.clientY - r.top) / r.height - 0.5) * -8}deg`);
  });
  device.addEventListener("pointerleave", () => {
    device.style.setProperty("--ry", "0deg");
    device.style.setProperty("--rx", "0deg");
  });
}
if (calm.matches) $(".plan").pauseAnimations();
