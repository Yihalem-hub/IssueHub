import React, { useState } from "react";
import { FaChevronDown } from "react-icons/fa";

const QUESTIONS = [
  { q: "How do I report an issue?", a: 'Click "Report" in the top bar (or pick a department from the menu), describe the problem and submit. If the AI assistant is available, press "Suggest with AI" and it will fill in the department, title and priority for you to review.' },
  { q: "Can I report anonymously?", a: 'Yes. Tick "Submit anonymously" on the form. Staff will not see your name or student ID. You can still follow the report under "My reports".' },
  { q: "Who can see my report?", a: "Only university staff with administrator access. Other students cannot see your reports." },
  { q: "What do the statuses mean?", a: "Pending: received, not yet picked up. In Progress: staff are working on it. Resolved: the issue has been handled. Rejected: the report could not be acted on; check the staff reply for the reason." },
  { q: "How will I know when staff reply?", a: 'Replies appear on the report under "My reports". The status also changes to In Progress when staff first respond.' },
  { q: "Which department should I choose?", a: "Hover over a department in the menu to see what it handles, or let the AI assistant suggest one. Staff can also move a report to the correct department." },
  { q: "I forgot my password.", a: "Contact the IT Support help desk in person or by email to have your password reset." },
  { q: "Is this for emergencies?", a: "No. For emergencies, contact campus security or local emergency services immediately." },
];

const FaqPage = () => {
  const [open, setOpen] = useState(0);
  return (
    <div className="page narrow">
      <h1>Frequently asked questions</h1>
      <div className="faq-list">
        {QUESTIONS.map((item, i) => (
          <div key={item.q} className={`faq-item ${open === i ? "active" : ""}`}>
            <button className="faq-question" onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}>
              {item.q}
              <FaChevronDown className="faq-chevron" />
            </button>
            {open === i && <div className="faq-answer">{item.a}</div>}
          </div>
        ))}
      </div>
    </div>
  );
};

export default FaqPage;
