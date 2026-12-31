/**
 * Eagle Groups — Centralized Default Site Content
 * Fallback seed values used before Supabase environment variables are configured.
 * Once Supabase is connected, Contact Details, Services, and Project References
 * load live from the database and can be edited from /admin.
 */

export const siteContent = {
  brand: {
    name: 'Eagle Groups',
    wordmarkSubtitle: '',
    tagline: 'One Group. Multiple Solutions.',
    shortDescriptor: 'Diversified Business Group',
    logoSrc: '/images/eagle-groups-india-logo.png',
    logoAlt: 'Eagle Groups golden eagle crest logo',
    logoAriaLabel: 'Eagle Groups — go to home page',
    skipToContentLabel: 'Skip to main content',
  },

  defaultSettings: {
    address:
      '2nd Floor, Batavia Heritage, 10th Cross Rd, Lakkasandra Extension, Wilson Garden, Bengaluru - 560027, Karnataka',
    email: 'lingam@eaglegroupsindia.com',
    phone: '+91 9538998799',
    whatsappNumber: '919538998799',
    hours: '[Mon – Sat, 9:00 AM – 6:30 PM]',
  },

  seo: {
    homeTitle: 'Eagle Groups — One Group. Multiple Solutions.',
    homeDescription:
      'Eagle Groups unites Eagle Enterprises, Eagle Global Facility Solution Pvt. Ltd., and Eagle Vision Tech in Bengaluru, Karnataka. One Group. Multiple Solutions.',
  },

  nav: {
    homeLabel: 'Home',
    companiesLabel: 'Companies',
    aboutLabel: 'About',
    projectsLabel: 'Projects',
    contactLabel: 'Contact',
    mobileMenuOpenLabel: 'Open navigation menu',
    mobileMenuCloseLabel: 'Close navigation menu',
  },

  hero: {
    eyebrow: 'Supplies · Facility Solutions · Technology',
    headline: 'One Group. Multiple Solutions.',
    tagline: 'One Group. Multiple Solutions.',
    introduction:
      'Eagle Groups unites three specialized companies—Eagle Enterprises, Eagle Global Facility Solution Pvt. Ltd., and Eagle Vision Tech—to deliver dependable supplies, facility operations, and practical technology support under one accountable standard.',
    primaryCta: {
      label: 'Explore our companies',
      href: '#companies',
    },
    secondaryCta: {
      label: 'Contact us',
      href: '#contact',
    },
    scrollHint: 'Our three companies',
  },

  companiesSection: {
    eyebrow: 'Our Companies',
    title: 'Three Specialized Companies. One Trusted Group.',
    subtitle:
      'Select a company below to explore its dedicated services, workflow, and sample references.',
    viewServicesLabel: 'View Services',
    viewWebsiteLabel: 'View Official Website',
  },

  howWeWork: {
    eyebrow: 'Process',
    title: 'How we work',
    subtitle:
      'A straightforward, transparent five-step process from your first message to ongoing support.',
    steps: [
      {
        number: '01',
        title: 'Enquiry',
        description:
          'Share your requirement by phone, email, WhatsApp, or our contact form so we can understand your goals.',
      },
      {
        number: '02',
        title: 'Site visit or discussion',
        description:
          'We meet on site or hold a focused call to confirm scope, timelines, and practical details.',
      },
      {
        number: '03',
        title: 'Quotation',
        description:
          'You receive a clear, itemized proposal with fair pricing and defined deliverables.',
      },
      {
        number: '04',
        title: 'Delivery',
        description:
          'Our team executes on schedule with careful coordination, safety, and quality checks.',
      },
      {
        number: '05',
        title: 'Support',
        description:
          'After handover, we remain reachable for follow-ups, upkeep, and ongoing requirements.',
      },
    ],
  },

  servicePageLabels: {
    backToHome: 'Back to Home',
    servicesEyebrow: 'Services',
    servicesTitle: 'What we offer',
    servicesSubtitle:
      'Manage and update these services anytime from the Eagle Groups Admin portal.',
    samplesEyebrow: 'Project References',
    samplesTitle: 'Work & sample references',
    sampleBadge: 'Sample Reference',
    sampleNotice:
      'Entries marked "Sample Reference" are illustrative placeholders only and do not represent published client case studies. Update them anytime from /admin.',
    locationLabel: 'Location',
    timelineLabel: 'Timeline',
    enquireButtonPrefix: 'Enquire about',
    enquireBandTitle: 'Ready to discuss your requirement?',
    enquireBandSubtitle:
      'Open the contact form with this company already selected, call us directly, or start a chat on WhatsApp.',
    otherCompaniesEyebrow: 'Explore the Group',
    otherCompaniesTitle: 'Other Eagle Groups companies',
    viewServicesLabel: 'View services',
    officialLogoCaption: 'Full company emblem — Eagle Enterprises',
    directContactHeading: 'Reach Eagle Groups',
    whatsAppLabel: 'Chat on WhatsApp',
    getDirectionsLabel: 'Get directions',
  },

  companies: [
    {
      slug: 'eagle-enterprises',
      route: '/eagle-enterprises',
      index: '01',
      name: 'Eagle Enterprises',
      shortName: 'Eagle Enterprises',
      oneLineDescription:
        'General supplies, trading, procurement, and dependable project support.',
      pageTitle: 'Eagle Enterprises — Eagle Groups',
      metaDescription:
        'Eagle Enterprises provides general supplies, trading, procurement, and project support for organizations and project sites.',
      heroTagline: 'Supplies, Trading & Procurement',
      heroDescription:
        'Dependable sourcing, commercial trading, and coordinated project support designed to keep your operations and active sites supplied on time and at a fair price.',
      visualType: 'enterprises',
      icon: 'package',
      cardImage: '/images/company-enterprises-clean.jpg',
      cardImageAlt: 'Warehouse staff managing stock between tall inventory shelves',
      cardImagePosition: 'center 52%',
      fullLogoSrc: '/eagle-enterprises-logo.jpg',
      fullLogoAlt: 'Eagle Enterprises official golden eagle crest logo',
      serving: 'Commercial Businesses, Contractors & Institutions across Bengaluru & Karnataka',
      services: [
        {
          id: 'ee-default-1',
          icon: 'boxes',
          title: 'General supplies',
          description:
            'Day-to-day operational essentials, consumables, and site materials sourced from reliable suppliers with consistent quality.',
          sort_order: 1,
        },
        {
          id: 'ee-default-2',
          icon: 'repeat',
          title: 'Trading',
          description:
            'Flexible commercial trading for bulk and repeat orders across essential goods and project-ready products.',
          sort_order: 2,
        },
        {
          id: 'ee-default-3',
          icon: 'clipboard-check',
          title: 'Procurement',
          description:
            'Structured vendor sourcing, price comparisons, order coordination, and transparent purchase documentation.',
          sort_order: 3,
        },
        {
          id: 'ee-default-4',
          icon: 'briefcase',
          title: 'Project support',
          description:
            'Scheduled material staging, delivery tracking, and hands-on coordination to help projects avoid supply delays.',
          sort_order: 4,
        },
      ],
      sampleReferences: [
        {
          id: 'ee-sample-1',
          company_slug: 'eagle-enterprises',
          category: 'General Supplies',
          title: '[Sample Office & Site Supply Package]',
          location: '[Bengaluru, Karnataka]',
          year: '[Year]',
          scope:
            'Recurring delivery of workplace consumables, safety accessories, and routine operational stock under a unified schedule.',
          is_sample: true,
          sort_order: 1,
        },
        {
          id: 'ee-sample-2',
          company_slug: 'eagle-enterprises',
          category: 'Procurement & Trading',
          title: '[Sample Bulk Material Procurement]',
          location: '[Bengaluru, Karnataka]',
          year: '[Year]',
          scope:
            'Multi-vendor quotation, quality checks, and staged dispatch of commercial goods aligned to project milestones.',
          is_sample: true,
          sort_order: 2,
        },
      ],
    },
    {
      slug: 'eagle-global-facility-solution',
      route: '/eagle-global-facility-solution',
      externalUrl: 'https://eagle-fms.com/',
      index: '02',
      name: 'Eagle Global Facility Solution Pvt. Ltd.',
      shortName: 'Eagle Global Facility Solution Pvt. Ltd.',
      oneLineDescription:
        'Housekeeping, security staffing, facility maintenance, and manpower supply.',
      pageTitle: 'Eagle Global Facility Solution Pvt. Ltd. — Eagle Groups',
      metaDescription:
        'Eagle Global Facility Solution Pvt. Ltd. delivers housekeeping, security staffing, facility maintenance, and reliable manpower supply.',
      heroTagline: 'Integrated Facility & Staffing Solutions',
      heroDescription:
        'Organized housekeeping, alert security personnel, preventive facility maintenance, and dependable manpower supply to keep your premises clean, safe, and running smoothly.',
      visualType: 'facility',
      icon: 'building',
      cardImage: '/images/company-facility-clean.jpg',
      cardImageAlt: 'Housekeeper vacuuming the floor of a modern office lobby',
      cardImagePosition: 'center 42%',
      serving: 'Offices, Residential Communities, Warehouses & Institutions',
      services: [
        {
          id: 'egfs-default-1',
          icon: 'sparkles',
          title: 'Housekeeping',
          description:
            'Daily cleaning, sanitization, and upkeep for offices, commercial spaces, and shared facilities with clear checklists.',
          sort_order: 1,
        },
        {
          id: 'egfs-default-2',
          icon: 'shield',
          title: 'Security staffing',
          description:
            'Disciplined guard deployment, access control support, visitor logging, and vigilant site coverage tailored to your premises.',
          sort_order: 2,
        },
        {
          id: 'egfs-default-3',
          icon: 'wrench',
          title: 'Facility maintenance',
          description:
            'Routine inspections, minor repairs, and coordinated preventive upkeep to preserve safety and reliability across your building.',
          sort_order: 3,
        },
        {
          id: 'egfs-default-4',
          icon: 'users',
          title: 'Manpower supply',
          description:
            'Dependable, role-ready support staff for short-term requirements or ongoing operational teams with straightforward supervision.',
          sort_order: 4,
        },
      ],
      sampleReferences: [
        {
          id: 'egfs-sample-1',
          company_slug: 'eagle-global-facility-solution',
          category: 'Housekeeping & Maintenance',
          title: '[Sample Corporate Premises Care Plan]',
          location: '[Bengaluru, Karnataka]',
          year: '[Year]',
          scope:
            'Daily housekeeping shifts paired with scheduled preventive checks and prompt issue resolution across work areas.',
          is_sample: true,
          sort_order: 1,
        },
        {
          id: 'egfs-sample-2',
          company_slug: 'eagle-global-facility-solution',
          category: 'Security & Manpower',
          title: '[Sample Site Security & Support Deployment]',
          location: '[Bengaluru, Karnataka]',
          year: '[Year]',
          scope:
            'Round-the-clock gate supervision, visitor coordination, and trained utility manpower tailored to shift schedules.',
          is_sample: true,
          sort_order: 2,
        },
      ],
    },
    {
      slug: 'eagle-vision-tech',
      route: '/eagle-vision-tech',
      externalUrl: 'https://eaglevisiontech.in/',
      index: '03',
      name: 'Eagle Vision Tech',
      shortName: 'Eagle Vision Tech',
      oneLineDescription:
        'Custom software, business websites, cloud solutions, and responsive IT support.',
      pageTitle: 'Eagle Vision Tech — Eagle Groups',
      metaDescription:
        'Eagle Vision Tech delivers digital transformation, custom business applications, cloud solutions, modern websites, and responsive IT support.',
      heroTagline: 'Digital Solutions, Software & IT Support',
      heroDescription:
        'Practical digital technology services covering custom business applications, modern websites, cloud solutions, and responsive IT support built for everyday business needs.',
      visualType: 'visiontech',
      icon: 'cpu',
      cardImage: '/images/company-vision-tech-digital.jpg',
      cardImageAlt: 'Technology specialists reviewing digital analytics dashboards and interface wireframes on dual monitors',
      cardImagePosition: '40% 35%',
      serving: 'Offices, Retail Sites, Warehouses & Growing Organizations',
      services: [
        {
          id: 'evt-default-1',
          icon: 'code',
          title: 'Software development',
          description:
            'Custom business applications, workflow automation, and tailored digital tools built to simplify everyday operations.',
          sort_order: 1,
        },
        {
          id: 'evt-default-2',
          icon: 'layers',
          title: 'Cloud & digital solutions',
          description:
            'Scalable cloud tools, digital workspace setup, and analytics dashboards designed for dependable team collaboration.',
          sort_order: 2,
        },
        {
          id: 'evt-default-3',
          icon: 'headphones',
          title: 'IT support',
          description:
            'Troubleshooting, workstation setup, device maintenance, and responsive technical assistance when your team needs it.',
          sort_order: 3,
        },
        {
          id: 'evt-default-4',
          icon: 'globe',
          title: 'Web design & development',
          description:
            'Clean, mobile-friendly business websites and responsive web platforms designed to present your brand clearly.',
          sort_order: 4,
        },
      ],
      sampleReferences: [
        {
          id: 'evt-sample-1',
          company_slug: 'eagle-vision-tech',
          category: 'Digital & Cloud Solutions',
          title: '[Sample Business Dashboard & Workspace Setup]',
          location: '[Bengaluru, Karnataka]',
          year: '[Year]',
          scope:
            'Custom analytics dashboard, cloud workspace onboarding, and digital workflow setup tailored for growing teams.',
          is_sample: true,
          sort_order: 1,
        },
        {
          id: 'evt-sample-2',
          company_slug: 'eagle-vision-tech',
          category: 'Web & Software',
          title: '[Sample Business Website & IT Handover]',
          location: '[Bengaluru, Karnataka]',
          year: '[Year]',
          scope:
            'Responsive company website, basic internal inquiry workflow setup, and ongoing technical support documentation.',
          is_sample: true,
          sort_order: 2,
        },
      ],
    },
  ],

  about: {
    eyebrow: 'About Eagle Groups',
    title: 'Three specialized companies united by one standard of reliability.',
    story: [
      'Based in Wilson Garden, Bengaluru, Eagle Groups is a diversified business group built to support essential everyday business operations—from supplies and trading to facility management and technology.',
      'By bringing Eagle Enterprises, Eagle Global Facility Solution Pvt. Ltd., and Eagle Vision Tech together under shared leadership and clear values, we make it easier for clients to coordinate dependable service with honesty at every stage.',
    ],
    profileMeta: [
      { label: 'Headquarters', value: 'Bengaluru, Karnataka' },
      { label: 'Established', value: '[Year Founded]' },
      { label: 'Operating Focus', value: 'Supplies · Facility Solutions · Technology' },
    ],
    vision: {
      label: 'Our Vision',
      text: 'To be a trusted group known for dependable service in every market we enter.',
    },
    mission: {
      label: 'Our Mission',
      text: 'To deliver on time, at a fair price, with safety and honesty.',
    },
    valuesTitle: 'Our Core Values',
    values: [
      {
        id: 'integrity',
        title: 'Integrity',
        description:
          'We keep our commitments, communicate plainly, and conduct every agreement honestly.',
      },
      {
        id: 'quality',
        title: 'Quality',
        description:
          'We uphold consistent workmanship, reliable materials, and disciplined execution.',
      },
      {
        id: 'teamwork',
        title: 'Teamwork',
        description:
          'We coordinate closely across our companies, partners, and clients to solve problems together.',
      },
      {
        id: 'community',
        title: 'Community',
        description:
          'We aim to leave lasting, positive value in the neighborhoods and markets where we work.',
      },
    ],
  },

  projects: {
    eyebrow: 'Projects',
    title: 'Project & Sample References',
    subtitle:
      'Representative entries across each Eagle Groups company. Update or replace these anytime from the Admin portal.',
    sampleBadge: 'Sample Reference',
    noticeText:
      'Note: Entries marked "Sample Reference" are illustrative placeholders only and do not represent published client case studies.',
    labels: {
      location: 'Location',
      year: 'Timeline',
      viewCompany: 'View company services',
    },
  },

  whyChooseUs: {
    eyebrow: 'Why Choose Us',
    title: 'Built around straightforward principles.',
    subtitle:
      'We focus on the fundamentals that make long-term business partnerships work.',
    points: [
      {
        id: 'unified',
        number: '01',
        title: 'One Connected Group',
        description:
          'Access supplies and trading, facility solutions, and technology services through one accountable group.',
      },
      {
        id: 'on-time',
        number: '02',
        title: 'On-Time Delivery',
        description:
          'Clear schedules, coordinated planning, and regular updates keep every requirement moving steadily.',
      },
      {
        id: 'fair-pricing',
        number: '03',
        title: 'Fair, Transparent Pricing',
        description:
          'Honest quotations and practical options so you know what you are paying for before work begins.',
      },
      {
        id: 'safety-honesty',
        number: '04',
        title: 'Safety & Honesty First',
        description:
          'Responsible practices across every site and straightforward communication from enquiry to support.',
      },
    ],
  },

  contact: {
    eyebrow: 'Contact Us',
    title: 'Start a conversation with Eagle Groups.',
    subtitle:
      'Tell us about your supply, facility, or technology requirement—or call, email, or message us on WhatsApp directly.',
    detailsTitle: 'Direct Contact Details',
    whatsAppLabel: 'Chat on WhatsApp',
    getDirectionsLabel: 'Get directions',
    mapTitle: 'Eagle Groups office location in Wilson Garden, Bengaluru',
    labels: {
      address: 'Address',
      phone: 'Phone',
      email: 'Email',
      hours: 'Hours',
    },
    fields: {
      name: {
        label: 'Full name',
        placeholder: 'Your name',
        requiredError: 'Please enter your name.',
      },
      email: {
        label: 'Email address',
        placeholder: 'you@example.com',
        requiredError: 'Please enter your email address.',
        invalidError: 'Please enter a valid email address.',
      },
      phone: {
        label: 'Phone number',
        placeholder: '+91 00000 00000',
        optionalHint: 'Optional',
      },
      company: {
        label: 'Company of interest',
        options: [
          'General Inquiry (Eagle Groups)',
          'Eagle Enterprises',
          'Eagle Global Facility Solution Pvt. Ltd.',
          'Eagle Vision Tech',
        ],
      },
      message: {
        label: 'Message',
        placeholder: 'Share a brief overview of what you need...',
        requiredError: 'Please enter a short message (at least 5 characters).',
      },
    },
    submitLabel: 'Send enquiry',
    submittingLabel: 'Sending...',
    resetLabel: 'Send another enquiry',
    successMessage: {
      title: 'Enquiry received',
      body: 'Thank you for contacting Eagle Groups. Your message has been saved securely and our team will respond shortly.',
    },
  },

  footer: {
    summary:
      'A diversified business group bringing dependable execution across supplies & trading, facility management, and technology.',
    quickLinksTitle: 'Quick Links',
    companiesTitle: 'Our Companies',
    contactTitle: 'Contact',
    addressLabel: 'Address',
    phoneLabel: 'Phone',
    emailLabel: 'Email',
    whatsAppLabel: 'WhatsApp',
    adminLabel: 'Admin',
    copyright: '© [Year] Eagle Groups. All rights reserved.',
  },
};

export function getCompanyBySlug(slug) {
  return siteContent.companies.find((company) => company.slug === slug) || null;
}
