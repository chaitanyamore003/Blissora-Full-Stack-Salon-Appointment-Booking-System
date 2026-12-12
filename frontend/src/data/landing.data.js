export const features = [
  {
    icon: "search",
    title: "Discover treatments",
    description: "Explore salon services and find the right treatment for you.",
  },
  {
    icon: "calendar",
    title: "Real-time availability",
    description:
      "Book available slots based on actual salon and staff schedules.",
  },
  {
    icon: "lock",
    title: "Verified payments",
    description: "Razorpay Test Mode payments with server-side verification.",
  },
  {
    icon: "user",
    title: "Personal workspace",
    description:
      "Manage your profile, bookings, cancellations and rescheduling.",
  },
  {
    icon: "check",
    title: "Digital invoices",
    description:
      "Download backend-generated PDF invoices after appointment completion and verified payment.",
  },
  {
    icon: "heart",
    title: "Ratings and reviews",
    description:
      "Discover customer feedback and review completed appointments.",
  },
];

export const bookingSteps = [
  {
    number: "01",
    title: "Discover",
    description: "Find a treatment that suits your beauty and wellness needs.",
  },
  {
    number: "02",
    title: "Schedule",
    description: "Choose your professional, preferred date and available time.",
  },
  {
    number: "03",
    title: "Confirm",
    description:
      "Complete the demonstration payment and receive your confirmation.",
  },
];

export const workspaces = [
  {
    title: "Customer",
    icon: "user",
    description: "Your personal beauty and wellness space.",
    capabilities: [
      "Discover treatments",
      "Book and manage appointments",
      "Payments and PDF invoices",
      "Ratings and reviews",
    ],
  },
  {
    title: "Staff",
    icon: "calendar",
    description: "A dedicated workspace for salon professionals.",
    capabilities: [
      "Appointment dashboard",
      "Assigned appointments",
      "Appointment completion",
      "Customer feedback",
    ],
  },
  {
    title: "Administrator",
    icon: "grid",
    description: "Centralized salon operations and management.",
    capabilities: [
      "Dashboard statistics",
      "Users and staff management",
      "Service management",
      "Appointments and scheduling",
    ],
  },
];

export const technologies = [
  {
    title: "Frontend",
    description: "Responsive, component-driven user interfaces.",
    tools: [
      "React",
      "Vite",
      "Tailwind CSS",
      "React Router",
      "Context API",
      "Axios",
      "React Hook Form",
    ],
  },
  {
    title: "Backend",
    description: "REST APIs, business logic and authentication.",
    tools: ["Node.js", "Express.js", "Sequelize", "Zod", "JWT", "bcrypt"],
  },
  {
    title: "Database",
    description: "Relational storage and transactional booking.",
    tools: ["TiDB Cloud", "MySQL-compatible SQL", "Migrations", "Transactions"],
  },
  {
    title: "Integrations",
    description: "Payments, communications and automation.",
    tools: ["Razorpay", "Brevo", "PDFKit", "node-cron"],
  },
];

export const integrations = [
  {
    name: "Razorpay",
    label: "Payment gateway",
    icon: "lock",
    description: "Test Mode checkout and backend payment verification.",
  },
  {
    name: "Brevo",
    label: "Email API",
    icon: "info",
    description:
      "Booking confirmations, reminders, updates and invoice emails.",
  },
  {
    name: "PDFKit",
    label: "PDF generation",
    icon: "check",
    description: "Server-generated, downloadable appointment invoices.",
  },
  {
    name: "node-cron",
    label: "Task automation",
    icon: "calendar",
    description:
      "Scheduled appointment reminders and pending reservation expiry.",
  },
];

export const projectStats = [
  { value: "03", label: "User workspaces" },
  { value: "02", label: "External service APIs" },
  { value: "60 days", label: "Advance booking window" },
  { value: "15 min", label: "Payment reservation window" },
];

// Previously documented Postman testing results.
// This is an early-development subtotal, not the final project total.
export const testResults = [
  { label: "Registration", count: 8 },
  { label: "Login", count: 5 },
  { label: "Authentication middleware", count: 5 },
  { label: "Role authorization", count: 4 },
  { label: "Token refresh", count: 8 },
  { label: "Logout", count: 3 },
  { label: "Profile management", count: 8 },
  { label: "Public services", count: 12 },
  { label: "Admin services", count: 15 },
];

export const questions = [
  {
    question: "What is Blissora?",
    answer:
      "Blissora is a full-stack salon appointment booking application connecting customers, professionals and administrators.",
  },
  {
    question: "How do I book an appointment?",
    answer:
      "Select a treatment, professional, date and available time. Sign in and complete the demonstration payment.",
  },
  {
    question: "Do I need an account to explore treatments?",
    answer:
      "No. You can browse treatments and professional profiles without an account. Booking requires a customer account.",
  },
  {
    question: "Will I be charged real money?",
    answer:
      "No. Blissora uses Razorpay Test Mode and does not collect real payments.",
  },
  {
    question: "Can I cancel or reschedule my appointment?",
    answer:
      "Confirmed appointments can be cancelled or rescheduled at least two hours before their scheduled start.",
  },
  {
    question: "Can I download an invoice?",
    answer:
      "Yes. PDF invoices are available from the appointment details page once the appointment is completed and payment is verified.",
  },
];
