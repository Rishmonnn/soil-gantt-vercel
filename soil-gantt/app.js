const SS_PW = "soil-gantt-pw"; // password kept for this browser session only
const DAY = 864e5,
  td = Math.floor(Date.now() / DAY);
const mon = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const $ = (id) => document.getElementById(id),
  el = $("in"),
  dv = $("dv"),
  root = document.documentElement;
const label = {
    TODO: "TO DO",
    INPROGRESS: "IN PROGRESS",
    COMPLETE: "COMPLETE",
  },
  next = { TODO: "INPROGRESS", INPROGRESS: "COMPLETE", COMPLETE: "TODO" };
const esc = (s) =>
  s.replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
const iso = (d) => new Date(d * DAY).toISOString().slice(0, 10);
const fm = (d) => {
  const x = new Date(d * DAY);
  return x.getUTCDate() + " " + mon[x.getUTCMonth()];
};
let S,
  q = "",
  ORG = 0,
  N = 7,
  DW = 27,
  anchor = td,
  tt,
  H = [],
  F = [],
  typing = 0,
  view = "gantt",
  editor = false,
  saveT;
function seed() {
  const base = Math.floor(Date.UTC(2026, 10, 23) / DAY);
  let n = 1;
  const mk = (a) => {
    const s = base + a[1],
      e = base + a[2];
    return {
      id: n++,
      name: a[0],
      start: s,
      end: e,
      desc: a[3],
      status: e < td ? "COMPLETE" : s <= td ? "INPROGRESS" : "TODO",
    };
  };
  const T = [
    [
      "Planning",
      0,
      13,
      "Decide what the soil and compost assessor will measure and whether it is feasible.",
      [
        [
          "Identify problem and select beneficiary",
          0,
          3,
          "Find the soil and compost assessment problem and choose the farmers or composters who will benefit.",
        ],
        [
          "Define scope and objectives",
          4,
          6,
          "Parameters to measure, intended users and what is out of scope.",
        ],
        [
          "Feasibility study",
          7,
          10,
          "Sensor availability, accuracy needs, power options and cost.",
        ],
        [
          "Estimate budget and risks",
          11,
          13,
          "Component costs, sensor drift, waterproofing and field power.",
        ],
      ],
    ],
    [
      "Consent Letter Writing",
      10,
      18,
      "Written permission for sampling soil and compost on someone else's site.",
      [
        [
          "Identify who must consent",
          10,
          11,
          "Farm owners, compost site managers and any participants.",
        ],
        [
          "Draft consent letter",
          12,
          16,
          "Purpose, procedure, risks, data privacy and the right to withdraw.",
        ],
        [
          "Review with adviser",
          17,
          18,
          "Adviser checks the wording before the letter is used.",
        ],
      ],
    ],
    [
      "Requirements Analysis",
      14,
      31,
      "Capture what the device must do and how well.",
      [
        [
          "Gather needs from farmers and composters",
          14,
          20,
          "Interview and observe how soil and compost are assessed today.",
        ],
        [
          "Functional requirements",
          21,
          25,
          "Measure moisture, temperature, pH and nutrients, log readings, show compost maturity.",
        ],
        [
          "Non-functional requirements",
          26,
          29,
          "Battery life, waterproofing, accuracy and cost targets.",
        ],
        [
          "Requirements approval",
          30,
          31,
          "Adviser reviews and approves the requirements.",
        ],
      ],
    ],
    [
      "High-Level Design",
      28,
      41,
      "Decide the overall structure of the hardware and firmware.",
      [
        [
          "System architecture",
          28,
          32,
          "Block diagram: sensors, microcontroller, power, storage and display or wireless.",
        ],
        [
          "Select microcontroller and sensors",
          33,
          37,
          "Compare options against the requirements and budget.",
        ],
        [
          "Power and enclosure design",
          35,
          39,
          "Battery or solar supply and a sealed, probe-friendly enclosure.",
        ],
        [
          "High-level design review",
          40,
          41,
          "Review the design with the adviser.",
        ],
      ],
    ],
    [
      "Low-Level Design",
      38,
      53,
      "Detail how each part will be built. Finished before the P2 defense.",
      [
        [
          "Circuit schematic and PCB layout",
          38,
          45,
          "Schematic, signal conditioning and board layout.",
        ],
        [
          "Sensor interface and calibration",
          42,
          47,
          "How each sensor is read and calibrated.",
        ],
        [
          "Firmware module design",
          44,
          50,
          "Drivers, state machine and data logging.",
        ],
        [
          "Test plan",
          46,
          50,
          "Bench and field tests using known soil and compost samples.",
        ],
        ["Design approval", 52, 53, "Final sign-off on the design."],
      ],
    ],
    [
      "P2: Initial Concept Defense",
      56,
      62,
      "Syllabus Week 9. Planning and design must be approved before this.",
      [],
    ],
  ];
  const tasks = T.map((a) => {
    const t = mk(a);
    t.subs = a[4].map(mk);
    t.open = 1;
    return t;
  });
  return {
    title: "Soil and Compost Assessor: Planning and Design",
    filter: "all",
    sort: "manual",
    next: n,
    tasks,
  };
}
function norm(o) {
  o.collapsed = !!o.collapsed;
  o.range = o.range || "all";
  o.filter = o.filter || "all";
  o.sort = o.sort || "manual";
  o.next = o.next || 1000;
  o.tasks.forEach(sync);
  return o;
}
S = norm(seed());
const setStatus = (m) => {
  $("sv").textContent = m;
  $("mst").textContent = m;
};
function save() {
  if (!editor) return;
  setStatus("Saving…");
  clearTimeout(saveT);
  saveT = setTimeout(async () => {
    try {
      const r = await fetch("/api/data", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-admin-password": sessionStorage.getItem(SS_PW) || "",
        },
        body: JSON.stringify({ title: S.title, next: S.next, tasks: S.tasks }),
      });
      if (r.status === 401) {
        editor = false;
        sessionStorage.removeItem(SS_PW);
        applyMode();
        render();
        setStatus("Session expired. Sign in again to save.");
        return;
      }
      setStatus(r.ok ? "All changes saved" : "Could not save");
    } catch (e) {
      setStatus("Could not save");
    }
  }, 400);
}
const byId = (id) => S.tasks.find((t) => t.id == id);
const item = (r) => {
  const t = byId(r.dataset.id);
  return t && r.dataset.sid ? t.subs.find((s) => s.id == r.dataset.sid) : t;
};
function sync(t) {
  const s = (t.subs || []).map((x) => x.status);
  if (s.length)
    t.status = s.every((x) => x === "COMPLETE")
      ? "COMPLETE"
      : s.every((x) => x === "TODO")
        ? "TODO"
        : "INPROGRESS";
}
const snap = () => JSON.stringify({ title: S.title, tasks: S.tasks });
const upd = () => {
  $("undo").disabled = !H.length;
  $("redo").disabled = !F.length;
};
function rec(s = snap()) {
  H.push(s);
  if (H.length > 100) H.shift();
  F = [];
  upd();
}
function load(s) {
  const o = JSON.parse(s);
  S.title = o.title;
  S.tasks = o.tasks;
  ti.value = S.title;
  document.title = S.title;
  fit();
  save();
  render();
  upd();
}
function undo() {
  if (!editor || !H.length) return;
  F.push(snap());
  load(H.pop());
}
function redo() {
  if (!editor || !F.length) return;
  H.push(snap());
  load(F.pop());
}

const fitTa = (a) => {
  a.style.height = "auto";
  a.style.height = a.scrollHeight + "px";
};
const geom = (t) => {
  const s = Math.max(t.start, ORG),
    e = Math.min(t.end, ORG + N - 1);
  return e < s ? null : [(s - ORG) * DW, Math.max((e - s + 1) * DW - 4, 6)];
};
function shift(d) {
  if (S.range === "week") anchor += 7 * d;
  else {
    const A = new Date(anchor * DAY);
    anchor = Math.floor(
      Date.UTC(
        A.getUTCFullYear(),
        A.getUTCMonth() + d,
        Math.min(A.getUTCDate(), 28),
      ) / DAY,
    );
  }
  render();
}
function list() {
  const L = S.tasks.filter(
    (t) =>
      (S.filter === "all" || t.status === S.filter) &&
      t.name.toLowerCase().includes(q),
  );
  if (S.sort === "start") L.sort((a, b) => a.start - b.start);
  if (S.sort === "name") L.sort((a, b) => a.name.localeCompare(b.name));
  return L;
}
function rd(L) {
  const RO = editor ? "" : "readonly";
  const row = (t, pid, sub) =>
    `<div class="dr${sub ? " sub" : ""}" data-id="${pid}"${sub ? ` data-sid="${t.id}"` : ""}><div class="dn"><span class="sq ${t.status}"></span><input class="nm" value="${esc(t.name)}" aria-label="Task name" ${RO}>${sub ? "" : `<button class="sb ed" data-a="sub" title="Add subtask" aria-label="Add subtask">+</button>`}<button class="sb x ed" data-a="del" title="Delete" aria-label="Delete">×</button></div><div class="ds"><span class="st ${t.status}">${label[t.status]}</span></div><div class="dd">${fm(t.start)} - ${fm(t.end)}</div><textarea class="dx" rows="1" ${RO} placeholder="${editor ? "Add a description…" : ""}" aria-label="Description">${esc(t.desc || "")}</textarea></div>`;
  dv.innerHTML = `<div class="dr h"><div>Task</div><div>Status</div><div class="dd">Dates</div><div>Description</div></div>${L.map((t) => row(t, t.id) + (t.subs || []).map((s) => row(s, t.id, 1)).join("")).join("")}<div class="dr ed"><button class="addr" data-a="add">+ Add task</button></div>`;
  dv.querySelectorAll(".dx").forEach(fitTa);
}
function show(v) {
  view = v;
  $("sc").hidden = v !== "gantt";
  dv.hidden = v !== "desc";
  document
    .querySelectorAll("[data-v]")
    .forEach((b) => b.classList.toggle("on", b.dataset.v === v));
  document.querySelectorAll(".gv").forEach((b) => (b.hidden = v !== "gantt"));
  render();
}
function render() {
  const M = mob();
  document.body.classList.toggle("mg", M && mview === "gantt");
  if (M) {
    renderMobile();
    if (mview !== "gantt") return;
  }
  const RO = editor ? "" : "readonly",
    RD = editor ? "" : "disabled";
  const cl = S.collapsed ? " cl" : "";
  const lw = matchMedia("(max-width:760px)").matches
    ? 160
    : S.collapsed
      ? 228
      : 500;
  root.style.setProperty("--lw", lw + "px");
  const L = list();
  const MN = [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ],
    WD = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const dt = (x) => new Date(x * DAY),
    R = S.range,
    A = dt(anchor),
    aw = Math.max($("sc").clientWidth - lw - 2, 300);
  if (R === "month") {
    ORG = Math.floor(Date.UTC(A.getUTCFullYear(), A.getUTCMonth(), 1) / DAY);
    N =
      Math.round(Date.UTC(A.getUTCFullYear(), A.getUTCMonth() + 1, 1) / DAY) -
      ORG;
  } else if (R === "week") {
    ORG = anchor - ((A.getUTCDay() + 6) % 7);
    N = 7;
  } else {
    const lo = Math.min(td, ...S.tasks.map((t) => t.start)),
      hi = Math.max(td, ...S.tasks.map((t) => t.end));
    ORG = lo - ((dt(lo).getUTCDay() + 6) % 7);
    N = Math.ceil((hi - ORG + 1) / 7) * 7;
  }
  DW = R === "all" ? Math.max(aw / N, 4) : aw / N;
  const TW = N * DW;
  root.style.setProperty("--dw", (DW >= 18 ? DW : 7 * DW) + "px");
  $("nl").textContent =
    R === "week"
      ? `${fm(ORG)} - ${fm(ORG + 6)} ${A.getUTCFullYear()}`
      : R === "month"
        ? `${MN[A.getUTCMonth()]} ${A.getUTCFullYear()}`
        : "Complete timeline";
  document
    .querySelectorAll("[data-n]")
    .forEach((b) => (b.hidden = R === "all"));
  let w = "",
    d = "";
  const sp = (c, k, l) =>
    `<span ${c ? `class="${c}" ` : ""}style="width:${k * DW}px">${l}</span>`;
  for (let i = 0, k; i < N; i += k) {
    const m = dt(ORG + i),
      mo = m.getUTCMonth();
    if (R === "week") k = 7;
    else if (R === "month") k = N;
    else for (k = 0; i + k < N && dt(ORG + i + k).getUTCMonth() === mo; ) k++;
    w += sp(
      "",
      k,
      R === "week"
        ? `${fm(ORG)} - ${fm(ORG + 6)} ${m.getUTCFullYear()}`
        : k * DW >= 90
          ? `${MN[mo]} ${m.getUTCFullYear()}`
          : k * DW >= 30
            ? MN[mo].slice(0, 3)
            : "",
    );
  }
  if (DW >= 18)
    for (let i = 0; i < N; i++) {
      const x = dt(ORG + i),
        wk = (x.getUTCDay() + 6) % 7;
      d += sp(
        wk > 4 ? "we" : "",
        1,
        DW >= 60 ? `${WD[wk]} ${x.getUTCDate()}` : x.getUTCDate(),
      );
    }
  else
    for (let i = 0; i < N; i += 7)
      d += sp("", 7, 7 * DW >= 28 ? dt(ORG + i).getUTCDate() : "");
  const tx = (td - ORG) * DW + DW / 2,
    done = S.tasks.filter((t) => t.status === "COMPLETE").length;
  let h = `<div class="row head"><div class="l"><div class="c1">NAME</div><div class="c2${cl}">${S.collapsed ? '<button class="hb" data-c title="Expand columns" aria-label="Expand Status, Start Date and Due Date columns">▸</button>' : "Status"}</div><div class="c3${cl}">${S.collapsed ? "" : "Start Date"}</div><div class="c4${cl}">${S.collapsed ? "" : 'Due Date <button class="hb" data-c style="width:auto;margin-left:6px;padding:3px 8px" title="Collapse columns" aria-label="Collapse Status, Start Date and Due Date columns">◂</button>'}</div></div><div class="t hd" style="width:${TW}px;background-image:none"><div class="w">${w}</div><div class="d">${d}</div></div></div>
  <div class="row"><div class="l grp"><div class="c1">▾ <span>${esc(S.title)}<small>${done}/${S.tasks.length} complete</small></span></div></div><div class="t" style="width:${TW}px"><div class="prog"><i style="width:${Math.max(0, Math.min(tx, TW))}px"></i></div></div></div>`;
  const gr = (t, pid, sub) => {
    const g = geom(t),
      nm = esc(t.name);
    return `<div class="row${sub ? " sub" : ""}" data-id="${pid}"${sub ? ` data-sid="${t.id}"` : ""}><div class="l"><div class="c1">${sub ? "" : `<button class="tg" data-a="tg" aria-label="Toggle subtasks" style="visibility:${(t.subs || []).length ? "visible" : "hidden"}">${t.open ? "▾" : "▸"}</button>`}<span class="sq ${t.status}"></span><input class="nm" value="${nm}" aria-label="Task name" ${RO}><span class="act ed">${sub ? "" : `<button data-a="sub" title="Add subtask" aria-label="Add subtask">+</button>`}<button data-a="del" title="Delete task" aria-label="Delete task">×</button></span></div>
    <div class="c2${cl}">${S.collapsed ? "" : `<span class="st ${t.status}" data-a="st" title="Click to change status">${label[t.status]}</span>`}</div>
    <div class="c3${cl}">${S.collapsed ? "" : `<input type="date" data-f="start" value="${iso(t.start)}" aria-label="Start date" ${RD}>`}</div>
    <div class="c4${cl}">${S.collapsed ? "" : `<input type="date" data-f="end" value="${iso(t.end)}" aria-label="Due date" ${RD}>`}</div></div>
    <div class="t" style="width:${TW}px">${g ? `<div class="bk ${t.status}" style="left:${g[0]}px;width:${g[1]}px"><span class="hl"></span><span class="lb${g[0] + g[1] + t.name.length * 7 + 10 > TW && g[0] > t.name.length * 7 + 10 ? " lf" : ""}">${nm}</span><span class="hr"></span></div>` : ""}</div></div>`;
  };
  L.forEach((t) => {
    h += gr(t, t.id);
    if (t.open)
      (t.subs || []).forEach((s) => {
        h += gr(s, t.id, 1);
      });
  });
  h += `<div class="row ed"><div class="l"><div class="c1"><button class="addr" data-a="add">+ Add task</button></div></div><div class="t" style="width:${TW}px"></div></div>`;
  h += `${tx >= 0 && tx <= TW ? `<div class="today" style="left:calc(var(--lw) + ${tx}px)"><b>Today</b></div>` : ""}`;
  el.innerHTML = h;
  document
    .querySelectorAll("[data-r]")
    .forEach((b) => b.classList.toggle("on", b.dataset.r === R));
  if (view === "desc") rd(L);
}
function toast(msg) {
  const t = $("toast");
  t.innerHTML = msg + "<button>Undo</button>";
  t.hidden = false;
  t.querySelector("button").onclick = () => {
    undo();
    t.hidden = true;
  };
  clearTimeout(tt);
  tt = setTimeout(() => (t.hidden = true), 5000);
}
function add() {
  S.filter = "all";
  q = "";
  $("flt").value = "all";
  $("q").value = "";
  const last = S.tasks.reduce((m, t) => Math.max(m, t.end), td - 1);
  const t = {
    id: S.next++,
    name: "New task",
    start: last + 1,
    end: last + 3,
    status: "TODO",
  };
  rec();
  S.tasks.push(t);
  save();
  render();
  const i = (view === "desc" ? dv : el).querySelector(
    `[data-id="${t.id}"] .nm`,
  );
  i.scrollIntoView({ block: "nearest" });
  i.focus();
  i.select();
}
document.addEventListener("click", (e) => {
  const v = e.target.closest("[data-v]");
  if (v) {
    show(v.dataset.v);
    return;
  }
  const c = e.target.closest("[data-c]");
  if (c) {
    S.collapsed = !S.collapsed;
    save();
    render();
    return;
  }
  const rg = e.target.closest("[data-r]");
  if (rg) {
    S.range = rg.dataset.r;
    save();
    render();
    return;
  }
  const nv = e.target.closest("[data-n]");
  if (nv) {
    shift(+nv.dataset.n);
    return;
  }
  const b = e.target.closest("[data-a]");
  if (!b) return;
  const a = b.dataset.a,
    r = b.closest(".row,.dr"),
    t = r && item(r);
  if (a !== "tg" && !editor) return;
  if (a === "add") add();
  else if (a === "st") {
    rec();
    t.status = next[t.status];
    if (r.dataset.sid) sync(byId(r.dataset.id));
    else (t.subs || []).forEach((s) => (s.status = t.status));
    save();
    render();
  } else if (a === "tg") {
    t.open = !t.open;
    save();
    render();
  } else if (a === "sub") {
    rec();
    const s = {
      id: S.next++,
      name: "New subtask",
      start: t.start,
      end: Math.min(t.start + 1, t.end),
      status: "TODO",
    };
    (t.subs = t.subs || []).push(s);
    sync(t);
    t.open = 1;
    save();
    render();
    const i = (view === "desc" ? dv : el).querySelector(
      `[data-sid="${s.id}"] .nm`,
    );
    i.scrollIntoView({ block: "nearest" });
    i.focus();
    i.select();
  } else if (a === "del") {
    rec();
    const A = r.dataset.sid ? byId(r.dataset.id).subs : S.tasks;
    A.splice(A.indexOf(t), 1);
    if (r.dataset.sid) sync(byId(r.dataset.id));
    save();
    render();
    toast("Task deleted");
  }
});
el.addEventListener("input", (e) => {
  if (editor && e.target.classList.contains("nm")) {
    if (!typing) {
      rec();
      typing = 1;
    }
    item(e.target.closest(".row")).name = e.target.value;
    save();
  }
});
el.addEventListener("change", (e) => {
  if (!editor) return;
  const i = e.target,
    t = item(i.closest(".row"));
  if (i.dataset.f && i.value) {
    rec();
    t[i.dataset.f] = Math.round(Date.parse(i.value) / DAY);
    if (t.end < t.start) {
      i.dataset.f === "start" ? (t.end = t.start) : (t.start = t.end);
    }
    save();
    render();
  } else if (i.classList.contains("nm")) render();
});
el.addEventListener("pointerdown", (e) => {
  const b = e.target.closest(".bk");
  if (!b || !editor) return;
  const t = item(b.closest(".row")),
    x0 = e.clientX,
    s0 = t.start,
    e0 = t.end,
    pre = snap();
  const m = e.target.classList.contains("hl")
    ? "l"
    : e.target.classList.contains("hr")
      ? "r"
      : "m";
  let moved = 0;
  b.setPointerCapture(e.pointerId);
  e.preventDefault();
  const mv = (ev) => {
    const d = Math.round((ev.clientX - x0) / DW);
    if (d === moved) return;
    moved = d;
    if (m === "m") {
      t.start = s0 + d;
      t.end = e0 + d;
    } else if (m === "l") t.start = Math.min(s0 + d, e0);
    else t.end = Math.max(e0 + d, s0);
    const g = geom(t);
    b.style.display = g ? "" : "none";
    if (g) {
      b.style.left = g[0] + "px";
      b.style.width = g[1] + "px";
    }
  };
  const up = () => {
    b.removeEventListener("pointermove", mv);
    b.removeEventListener("pointerup", up);
    if (moved) {
      rec(pre);
      save();
      render();
    }
  };
  b.addEventListener("pointermove", mv);
  b.addEventListener("pointerup", up);
});
const ti = $("title"),
  fit = () => (ti.style.width = Math.max(8, ti.value.length + 2) + "ch");
ti.value = S.title;
document.title = S.title;
fit();
ti.addEventListener("input", () => {
  if (!editor) return;
  if (!typing) {
    rec();
    typing = 1;
  }
  S.title = ti.value.trim() || "Untitled Gantt Chart";
  document.title = S.title;
  fit();
  save();
});
ti.addEventListener("change", render);
ti.addEventListener("keydown", (e) => {
  if (e.key === "Enter") ti.blur();
});
$("q").addEventListener("input", (e) => {
  q = e.target.value.toLowerCase();
  render();
});
$("flt").value = S.filter;
$("srt").value = S.sort;
$("flt").addEventListener("change", (e) => {
  S.filter = e.target.value;
  save();
  render();
});
$("srt").addEventListener("change", (e) => {
  S.sort = e.target.value;
  save();
  render();
});
$("today").addEventListener("click", () => {
  anchor = td;
  render();
});
dv.addEventListener("input", (e) => {
  if (!editor) return;
  const a = e.target,
    t = item(a.closest(".dr"));
  if (!typing) {
    rec();
    typing = 1;
  }
  if (a.classList.contains("nm")) t.name = a.value;
  else {
    t.desc = a.value;
    fitTa(a);
  }
  save();
});
document.addEventListener("focusin", () => (typing = 0));
$("undo").onclick = undo;
$("redo").onclick = redo;
document.addEventListener("keydown", (e) => {
  if (!editor || !(e.ctrlKey || e.metaKey) || e.target.id === "q") return;
  const k = e.key.toLowerCase();
  if (k === "z" || k === "y") {
    e.preventDefault();
    (k === "y" || e.shiftKey ? redo : undo)();
  }
});
let wasMob = mob();
addEventListener("resize", () => {
  const m = mob();
  if (m !== wasMob) {
    wasMob = m;
    render();
  } else if (
    m
      ? mview === "gantt" && !document.activeElement.matches("input,textarea")
      : view === "gantt"
  )
    render();
});

/* ---------- mobile view (separate card layout for phones) ---------- */
function mob() {
  return matchMedia("(max-width:760px)").matches;
}
let mview = "cards";
const MX = new Set(),
  ML = { TODO: "To do", INPROGRESS: "In progress", COMPLETE: "Complete" },
  md = (d) =>
    new Date(d * DAY).toLocaleDateString("en", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }),
  mvEl = $("mob"),
  ml = $("ml");
function renderMobile() {
  const T = S.tasks,
    L = list(),
    done = T.filter((t) => t.status === "COMPLETE").length;
  const lo = Math.min(...T.map((t) => t.start)),
    hi = Math.max(...T.map((t) => t.end)),
    span = Math.max(hi - lo + 1, 1);
  const pc = (d) => (((d - lo) / span) * 100).toFixed(2);
  $("mt").textContent = S.title;
  $("mauth").textContent = editor ? "Log out" : "Edit";
  $("mpf").style.width = (T.length ? (done / T.length) * 100 : 0) + "%";
  $("mpl").textContent = `${done} of ${T.length} tasks complete`;
  document
    .querySelectorAll("[data-mf]")
    .forEach((b) => b.classList.toggle("on", b.dataset.mf === S.filter));
  document
    .querySelectorAll("[data-mv]")
    .forEach((b) => b.classList.toggle("on", b.dataset.mv === mview));
  if (mview === "gantt") return;
  const body = (t) => {
    const ed = editor,
      subs = t.subs || [];
    let h = '<div class="mbd">';
    if (ed)
      h += `<input class="mnm" value="${esc(t.name)}" aria-label="Task name">
      <div class="mseg">${["TODO", "INPROGRESS", "COMPLETE"].map((x) => `<button data-ms="${x}" class="${t.status === x ? "on" : ""}">${ML[x]}</button>`).join("")}</div>
      <div class="mdates"><label>Start<input type="date" data-f="start" value="${iso(t.start)}"></label><label>Due<input type="date" data-f="end" value="${iso(t.end)}"></label></div>
      <textarea class="mds" placeholder="Description">${esc(t.desc || "")}</textarea>`;
    else if (t.desc) h += `<p class="mdesc">${esc(t.desc)}</p>`;
    h += subs
      .map(
        (s) =>
          `<div class="msub" data-id="${t.id}" data-sid="${s.id}"><button class="mdot ${s.status}" data-mss aria-label="Change status" ${ed ? "" : "disabled"}></button>${ed ? `<input class="mnm" value="${esc(s.name)}" aria-label="Subtask name">` : `<div class="mtx"><span>${esc(s.name)}</span><small>${md(s.start)} – ${md(s.end)}</small></div>`}${ed ? '<button class="mx" data-mdel aria-label="Delete subtask">×</button>' : ""}</div>`,
      )
      .join("");
    if (ed)
      h +=
        '<div class="mact"><button data-msub>+ Subtask</button><button class="mx" data-mdel>Delete task</button></div>';
    return h + "</div>";
  };
  const card = (t) => {
    const subs = t.subs || [],
      sd = subs.filter((x) => x.status === "COMPLETE").length;
    return `<article class="mcard ${t.status}" data-id="${t.id}"><div class="mhd" data-mt><span class="mdot ${t.status}"></span><div class="mtx"><b>${esc(t.name)}</b><small>${md(t.start)} – ${md(t.end)}${subs.length ? ` · ${sd}/${subs.length} subtasks` : ""}</small></div><span class="mbadge ${t.status}">${ML[t.status]}</span></div>
    <div class="mtl"><i style="left:${pc(t.start)}%;width:${Math.max(((t.end - t.start + 1) / span) * 100, 2)}%"></i>${td >= lo && td <= hi ? `<u style="left:${pc(td)}%"></u>` : ""}</div>${MX.has(t.id) ? body(t) : ""}</article>`;
  };
  const top = ml.scrollTop;
  ml.innerHTML = L.length
    ? L.map(card).join("")
    : '<div class="mempty">No tasks match.</div>';
  ml.scrollTop = top;
  ml.querySelectorAll(".mds").forEach(fitTa);
}
function madd() {
  S.filter = "all";
  q = "";
  $("mq").value = "";
  const last = S.tasks.reduce((m, t) => Math.max(m, t.end), td - 1);
  const t = {
    id: S.next++,
    name: "New task",
    start: last + 1,
    end: last + 3,
    status: "TODO",
  };
  rec();
  S.tasks.push(t);
  MX.add(t.id);
  save();
  renderMobile();
  const i = ml.querySelector(`[data-id="${t.id}"] .mnm`);
  if (i) {
    i.scrollIntoView({ block: "center" });
    i.focus();
    i.select();
  }
}
mvEl.addEventListener("click", (e) => {
  const g = (s) => e.target.closest(s);
  if (g("#mauth")) {
    $("auth").click();
    return;
  }
  const tv = g("[data-mv]");
  if (tv) {
    mview = tv.dataset.mv;
    render();
    return;
  }
  const fc = g("[data-mf]");
  if (fc) {
    S.filter = fc.dataset.mf;
    renderMobile();
    return;
  }
  if (g("#mfab")) {
    if (editor) madd();
    return;
  }
  const hd = g("[data-mt]");
  if (hd) {
    const id = +hd.closest("[data-id]").dataset.id;
    MX.has(id) ? MX.delete(id) : MX.add(id);
    renderMobile();
    return;
  }
  if (!editor) return;
  const r = g("[data-id]");
  if (!r) return;
  const t = item(r),
    p = byId(r.dataset.id);
  if (g("[data-ms]")) {
    rec();
    t.status = g("[data-ms]").dataset.ms;
    (t.subs || []).forEach((s) => (s.status = t.status));
    save();
    renderMobile();
  } else if (g("[data-mss]")) {
    rec();
    t.status = next[t.status];
    sync(p);
    save();
    renderMobile();
  } else if (g("[data-msub]")) {
    rec();
    const s = {
      id: S.next++,
      name: "New subtask",
      start: t.start,
      end: Math.min(t.start + 1, t.end),
      status: "TODO",
    };
    (t.subs = t.subs || []).push(s);
    sync(t);
    save();
    renderMobile();
    const i = ml.querySelector(`[data-sid="${s.id}"] .mnm`);
    if (i) {
      i.focus();
      i.select();
    }
  } else if (g("[data-mdel]")) {
    rec();
    const A = r.dataset.sid ? p.subs : S.tasks;
    A.splice(A.indexOf(t), 1);
    if (r.dataset.sid) sync(p);
    save();
    renderMobile();
    toast("Deleted");
  }
});
mvEl.addEventListener("input", (e) => {
  const a = e.target;
  if (a.id === "mq") {
    q = a.value.toLowerCase();
    renderMobile();
    return;
  }
  if (!editor || !(a.classList.contains("mnm") || a.classList.contains("mds")))
    return;
  const r = a.closest("[data-id]"),
    t = item(r);
  if (!typing) {
    rec();
    typing = 1;
  }
  if (a.classList.contains("mds")) {
    t.desc = a.value;
    fitTa(a);
  } else {
    t.name = a.value;
    const b = r.querySelector(".mhd b");
    if (b && !r.dataset.sid) b.textContent = a.value;
  }
  save();
});
mvEl.addEventListener("change", (e) => {
  const i = e.target;
  if (!editor || !i.dataset.f || !i.value) return;
  const t = item(i.closest("[data-id]"));
  rec();
  t[i.dataset.f] = Math.round(Date.parse(i.value) / DAY);
  if (t.end < t.start) {
    i.dataset.f === "start" ? (t.end = t.start) : (t.start = t.end);
  }
  save();
  renderMobile();
});

/* ---------- viewers can never type into the chart ---------- */
document.addEventListener("beforeinput", (e) => {
  if (
    !editor &&
    e.target.matches("input,textarea") &&
    !e.target.matches("#pw,#q,#mq")
  )
    e.preventDefault();
});
document.addEventListener("focusin", (e) => {
  if (!editor && e.target.matches("input[readonly],textarea[readonly]"))
    e.target.blur();
});

/* ---------- access mode and sign-in ---------- */
function applyMode() {
  document.body.classList.toggle("editor", editor);
  $("auth").textContent = editor ? "Log out" : "Edit";
  ti.readOnly = !editor;
  setStatus(editor ? "Editing mode" : "");
}
async function getData() {
  let d = null;
  try {
    const r = await fetch("/api/data", { cache: "no-store" });
    if (r.ok) d = await r.json();
  } catch (e) {}
  if (!d) {
    try {
      const r = await fetch("data.json", { cache: "no-store" });
      if (r.ok) d = await r.json();
    } catch (e) {}
  }
  if (d && Array.isArray(d.tasks)) S = norm({ ...d, tasks: d.tasks });
}
async function init() {
  await getData();
  const pw0 = sessionStorage.getItem(SS_PW);
  if (pw0) {
    try {
      editor = (
        await fetch("/api/data?auth=1", {
          headers: { "x-admin-password": pw0 },
        })
      ).ok;
    } catch (e) {}
  }
  ti.value = S.title;
  document.title = S.title;
  fit();
  $("flt").value = S.filter;
  $("srt").value = S.sort;
  applyMode();
  render();
  upd();
}
const dlg = $("dlg"),
  pw = $("pw"),
  er = $("er");
$("auth").onclick = () => {
  if (editor) {
    sessionStorage.removeItem(SS_PW);
    editor = false;
    H = [];
    F = [];
    applyMode();
    render();
    upd();
    return;
  }
  er.textContent = "";
  pw.value = "";
  dlg.showModal();
  pw.focus();
};
$("cx").onclick = () => dlg.close();
$("lf").addEventListener("submit", async (e) => {
  e.preventDefault();
  er.textContent = "";
  try {
    const r = await fetch("/api/data?auth=1", {
      headers: { "x-admin-password": pw.value },
    });
    if (r.ok) {
      sessionStorage.setItem(SS_PW, pw.value);
      editor = true;
      H = [];
      F = [];
      await getData();
      dlg.close();
      ti.value = S.title;
      document.title = S.title;
      fit();
      applyMode();
      render();
      upd();
    } else er.textContent = "Incorrect password.";
  } catch (x) {
    er.textContent = "Could not reach the server.";
  }
  pw.value = "";
});
/* ---------- publish: export / import data.json ---------- */
$("exp").onclick = () => {
  if (!editor) return;
  const blob = new Blob(
    [JSON.stringify({ title: S.title, next: S.next, tasks: S.tasks }, null, 2)],
    { type: "application/json" },
  );
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "data.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  setStatus("Backup downloaded");
};
$("imp").onclick = () => $("impf").click();
$("impf").addEventListener("change", async (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (!f || !editor) return;
  try {
    const d = JSON.parse(await f.text());
    if (!d || !Array.isArray(d.tasks)) throw 0;
    rec();
    S = norm({ ...d, tasks: d.tasks });
    ti.value = S.title;
    document.title = S.title;
    fit();
    save();
    render();
    upd();
  } catch (x) {
    setStatus("That file is not a valid data.json");
  }
});
init();
