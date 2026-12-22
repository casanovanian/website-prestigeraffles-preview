import { questions, questionHTML } from "./questions.js";
const one = (s) => document.querySelector(s);
const menu = one(".menu");
const setMenu = (open) => {
  menu.setAttribute("aria-expanded", String(open));
  one("header").classList.toggle("open", open);
};
menu.addEventListener("click", () => {
  const opening = menu.getAttribute("aria-expanded") !== "true";
  setMenu(opening);
  if (opening) one("nav a").focus({ preventScroll: true });
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && one("header.open")) {
    setMenu(false);
    menu.focus();
  }
});
document.addEventListener("click", (e) => {
  if (!e.target.closest("header")) setMenu(false);
});
one("header").addEventListener("focusout", (e) => {
  if (e.relatedTarget && !one("header").contains(e.relatedTarget))
    setMenu(false);
});
function showTopic() {
  const detail = document.getElementById(location.hash.slice(1));
  if (detail?.tagName === "DETAILS") {
    detail.open = true;
    detail.scrollIntoView({ block: "start" });
  }
}
window.addEventListener("hashchange", showTopic);
showTopic();
if (one(".gallery")) {
  const photos = [...document.querySelectorAll(".heroImages img")];
  const hero = one(".hero");
  const playback = one(".playback");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let index = 0,
    timer,
    inView = false,
    paused = motion.matches;
  function schedule() {
    clearTimeout(timer);
    if (paused || !inView || document.hidden) return;
    timer = setTimeout(() => turn(1), 5000);
  }
  function setPaused(value) {
    paused = value;
    playback.setAttribute(
      "aria-label",
      paused ? "Play slideshow" : "Pause slideshow",
    );
    playback.classList.toggle("paused", paused);
    one(".gallery .sr").setAttribute("aria-live", paused ? "polite" : "off");
    schedule();
  }
  playback.hidden = false;
  playback.onclick = () => setPaused(!paused);
  hero.addEventListener("focusin", (event) => {
    if (event.target.matches(":focus-visible")) setPaused(true);
  });
  motion.addEventListener("change", () => {
    if (motion.matches) setPaused(true);
  });
  document.addEventListener("visibilitychange", schedule);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    schedule();
  }).observe(hero);
  setPaused(paused);
  function turn(dir) {
    index = (index + photos.length + dir) % photos.length;
    photos.forEach((photo, i) => {
      photo.classList.toggle("visible", index === i);
      photo.setAttribute("aria-hidden", String(index !== i));
    });
    one(".count").textContent = "0" + (index + 1);
    one(".gallery .sr").textContent = photos[index].alt;
    schedule();
  }
  turn(0);
  one(".prev").onclick = () => turn(-1);
  one(".next").onclick = () => turn(1);
  let start;
  one(".hero").addEventListener(
    "touchstart",
    (e) => {
      start = e.touches.length === 1 ? e.touches[0] : null;
    },
    { passive: true },
  );
  one(".hero").addEventListener(
    "touchend",
    (e) => {
      if (!start) return;
      const dx = start.clientX - e.changedTouches[0].clientX,
        dy = start.clientY - e.changedTouches[0].clientY;
      if (Math.abs(dx) > 55 && Math.abs(dx) > 2 * Math.abs(dy))
        turn(Math.sign(dx));
      start = null;
    },
    { passive: true },
  );
}
const params = new URLSearchParams(location.search);
if (
  one("#topic") &&
  [...one("#topic").options].some((o) => o.value === params.get("topic"))
)
  one("#topic").value = params.get("topic");
const path = params.get("path");
if (one("form")?.dataset.kind === "career") {
  const text = new Map([
    ["experienced", "Discuss a specific challenge in your practice."],
    ["switchers", "Explore a career change at your own pace."],
    [
      "graduates",
      "Request an introductory session about training and the first 90 days.",
    ],
  ]);
  if (text.has(path)) one("#purpose").prepend(text.get(path) + " ");
}
if (one("#method")) {
  one("#method").onchange = () => {
    const phone = one("#method").value === "Phone call";
    const address = one("#address");
    address.setCustomValidity("");
    address.value = "";
    address.type = phone ? "tel" : "email";
    if (phone) address.pattern = "[0-9+ ]{8,20}";
    else address.removeAttribute("pattern");
    address.placeholder = phone ? "+65 0000 0000" : "alex@example.com";
    one("#addressLabel").textContent = phone ? "Phone number" : "Email address";
  };
  one("#address").oninput = (e) =>
    e.target.setCustomValidity(
      e.target.type === "tel" && e.target.value.replace(/\D/g, "").length < 8
        ? "Enter at least eight digits."
        : "",
    );
}
const form = one("form");
if (form) {
  const done = one(".confirmation");
  form.onsubmit = (e) => {
    e.preventDefault();
    form.reset();
    one("#method")?.onchange();
    form.hidden = true;
    done.hidden = false;
    done.focus();
  };
  done.querySelector("button").onclick = () => {
    done.hidden = true;
    form.hidden = false;
    form.querySelector("input, select").focus();
  };
}
const quiz = one("#quiz");
if (quiz) {
  let step = 0,
    answers = [];
  function render(focus = true) {
    const isResult = step === questions.length;
    if (!isResult) {
      if (focus) quiz.innerHTML = questionHTML(step, answers);
      quiz.querySelector("fieldset").onchange = (e) => {
        answers[step] = Number(e.target.value);
        one(".go").disabled = false;
      };
      one(".go").onclick = () => {
        step++;
        render();
      };
    } else {
      const max = Math.max(...answers);
      const options = questions
        .map((q, i) => i)
        .filter((i) => answers[i] === max);
      quiz.innerHTML = `<small>Your reflection</small><h2 tabindex="-1">${max ? "A place to start" : "Keep building on your strengths"}</h2><p>${max ? "These are the areas you marked least consistent." : "You marked every area consistent. Choose one to stretch."} ${options.length > 1 ? "Select a topic for a practical next step." : ""}</p>
 ${options.length > 1 ? '<label>Focus area<select id="focusArea">' + options.map((i) => '<option value="' + i + '">' + questions[i][0] + "</option>").join("") + "</select></label>" : ""}
 <div id="suggestion"></div><div class="actions"><a class="button" href="../conversation/?path=experienced">Request a private conversation →</a><a class="line" href="../book/">Preview the e-book →</a></div><div class="actions"><button class="line back">Review answers</button><button class="line reset">Start again</button></div>`;
      function suggest(i) {
        const [title, , action, ask] = questions[i];
        one("#suggestion").innerHTML =
          `<h3>${title}</h3><p>${action}</p><p><strong>Ask a mentor</strong><br>${ask}</p><a class="line" href="../breakthrough/#focus-${i}">Explore this challenge →</a>`;
      }
      suggest(options[0]);
      if (one("#focusArea"))
        one("#focusArea").onchange = (e) => suggest(Number(e.target.value));
      one(".reset").onclick = () => {
        step = 0;
        answers = [];
        render();
      };
    }
    if (one(".back"))
      one(".back").onclick = () => {
        step--;
        render();
      };
    if (focus) {
      quiz.querySelector("h2").focus({ preventScroll: true });
      if (
        quiz.getBoundingClientRect().top < 0 ||
        quiz.getBoundingClientRect().bottom > innerHeight
      )
        quiz.scrollIntoView({ block: "start" });
    }
  }
  render(false);
}
