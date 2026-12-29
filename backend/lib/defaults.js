'use strict';

const BRAND = {
  name: 'Luxonixstacks',
  legal_name: 'Luxonixstacks LLP',
  tagline: 'IT Solutions',
  email: 'luxonixstacks@gmail.com',
  phone: '9342320225',
  phone_display: '+91 93423 20225',
  address: 'Mallur, Salem, Tamil Nadu 636203',
  hours: 'Monday – Saturday · 9:30 AM – 6:30 PM IST',
  map_query: 'Mallur, Salem, Tamil Nadu 636203'
};

const DEFAULT_CONTENT = {
  brand: BRAND,
  home: {
    announcement: '',
    hero_eyebrow: 'Enterprise software, cloud and data',
    hero_title: 'Engineering the digital stack that moves your business forward.',
    hero_highlight: 'digital stack',
    hero_subtitle: 'From custom software and cloud platforms to data systems and managed IT, Luxonixstacks builds enterprise-grade technology with the clarity of a partner and the speed of a product team.',
    hero_primary_cta: 'Start a project',
    hero_secondary_cta: 'Explore software',
    stats: [
      { value: 'MCA · MSME', label: 'Registered & compliant' },
      { value: '3', label: 'Managing Directors, one accountable team' },
      { value: '6', label: 'Core service lines' }
    ],
    about_title: 'A Salem-built technology partner with enterprise standards.',
    about_text: 'Luxonixstacks IT Solutions is a Salem-based technology company building dependable software, cloud and data systems for organisations that value clarity, quality and long-term partnership. We combine senior engineering with disciplined delivery, so every solution is documented, secure and ready to scale.',
    mission: 'To make enterprise-grade software, cloud and data capability accessible to ambitious organisations across Tamil Nadu and beyond.',
    vision: 'To be the most trusted technology partner for growing businesses — known for engineering depth, transparent delivery and measurable outcomes.',
    why: [
      { title: 'Partner-led delivery', text: 'Every engagement is owned by a managing director. You get direct access to decision-makers, not layers of account management.' },
      { title: 'Security by design', text: 'Role-based access, encrypted credentials, audit trails and approval-based document sharing are built into the way we work.' },
      { title: 'Documented handover', text: 'Architecture notes, source code, deployment guides and training are part of the deliverable — never an afterthought.' },
      { title: 'Built to scale', text: 'Modular architecture, managed databases and cloud-ready storage keep your platform ready for the next stage of growth.' }
    ]
  },
  services: [
    { icon: 'code', title: 'Web Development', description: 'Fast, secure, responsive websites and web applications built around your business goals.', tags: ['Websites', 'Web apps', 'Portals'] },
    { icon: 'cloud', title: 'SaaS', description: 'Cloud-hosted software products with subscription-ready architecture, secure access and reporting.', tags: ['Cloud', 'Subscriptions', 'Dashboards'] },
    { icon: 'mobile', title: 'Application Development', description: 'Custom mobile and desktop applications for operations, field teams and customers.', tags: ['Android', 'iOS', 'Cross-platform'] },
    { icon: 'data', title: 'Billing Software', description: 'Billing, invoicing, GST-ready invoices, stock and customer records in one reliable system.', tags: ['Invoices', 'GST', 'Reports'] },
    { icon: 'target', title: 'E-commerce Website & App', description: 'Online stores with product catalogue, cart, payments, orders and delivery tracking.', tags: ['Storefront', 'Payments', 'Orders'] },
    { icon: 'badge', title: 'Hardware Sales', description: 'Business computers, printers, networking and accessories supplied and supported by our team.', tags: ['Computers', 'Printers', 'Networking'] }
  ],
  products: [
    { name: 'Luxonix CRM', tagline: 'Sales & customer pipeline', description: 'A lead-to-customer workspace for growing sales teams — enquiries, follow-ups, proposals and forecasting in one view.', features: ['Lead pipeline', 'Follow-up reminders', 'Conversion reports'], accent: 'cyan', price_label: 'From ₹24,999', price_amount: 24999 },
    { name: 'Luxonix Desk', tagline: 'Service desk & ticketing', description: 'Support ticketing with SLA clocks, ownership, canned responses and customer satisfaction tracking.', features: ['SLA timers', 'Team queues', 'Knowledge base'], accent: 'blue', price_label: 'From ₹19,999', price_amount: 19999 },
    { name: 'Luxonix People', tagline: 'HR & workforce operations', description: 'Employee records, leave, onboarding checklists and payroll-ready attendance exports for lean HR teams.', features: ['Employee master', 'Leave workflow', 'Payroll exports'], accent: 'violet', price_label: 'From ₹29,999', price_amount: 29999 },
    { name: 'Luxonix Vault', tagline: 'Approval-based document sharing', description: 'A controlled document room where managing directors publish files and approve every external download.', features: ['Approval workflow', 'Expiring links', 'Download audit trail'], accent: 'teal', price_label: 'From ₹14,999', price_amount: 14999 },
    { name: 'Luxonix Verify', tagline: 'Certificate & credential verification', description: 'A public verification portal for certificates and registrations, backed by a controlled record system.', features: ['Instant lookup', 'Status history', 'Admin controlled'], accent: 'amber', price_label: 'From ₹9,999', price_amount: 9999 }
  ],
  hardware: [
    { name: 'Business Desktop Computers', description: 'Reliable desktops for offices, billing counters and back-office teams, configured to your requirement.', availability: 'Available on order', price_label: 'From ₹24,999', price_amount: 24999 },
    { name: 'Printers & Billing Printers', description: 'Thermal, inkjet and laser printers for invoices, receipts and office documents.', availability: 'Available on order', price_label: 'From ₹4,999', price_amount: 4999 },
    { name: 'Networking Equipment', description: 'Routers, switches, Wi-Fi access points and cabling accessories for offices and shops.', availability: 'Available on order', price_label: 'From ₹1,499', price_amount: 1499 },
    { name: 'Computer Accessories', description: 'Keyboards, monitors, storage, UPS and everyday IT accessories from trusted brands.', availability: 'Available on order', price_label: 'From ₹499', price_amount: 499 }
  ],
  certifications: {
    title: 'Certified. Registered. Accountable.',
    subtitle: 'Our registrations and certifications are more than badges. Each one is a public commitment to compliance, quality and responsible business.'
  },
  reviews: {
    heading: 'Trusted by businesses. Reviewed on Google.',
    note: 'Read genuine reviews and find our office on Google Maps.',
    google_link: 'https://www.google.com/maps/search/?api=1&query=Luxonixstacks+LLP+Mallur+Salem+Tamil+Nadu+636203',
    map_embed: 'https://www.google.com/maps?q=Mallur%2C%20Salem%2C%20Tamil%20Nadu%20636203&output=embed'
  },
  seo: {
    title: 'Luxonixstacks IT Solutions | Software, Cloud & Data — Salem, Tamil Nadu',
    description: 'Luxonixstacks IT Solutions builds custom software, cloud platforms, data systems and managed IT for growing organisations. MCA, MSME, ISO 9001:2015 (Non-IAF) and Startup India recognised.',
    keywords: 'Luxonixstacks, IT solutions Salem, software company Tamil Nadu, custom software, cloud services, certificate verification'
  }
};

const CERTIFICATES = [
  { verification_code: 'LXS-MCA', title: 'Ministry of Corporate Affairs (MCA) Registration', authority: 'Ministry of Corporate Affairs, Government of India', standard: 'MCA Registered', certificate_no: '', holder: 'Luxonixstacks LLP', status: 'Active', issued_on: '', valid_until: '', description: 'Luxonixstacks LLP is registered with the Ministry of Corporate Affairs, Government of India.', sort_order: 1 },
  { verification_code: 'LXS-MSME', title: 'MSME Registration', authority: 'Ministry of Micro, Small and Medium Enterprises, Government of India', standard: 'MSME Registered', certificate_no: '', holder: 'Luxonixstacks LLP', status: 'Active', issued_on: '', valid_until: '', description: 'Luxonixstacks LLP is registered as a Micro, Small and Medium Enterprise with the Government of India.', sort_order: 2 },
  { verification_code: 'LXS-ISO-9001-2015', title: 'ISO 9001:2015 Quality Management System', authority: 'Certification body — Non-IAF accredited', standard: 'ISO 9001:2015 (Non-IAF)', certificate_no: '', holder: 'Luxonixstacks LLP', status: 'Active', issued_on: '', valid_until: '', description: 'Luxonixstacks LLP operates a Quality Management System aligned to ISO 9001:2015. This certification is Non-IAF accredited.', sort_order: 3 },
  { verification_code: 'LXS-STARTUP-INDIA', title: 'Startup India Recognition', authority: 'Startup India, Government of India', standard: 'Startup India Recognised', certificate_no: '', holder: 'Luxonixstacks LLP', status: 'Active', issued_on: '', valid_until: '', description: 'Luxonixstacks LLP is recognised under the Startup India initiative of the Government of India.', sort_order: 4 }
];

const INTERNSHIP_CERTIFICATES = [
  { certificate_number: 'LXS-INT-2026-0001', candidate_name: 'Aarav Kumar', mobile: '9342320225', email: 'aarav.kumar@example.com', program: 'Full Stack Web Development Internship', start_date: '2026-06-01', end_date: '2026-11-30', issued_on: '2026-12-05', status: 'Active', notes: 'Sample record for preview.' },
  { certificate_number: 'LXS-INT-2026-0002', candidate_name: 'Meera Lakshmi', mobile: '9342320225', email: 'meera.lakshmi@example.com', program: 'UI/UX Design Internship', start_date: '2026-07-01', end_date: '2026-12-15', issued_on: '2026-12-20', status: 'Active', notes: 'Sample record for preview.' }
];

const TEAM = [
  { username: 'partner1', name: 'Raguram SK', title: 'Managing Director', password: 'Anu25@', bio: 'Leads client partnerships, solution architecture and delivery governance at Luxonixstacks.', display_order: 1 },
  { username: 'partner2', name: 'Logeshwaran M', title: 'Managing Director', password: 'Logesh21@', bio: 'Drives engineering standards, cloud infrastructure and secure software delivery.', display_order: 2 },
  { username: 'partner3', name: 'Jeevika K', title: 'Managing Director', password: 'Jeevika17@', bio: 'Oversees product design, quality assurance and people operations across engagements.', display_order: 3 }
];

const JOBS = [
  { title: 'Full Stack Developer', type: 'Full-time', department: 'Engineering', location: 'Salem, Tamil Nadu', description: 'Build and maintain web applications across frontend and backend. Experience with JavaScript, REST APIs and relational databases is preferred.', status: 'open' },
  { title: 'UI/UX Designer', type: 'Full-time', department: 'Design', location: 'Salem, Tamil Nadu / Hybrid', description: 'Design clean, premium interfaces and design systems for enterprise web applications. A strong portfolio is required.', status: 'open' },
  { title: 'Software Engineering Intern', type: 'Internship', department: 'Engineering', location: 'Salem, Tamil Nadu', description: 'A six-month structured internship for final-year students and recent graduates in computer science or IT. Mentored by senior engineers.', status: 'open' }
];

module.exports = { BRAND, DEFAULT_CONTENT, CERTIFICATES, INTERNSHIP_CERTIFICATES, TEAM, JOBS };
