// Single source of truth for departments. The frontend fetches this list
// from GET /api/departments so the two never drift apart.
export const DEPARTMENTS = [
  { slug: "university-administration", name: "University Administration", description: "Policies, leadership and general administrative concerns." },
  { slug: "academic-departments", name: "Academic Departments", description: "Courses, instructors, grading and curriculum." },
  { slug: "student-affairs", name: "Student Affairs Office", description: "Student life, housing, events and wellbeing." },
  { slug: "registrar", name: "Registrar's Office", description: "Enrollment, transcripts, records and scheduling." },
  { slug: "facilities-management", name: "Facilities Management", description: "Buildings, classrooms, maintenance and cleanliness." },
  { slug: "it-support", name: "IT Support", description: "Wi-Fi, accounts, portals, labs and software." },
  { slug: "financial-aid", name: "Finance Office", description: "Fees, payments, refunds and scholarships." },
  { slug: "career-services", name: "Career Services", description: "Internships, job placement and career advice." },
  { slug: "student-governance", name: "Student Governance", description: "Student council, clubs and societies." },
  { slug: "health-services", name: "Health Services", description: "Clinic, medical support and mental health." },
  { slug: "security", name: "Security Office", description: "Safety, theft, harassment and campus access." },
  { slug: "library-services", name: "Library Services", description: "Books, study spaces and library resources." },
  { slug: "international-office", name: "International Office", description: "Visas, exchange programs and international students." },
  { slug: "disciplinary-committee", name: "Disciplinary Committee", description: "Misconduct, appeals and academic integrity." },
  { slug: "human-resources", name: "Human Resources", description: "Staff conduct and university employment." },
  { slug: "alumni-relations", name: "Alumni Relations", description: "Alumni services, events and networking." },
];

export const DEPARTMENT_NAMES = DEPARTMENTS.map((d) => d.name);
export const STATUSES = ["Pending", "In Progress", "Resolved", "Rejected"];
export const PRIORITIES = ["Low", "Medium", "High", "Urgent"];
