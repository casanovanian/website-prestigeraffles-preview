// Practice topic, reflection, action, conversation prompt.
export const questions = [
  [
    "Practice growth",
    "Do you know where growth in your practice has slowed?",
    "Compare two recent months. Count first meetings, reviews and agreed next steps separately. Choose one stage to examine before increasing activity.",
    "How would we review where my practice is slowing down?",
  ],
  [
    "Prospecting",
    "Do you have a repeatable way to meet people who want a conversation?",
    "Choose a question clients often raise. Draft a short educational session around it and plan how to invite people with permission.",
    "How did the team prepare for the Tea Chapter seminar and follow up afterwards?",
  ],
  [
    "Mentorship",
    "Can you get specific feedback after a difficult meeting?",
    "Write down one decision from a fictional case, two possible approaches and where you felt uncertain. Use that as the agenda for a mentor discussion.",
    "Who would review my reasoning with me, and how often?",
  ],
  [
    "Personal goals and achievement",
    "Have you defined a professional milestone that matters to you this year?",
    "Choose one skill or qualification you want to develop. Set a review date and describe what evidence of progress would look like.",
    "What study time, coaching and costs would my chosen qualification involve?",
  ],
  [
    "Leadership progression",
    "Do you know how to test whether leading others suits you?",
    "Offer to coach a colleague through a fictional case. Ask what part of your feedback helped, then reflect on whether you enjoyed the responsibility.",
    "Can I practise coaching before deciding whether to pursue management?",
  ],
  [
    "Sustainable growth",
    "Can your current working week support more clients without losing personal time?",
    "For a week, track time spent preparing, meeting, following up and doing administration. Group one recurring task and protect a fixed block for reviews.",
    "How do established advisers keep service consistent as their client base grows?",
  ],
];

export function questionHTML(step, answers) {
  const [title, q] = questions[step];
  return `<small>Question 0${step + 1} / 06 · ${title}</small><progress aria-label="Assessment progress" max="6" value="${step + 1}"></progress><h2 tabindex="-1">${q}</h2><fieldset><legend class="sr">${q}</legend>${["Yes, consistently", "Sometimes", "Not yet"].map((v, i) => `<label><input type="radio" name="reply" value="${i}" ${answers[step] === i ? "checked" : ""}>${v}</label>`).join("")}</fieldset><div class="actions"><button class="button go" ${answers[step] == null ? "disabled" : ""}>${step === 5 ? "View my result" : "Continue"} →</button>${step ? '<button class="line back">Back</button>' : ""}</div>`;
}
