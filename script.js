
// Timetable data
// Entries with course names are included.
// Unlabelled slots are not guessed.

const schedule = {
  mon: [
    { start:"09:50", end:"10:40", slot:"D1", course:"Linear Algebra and Dynamical System", type:"Theory" },
    { start:"10:45", end:"11:35", slot:"TB1", course:"Technical English Communication", type:"Theory" },
    { start:"11:40", end:"13:20", slot:"L5 + L6", course:"Problem Solving Using Java", type:"Lab" },
    { start:"14:00", end:"14:50", slot:"A2", course:"Biochemistry", type:"Theory" }
  ],

  tue: [
    { start:"08:00", end:"08:50", slot:"B1", course:"Technical English Communication", type:"Theory" },
    { start:"10:45", end:"11:35", slot:"TC1", course:"Microbiology", type:"Theory" },
    { start:"11:40", end:"13:20", slot:"L11 + L12", course:"Problem Solving Using Java", type:"Lab" },
    { start:"15:50", end:"16:40", slot:"E2", course:"Physics for Biologist", type:"Theory" }
  ],

  wed: [
    { start:"08:00", end:"08:50", slot:"C1", course:"Microbiology", type:"Theory" },
    { start:"10:45", end:"11:35", slot:"TD1", course:"Linear Algebra and Dynamical System", type:"Theory" },
    { start:"14:55", end:"15:45", slot:"A2", course:"Biochemistry", type:"Theory" }
  ],

  thu: [
    { start:"08:00", end:"08:50", slot:"D1", course:"Linear Algebra and Dynamical System", type:"Theory" },
    { start:"08:55", end:"09:45", slot:"B1", course:"Technical English Communication", type:"Theory" },
    { start:"09:50", end:"11:30", slot:"L21 + L22", course:"Biochemistry", type:"Lab" },
    { start:"11:40", end:"13:20", slot:"L23 + L24", course:"Technical English Communication", type:"Lab" },
    { start:"14:00", end:"15:40", slot:"L49 + L50", course:"Microbiology", type:"Lab" },
    { start:"16:45", end:"17:35", slot:"TE2", course:"Physics for Biologist", type:"Theory" }
  ],

  fri: [
    { start:"08:55", end:"09:45", slot:"C1", course:"Microbiology", type:"Theory" },
    { start:"09:50", end:"11:30", slot:"L27 + L28", course:"Physics for Biologist", type:"Lab" },
    { start:"11:40", end:"12:30", slot:"TDD1", course:"Linear Algebra and Dynamical System", type:"Theory" },
    { start:"14:00", end:"14:50", slot:"E2", course:"Physics for Biologist", type:"Theory" },
    { start:"15:50", end:"16:40", slot:"TA2", course:"Biochemistry", type:"Theory" }
  ]
};

const dayNames = {
  mon:"Monday",
  tue:"Tuesday",
  wed:"Wednesday",
  thu:"Thursday",
  fri:"Friday",
  sat:"Saturday",
  sun:"Sunday"
};

const $ = id => document.getElementById(id);

let selectedDay = "mon";
let freeSelectedDay = "mon";
let currentPage = "timetable";

// Detect current day
function localDayKey() {
  return ["sun","mon","tue","wed","thu","fri","sat"][new Date().getDay()];
}

// Convert time into minutes
function minutes(time) {
  const [h,m] = time.split(":").map(Number);
  return h*60+m;
}

// Convert 24-hour time to 12-hour format
function formatTime(time) {
  const [h,m] = time.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour = h % 12 || 12;

  return `${hour}:${String(m).padStart(2,"0")} ${suffix}`;
}

// Calculate duration
function durationText(start,end) {
  const total = minutes(end)-minutes(start);
  const h = Math.floor(total/60);
  const m = total%60;

  if (h && m) return `${h} hr ${m} min`;
  if (h) return `${h} hr`;

  return `${m} min`;
}

// Saturday timetable selection
function getEffectiveDay(day, forFree=false) {
  if (day !== "sat") return day;

  const select = $(forFree ? "freeSaturdayTemplate" : "saturdayTemplate");

  return select.value || "mon";
}

// Get classes for selected day
function getClasses(day, forFree=false) {
  if (day === "sun") return [];

  const sourceDay = getEffectiveDay(day,forFree);

  return [...(schedule[sourceDay] || [])]
    .sort((a,b)=>minutes(a.start)-minutes(b.start));
}

// Classroom storage key
function classroomKey(day,item,forFree=false) {
  const satTag = day === "sat"
    ? "sat-" + getEffectiveDay(day,forFree)
    : day;

  return `classroom:${satTag}:${item.slot}:${item.course}`;
}

// Read saved classroom
function readClassroom(day,item,forFree=false) {
  return localStorage.getItem(
    classroomKey(day,item,forFree)
  ) || "";
}

// Save classroom
function saveClassroom(day,item,value,forFree=false) {
  localStorage.setItem(
    classroomKey(day,item,forFree),
    value
  );
}

// Change selected day
function setSelectedDay(day) {
  selectedDay = day;
  renderTimetable();
}

// Highlight selected day
function renderDayButtons(containerId, activeDay) {
  const container = $(containerId);

  container.querySelectorAll("button[data-day]").forEach(btn => {
    const day = btn.dataset.day;

    btn.classList.toggle("active",day===activeDay);
    btn.classList.toggle("today",day===localDayKey());

    btn.setAttribute(
      "aria-pressed",
      day===activeDay ? "true" : "false"
    );
  });
}

// Display timetable
function renderTimetable() {
  const isSunday = selectedDay === "sun";

  $("selectedDayTitle").textContent = dayNames[selectedDay];

  $("todayChip").classList.toggle(
    "hidden",
    selectedDay !== localDayKey()
  );

  $("dayPicker").classList.toggle("hidden",isSunday);

  $("saturdayControl").classList.toggle(
    "hidden",
    selectedDay !== "sat"
  );

  $("holidayMessage").classList.toggle("hidden",!isSunday);
  $("classList").classList.toggle("hidden",isSunday);
  $("daySummary").classList.toggle("hidden",isSunday);
  $("saveNote").classList.toggle("hidden",isSunday);

  renderDayButtons("dayPicker",selectedDay);

  if (isSunday) {
    $("daySummary").innerHTML = "";
    $("classList").innerHTML = "";
    return;
  }

  const classes = getClasses(selectedDay);

  const theoryCount = classes.filter(
    x=>x.type==="Theory"
  ).length;

  const labCount = classes.filter(
    x=>x.type==="Lab"
  ).length;

  $("daySummary").innerHTML = `
    <span class="summary-pill">
      <strong>${classes.length}</strong> classes
    </span>

    <span class="summary-pill">
      <strong>${theoryCount}</strong> theory
    </span>

    <span class="summary-pill">
      <strong>${labCount}</strong> labs
    </span>
  `;

  if (!classes.length) {
    $("classList").innerHTML = `
      <div class="no-free">
        No course entries are listed for this day.
      </div>
    `;
    return;
  }

  $("classList").innerHTML = classes.map((item,index)=>`
    <article class="class-card">

      <div class="card-top">
        <span class="class-time">
          ${formatTime(item.start)} – ${formatTime(item.end)}
        </span>

        <span class="slot-badge">${item.slot}</span>
      </div>

      <span class="type-label">
        ${item.type}${item.type==="Lab" ? " session" : " class"}
      </span>

      <h3>${item.course}</h3>

      <div class="classroom-row">

        <label for="room-${index}">
          ${item.type==="Lab" ? "Lab room" : "Classroom"}
        </label>

        <input
          class="classroom-input"
          id="room-${index}"
          type="text"
          autocomplete="off"
          placeholder="Add room number"
          value="${escapeHtml(readClassroom(selectedDay,item))}"
          data-class-index="${index}"
        >

      </div>
    </article>
  `).join("");

  // Automatically save classroom changes
  $("classList")
    .querySelectorAll(".classroom-input")
    .forEach(input=>{

      input.addEventListener("input",()=>{

        const item = classes[
          Number(input.dataset.classIndex)
        ];

        saveClassroom(
          selectedDay,
          item,
          input.value
        );

      });

    });
}

// Escape HTML special characters
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, ch => ({
    "&":"&amp;",
    "<":"&lt;",
    ">":"&gt;",
    '"':"&quot;",
    "'":"&#39;"
  }[ch]));
}

// Find free periods
function findFreeGaps(classes) {

  const startOfDay = 8*60;
  const endOfDay = 17*60+35;

  const lunchStart = 13*60+25;
  const lunchEnd = 14*60;

  const occupied = classes
    .map(x=>[minutes(x.start),minutes(x.end)])
    .sort((a,b)=>a[0]-b[0]);

  // Lunch is excluded
  const segments = [
    [startOfDay,lunchStart],
    [lunchEnd,endOfDay]
  ];

  const gaps = [];

  for (const [segStart,segEnd] of segments) {

    let cursor = segStart;

    for (const [a,b] of occupied) {

      if (b<=segStart || a>=segEnd) continue;

      const clippedA = Math.max(a,segStart);
      const clippedB = Math.min(b,segEnd);

      if (clippedA>cursor) {
        gaps.push([cursor,clippedA]);
      }

      cursor = Math.max(cursor,clippedB);
    }

    if (cursor<segEnd) {
      gaps.push([cursor,segEnd]);
    }
  }

  return gaps.filter(([a,b])=>b-a>=10);
}

// Convert minutes back to time
function timeFromMinutes(value) {
  return `${String(Math.floor(value/60)).padStart(2,"0")}:${String(value%60).padStart(2,"0")}`;
}

// Display free periods
function renderFreePeriods() {

  const day = freeSelectedDay;

  $("freeSaturdayControl").classList.toggle(
    "hidden",
    day!=="sat"
  );

  $("freeDayPicker").classList.toggle(
    "hidden",
    day==="sun"
  );

  renderDayButtons("freeDayPicker",day);

  if (day==="sun") {

    $("freeList").innerHTML = `
      <div class="no-free">
        Sunday is a holiday — no college periods scheduled.
      </div>
    `;

    $("freeCount").textContent = "Holiday";

    return;
  }

  const classes = getClasses(day,true);
  const gaps = findFreeGaps(classes);

  $("freeCount").textContent =
    `${gaps.length} ${gaps.length===1?"gap":"gaps"}`;

  if (!gaps.length) {

    $("freeList").innerHTML = `
      <div class="no-free">
        No free gaps found in the scheduled college day.
      </div>
    `;

    return;
  }

  $("freeList").innerHTML = gaps.map(([a,b])=>`

    <article class="free-card">

      <div>
        <strong>
          ${formatTime(timeFromMinutes(a))}
          –
          ${formatTime(timeFromMinutes(b))}
        </strong>

        <small>${dayNames[day]} · Available time</small>
      </div>

      <span class="duration">
        ${durationText(
          timeFromMinutes(a),
          timeFromMinutes(b)
        )}
      </span>

    </article>

  `).join("");
}

// Switch between pages
function switchPage(page) {

  currentPage = page;

  $("timetablePage").classList.toggle(
    "hidden",
    page!=="timetable"
  );

  $("freePage").classList.toggle(
    "hidden",
    page!=="free"
  );

  document.querySelectorAll(".nav-button")
    .forEach(btn=>{
      btn.classList.toggle(
        "active",
        btn.dataset.page===page
      );
    });

  $("pageHeading").innerHTML =
    page==="timetable"
      ? "Today's classes<span class='heading-dot'>.</span>"
      : "Your breathing room<span class='heading-dot'>.</span>";

  $("pageSubtitle").textContent =
    page==="timetable"
      ? "A clear view of what your day looks like."
      : "Find the gaps between your scheduled classes.";

  if (page==="free") {
    renderFreePeriods();
  }
}

// Show current date
function updateHeaderDate() {

  $("headerDate").textContent =
    new Date().toLocaleDateString("en-IN",{
      weekday:"short",
      day:"numeric",
      month:"short"
    });

}

// Light and dark themes
function applyTheme(theme) {

  document.body.classList.toggle(
    "dark",
    theme==="dark"
  );

  $("themeIcon").textContent =
    theme==="dark" ? "☀" : "☾";

  $("themeText").textContent =
    theme==="dark" ? "Light" : "Dark";

  localStorage.setItem("timetable-theme",theme);

}

// Initialize application
function init() {

  updateHeaderDate();

  const today = localDayKey();

  selectedDay = today;
  freeSelectedDay = today;

  $("dayPicker").addEventListener("click",e=>{

    const btn = e.target.closest("button[data-day]");

    if (btn) {
      setSelectedDay(btn.dataset.day);
    }

  });

  $("freeDayPicker").addEventListener("click",e=>{

    const btn = e.target.closest("button[data-day]");

    if (btn) {
      freeSelectedDay = btn.dataset.day;
      renderFreePeriods();
    }

  });

  $("saturdayTemplate").addEventListener(
    "change",
    renderTimetable
  );

  $("freeSaturdayTemplate").addEventListener(
    "change",
    renderFreePeriods
  );

  document.querySelectorAll(".nav-button")
    .forEach(btn=>{

      btn.addEventListener("click",()=>{
        switchPage(btn.dataset.page);
      });

    });

  $("themeToggle").addEventListener("click",()=>{

    applyTheme(
      document.body.classList.contains("dark")
        ? "light"
        : "dark"
    );

  });

  applyTheme(
    localStorage.getItem("timetable-theme") || "light"
  );

  renderTimetable();
  renderFreePeriods();

}
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js")
      .catch(error => console.log("Service worker registration failed:", error));
  });
}

init();
