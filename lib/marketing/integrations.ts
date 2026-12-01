// Public integration pages copy — "RVYO — Integrations Page Copy" and the six "RVYO — <name> Integration Page" sections
// of the Nov website copy doc. Detail-page entries are generated from the doc; keep them in sync when the copy changes.

export type IntegrationSlug =
  | "razorpay"
  | "meta-ads"
  | "google-ads"
  | "whatsapp"
  | "email"
  | "custom-website";

export type IntegrationSummary = {
  slug: IntegrationSlug;
  /** Name as used on cards and in the doc's "Integration Tag". */
  name: string;
  icon: string;
  /** One-liner from the Integrations page cards. */
  summary: string;
};

export const INTEGRATIONS: IntegrationSummary[] = [
  {
    slug: "razorpay",
    name: "Razorpay",
    icon: "/assets/home/integrations/razorpay.svg",
    summary:
      "Collect project payments and track transactions directly through RVYO.",
  },
  {
    slug: "meta-ads",
    name: "Meta Ads",
    icon: "/assets/home/integrations/meta-ads.svg",
    summary:
      "Bring Meta Ads leads into RVYO and manage them from enquiry to project.",
  },
  {
    slug: "google-ads",
    name: "Google Ads",
    icon: "/assets/home/integrations/google-ads.svg",
    summary:
      "Capture Google Ads leads and track them through your RVYO workflow.",
  },
  {
    slug: "whatsapp",
    name: "WhatsApp",
    icon: "/assets/home/integrations/whatsapp.svg",
    summary:
      "Stay connected with clients and teams through WhatsApp communication.",
  },
  {
    slug: "email",
    name: "Email",
    icon: "/assets/home/integrations/email.svg",
    summary:
      "Send proposals, updates, and business communication through email.",
  },
  {
    slug: "custom-website",
    name: "Custom Website Form",
    icon: "/assets/home/integrations/custom-website.png",
    summary:
      "Capture enquiries from your website and turn them into organised leads.",
  },
];

const NAME_TO_SLUG: Record<string, IntegrationSlug> = {
  Razorpay: "razorpay",
  "Meta Ads": "meta-ads",
  "Google Ads": "google-ads",
  WhatsApp: "whatsapp",
  Email: "email",
  "Custom Website Form": "custom-website",
  "Custom Website Forms": "custom-website",
};

export const integrationBySlug = (slug: string) =>
  INTEGRATIONS.find((entry) => entry.slug === slug);
export const slugForIntegrationName = (name: string) => NAME_TO_SLUG[name];

export const INTEGRATIONS_FAQS: { q: string; a: string }[] = [
  {
    q: "What integrations does RVYO support?",
    a: "RVYO supports integrations with Razorpay, Meta Ads, Google Ads, WhatsApp, Email, and Custom Website Forms.",
  },
  {
    q: "How does the Razorpay integration work?",
    a: "The Razorpay integration helps you collect project payments and track transactions within RVYO.",
  },
  {
    q: "Can I capture leads from Meta Ads and Google Ads?",
    a: "Yes. RVYO allows you to connect Meta Ads and Google Ads to bring leads into your RVYO workflow.",
  },
  {
    q: "Can I use WhatsApp with RVYO?",
    a: "Yes. RVYO supports WhatsApp integration to help you stay connected with clients and teams.",
  },
  {
    q: "Can I connect my website enquiry form?",
    a: "Yes. RVYO supports Custom Website Form integration so you can capture enquiries directly into your lead workflow.",
  },
  {
    q: "Do I need technical knowledge to connect integrations?",
    a: "No. RVYO integrations are designed to be simple to connect and manage from your workspace.",
  },
  {
    q: "Is there an additional cost for integrations?",
    a: "Integration availability and pricing depend on your RVYO plan. Please check the pricing page or contact our team for details.",
  },
];

export type IntegrationDetail = {
  slug: IntegrationSlug;
  name: string;
  subtitle: string;
  cta: string;
  setupTag: string;
  setupTitle: string;
  setupText: string;
  steps: { title: string; text: string }[];
  moreTag: string;
  moreTitle: string;
  moreText: string;
  cards: { name: string; text: string }[];
  faqTag: string;
  faqTitle: string;
  faqs: { q: string; a: string }[];
  helpTitle: string;
  helpText: string;
  helpCta: string;
};

export const INTEGRATION_DETAILS: Record<IntegrationSlug, IntegrationDetail> = {
  razorpay: {
    slug: "razorpay",
    name: "Razorpay",
    subtitle:
      "Connect Razorpay to RVYO to collect project payments and keep your business financials connected in one place.",
    cta: "Connect in Minutes",
    setupTag: "Simple Setup",
    setupTitle: "Live in three steps",
    setupText:
      "Connect Razorpay to RVYO and start managing project payments from one connected workspace.",
    steps: [
      {
        title: "Open Integrations",
        text: "Go to the Integrations module in your RVYO workspace and select Razorpay.",
      },
      {
        title: "Connect Razorpay",
        text: "Follow the on-screen instructions to securely connect your Razorpay account and authorise the integration.",
      },
      {
        title: "Start Collecting",
        text: "Once connected, use Razorpay to collect project payments and keep your financial workflow connected.",
      },
    ],
    moreTag: "More Connections",
    moreTitle: "Connect your business tools",
    moreText:
      "RVYO connects with the platforms you already use to capture leads, communicate with clients, collect payments, and run your design business.",
    cards: [
      {
        name: "WhatsApp",
        text: "Stay connected with clients, teams, and vendors through WhatsApp while working within your RVYO workflow.",
      },
      {
        name: "Meta Ads",
        text: "Bring Meta Ads leads into RVYO and manage them from enquiry to project.",
      },
      {
        name: "Google Ads",
        text: "Capture Google Ads leads and track them through your RVYO workflow.",
      },
    ],
    faqTag: "Razorpay Integration",
    faqTitle: "Everything you need to know",
    faqs: [
      {
        q: "What does the Razorpay integration do?",
        a: "The Razorpay integration helps you collect project payments and track transactions within your RVYO workflow.",
      },
      {
        q: "How do I connect Razorpay to RVYO?",
        a: "Go to the Integrations module, select Razorpay, and follow the on-screen instructions to securely connect your account.",
      },
      {
        q: "Is the Razorpay connection secure?",
        a: "Yes. RVYO uses a secure connection process and requires your authorisation before the integration is enabled.",
      },
      {
        q: "Can I collect payments through Razorpay?",
        a: "Yes. Once connected, you can use Razorpay to collect project payments and keep your financial workflow connected.",
      },
      {
        q: "Can I track payments in RVYO?",
        a: "Yes. RVYO helps you keep payment records connected to your projects and business workflow.",
      },
      {
        q: "Do I need technical knowledge to connect Razorpay?",
        a: "No. The integration is designed to be simple to connect and manage from your RVYO workspace.",
      },
      {
        q: "What other integrations does RVYO support?",
        a: "RVYO supports integrations with Razorpay, Meta Ads, Google Ads, WhatsApp, Email, and Custom Website Forms.",
      },
    ],
    helpTitle: "Still have a question?",
    helpText:
      "Our team is here to help you connect Razorpay and get the most out of your RVYO workspace.",
    helpCta: "Talk to Our Team",
  },
  "meta-ads": {
    slug: "meta-ads",
    name: "Meta Ads",
    subtitle:
      "Connect Meta Ads to RVYO to bring your ad leads into one connected workflow and manage them from enquiry to project.",
    cta: "Connect in Minutes",
    setupTag: "Simple Setup",
    setupTitle: "Live in three steps",
    setupText:
      "Connect Meta Ads to RVYO and start managing your ad leads from one connected workspace.",
    steps: [
      {
        title: "Open Integrations",
        text: "Go to the Integrations module in your RVYO workspace and select Meta Ads.",
      },
      {
        title: "Connect Meta Ads",
        text: "Follow the on-screen instructions to securely connect your Meta Ads account and authorise the integration.",
      },
      {
        title: "Start Managing Leads",
        text: "Once connected, bring your Meta Ads leads into RVYO and manage them from enquiry to project.",
      },
    ],
    moreTag: "More Connections",
    moreTitle: "Connect your business tools",
    moreText:
      "RVYO connects with the platforms you already use to capture leads, communicate with clients, collect payments, and run your design business.",
    cards: [
      {
        name: "Razorpay",
        text: "Collect project payments and track transactions directly through RVYO.",
      },
      {
        name: "WhatsApp",
        text: "Stay connected with clients, teams, and vendors through WhatsApp while working within your RVYO workflow.",
      },
      {
        name: "Google Ads",
        text: "Capture Google Ads leads and track them through your RVYO workflow.",
      },
    ],
    faqTag: "Meta Ads Integration",
    faqTitle: "Everything you need to know",
    faqs: [
      {
        q: "What does the Meta Ads integration do?",
        a: "The Meta Ads integration helps you bring your Meta Ads leads into RVYO and manage them from enquiry to project.",
      },
      {
        q: "How do I connect Meta Ads to RVYO?",
        a: "Go to the Integrations module, select Meta Ads, and follow the on-screen instructions to securely connect your account.",
      },
      {
        q: "Is the Meta Ads connection secure?",
        a: "Yes. RVYO uses a secure connection process and requires your authorisation before the integration is enabled.",
      },
      {
        q: "Can I capture leads from Meta Ads?",
        a: "Yes. Once connected, you can bring your Meta Ads leads into RVYO and manage them in one place.",
      },
      {
        q: "Can I track leads from Meta Ads in RVYO?",
        a: "Yes. RVYO helps you keep your Meta Ads leads connected to your lead and project workflow.",
      },
      {
        q: "Do I need technical knowledge to connect Meta Ads?",
        a: "No. The integration is designed to be simple to connect and manage from your RVYO workspace.",
      },
      {
        q: "What other integrations does RVYO support?",
        a: "RVYO supports integrations with Razorpay, Meta Ads, Google Ads, WhatsApp, Email, and Custom Website Forms.",
      },
    ],
    helpTitle: "Still have a question?",
    helpText:
      "Our team is here to help you connect Meta Ads and get the most out of your RVYO workspace.",
    helpCta: "Talk to Our Team",
  },
  "google-ads": {
    slug: "google-ads",
    name: "Google Ads",
    subtitle:
      "Connect Google Ads to RVYO to capture your ad leads and manage them from enquiry to project in one connected workflow.",
    cta: "Connect in Minutes",
    setupTag: "Simple Setup",
    setupTitle: "Live in three steps",
    setupText:
      "Connect Google Ads to RVYO and start managing your ad leads from one connected workspace.",
    steps: [
      {
        title: "Open Integrations",
        text: "Go to the Integrations module in your RVYO workspace and select Google Ads.",
      },
      {
        title: "Connect Google Ads",
        text: "Follow the on-screen instructions to securely connect your Google Ads account and authorise the integration.",
      },
      {
        title: "Start Managing Leads",
        text: "Once connected, bring your Google Ads leads into RVYO and manage them from enquiry to project.",
      },
    ],
    moreTag: "More Connections",
    moreTitle: "Connect your business tools",
    moreText:
      "RVYO connects with the platforms you already use to capture leads, communicate with clients, collect payments, and run your design business.",
    cards: [
      {
        name: "Razorpay",
        text: "Collect project payments and track transactions directly through RVYO.",
      },
      {
        name: "WhatsApp",
        text: "Stay connected with clients, teams, and vendors through WhatsApp while working within your RVYO workflow.",
      },
      {
        name: "Meta Ads",
        text: "Bring Meta Ads leads into RVYO and manage them from enquiry to project.",
      },
    ],
    faqTag: "Google Ads Integration",
    faqTitle: "Everything you need to know",
    faqs: [
      {
        q: "What does the Google Ads integration do?",
        a: "The Google Ads integration helps you capture your Google Ads leads and manage them within your RVYO workflow.",
      },
      {
        q: "How do I connect Google Ads to RVYO?",
        a: "Go to the Integrations module, select Google Ads, and follow the on-screen instructions to securely connect your account.",
      },
      {
        q: "Is the Google Ads connection secure?",
        a: "Yes. RVYO uses a secure connection process and requires your authorisation before the integration is enabled.",
      },
      {
        q: "Can I capture leads from Google Ads?",
        a: "Yes. Once connected, you can bring your Google Ads leads into RVYO and manage them in one place.",
      },
      {
        q: "Can I track leads from Google Ads in RVYO?",
        a: "Yes. RVYO helps you keep your Google Ads leads connected to your lead and project workflow.",
      },
      {
        q: "Do I need technical knowledge to connect Google Ads?",
        a: "No. The integration is designed to be simple to connect and manage from your RVYO workspace.",
      },
      {
        q: "What other integrations does RVYO support?",
        a: "RVYO supports integrations with Razorpay, Meta Ads, Google Ads, WhatsApp, Email, and Custom Website Forms.",
      },
    ],
    helpTitle: "Still have a question?",
    helpText:
      "Our team is here to help you connect Google Ads and get the most out of your RVYO workspace.",
    helpCta: "Talk to Our Team",
  },
  whatsapp: {
    slug: "whatsapp",
    name: "WhatsApp",
    subtitle:
      "Connect WhatsApp to RVYO to stay connected with clients, teams, and vendors—without leaving your business workflow.",
    cta: "Connect in Minutes",
    setupTag: "Simple Setup",
    setupTitle: "Live in three steps",
    setupText:
      "Connect WhatsApp to RVYO and start managing client communication from one connected workspace.",
    steps: [
      {
        title: "Open Integrations",
        text: "Go to the Integrations module in your RVYO workspace and select WhatsApp.",
      },
      {
        title: "Connect WhatsApp",
        text: "Follow the on-screen instructions to securely connect your WhatsApp account and authorise the integration.",
      },
      {
        title: "Start Communicating",
        text: "Once connected, use WhatsApp to stay connected with clients, teams, and vendors from within your RVYO workflow.",
      },
    ],
    moreTag: "More Connections",
    moreTitle: "Connect your business tools",
    moreText:
      "RVYO connects with the platforms you already use to capture leads, communicate with clients, collect payments, and run your design business.",
    cards: [
      {
        name: "Razorpay",
        text: "Collect project payments and track transactions directly through RVYO.",
      },
      {
        name: "Meta Ads",
        text: "Bring Meta Ads leads into RVYO and manage them from enquiry to project.",
      },
      {
        name: "Google Ads",
        text: "Capture Google Ads leads and track them through your RVYO workflow.",
      },
    ],
    faqTag: "WhatsApp Integration",
    faqTitle: "Everything you need to know",
    faqs: [
      {
        q: "What does the WhatsApp integration do?",
        a: "The WhatsApp integration helps you stay connected with clients, teams, and vendors through WhatsApp while working within your RVYO workflow.",
      },
      {
        q: "How do I connect WhatsApp to RVYO?",
        a: "Go to the Integrations module, select WhatsApp, and follow the on-screen instructions to securely connect your account.",
      },
      {
        q: "Is the WhatsApp connection secure?",
        a: "Yes. RVYO uses a secure connection process and requires your authorisation before the integration is enabled.",
      },
      {
        q: "Can I use WhatsApp to communicate with clients?",
        a: "Yes. Once connected, you can use WhatsApp to communicate with clients and keep business conversations connected to your workflow.",
      },
      {
        q: "Can I use WhatsApp to communicate with my team?",
        a: "Yes. RVYO’s WhatsApp integration helps you stay connected with your team and vendors as part of your business workflow.",
      },
      {
        q: "Do I need technical knowledge to connect WhatsApp?",
        a: "No. The integration is designed to be simple to connect and manage from your RVYO workspace.",
      },
      {
        q: "What other integrations does RVYO support?",
        a: "RVYO supports integrations with Razorpay, Meta Ads, Google Ads, WhatsApp, Email, and Custom Website Forms.",
      },
    ],
    helpTitle: "Still have a question?",
    helpText:
      "Our team is here to help you connect WhatsApp and get the most out of your RVYO workspace.",
    helpCta: "Talk to Our Team",
  },
  email: {
    slug: "email",
    name: "Email",
    subtitle:
      "Connect Email to RVYO to send proposals, updates, and business communication from one connected workflow.",
    cta: "Connect in Minutes",
    setupTag: "Simple Setup",
    setupTitle: "Live in three steps",
    setupText:
      "Connect Email to RVYO and keep your client and team communication connected in one place.",
    steps: [
      {
        title: "Open Integrations",
        text: "Go to the Integrations module in your RVYO workspace and select Email.",
      },
      {
        title: "Connect Email",
        text: "Follow the on-screen instructions to securely connect your email account and authorise the integration.",
      },
      {
        title: "Start Communicating",
        text: "Once connected, send proposals, updates, and business communication through email from within your RVYO workflow.",
      },
    ],
    moreTag: "More Connections",
    moreTitle: "Connect your business tools",
    moreText:
      "RVYO connects with the platforms you already use to capture leads, communicate with clients, collect payments, and run your design business.",
    cards: [
      {
        name: "Razorpay",
        text: "Collect project payments and track transactions directly through RVYO.",
      },
      {
        name: "WhatsApp",
        text: "Stay connected with clients, teams, and vendors through WhatsApp while working within your RVYO workflow.",
      },
      {
        name: "Meta Ads",
        text: "Bring Meta Ads leads into RVYO and manage them from enquiry to project.",
      },
    ],
    faqTag: "Email Integration",
    faqTitle: "Everything you need to know",
    faqs: [
      {
        q: "What does the Email integration do?",
        a: "The Email integration helps you send proposals, updates, and business communication through email from within your RVYO workflow.",
      },
      {
        q: "How do I connect Email to RVYO?",
        a: "Go to the Integrations module, select Email, and follow the on-screen instructions to securely connect your email account.",
      },
      {
        q: "Is the Email connection secure?",
        a: "Yes. RVYO uses a secure connection process and requires your authorisation before the integration is enabled.",
      },
      {
        q: "Can I send proposals through Email?",
        a: "Yes. Once connected, you can send proposals and business documents through email from within RVYO.",
      },
      {
        q: "Can I send project updates through Email?",
        a: "Yes. RVYO helps you keep client and team communication connected to your project workflow.",
      },
      {
        q: "Do I need technical knowledge to connect Email?",
        a: "No. The integration is designed to be simple to connect and manage from your RVYO workspace.",
      },
      {
        q: "What other integrations does RVYO support?",
        a: "RVYO supports integrations with Razorpay, Meta Ads, Google Ads, WhatsApp, Email, and Custom Website Forms.",
      },
    ],
    helpTitle: "Still have a question?",
    helpText:
      "Our team is here to help you connect Email and get the most out of your RVYO workspace.",
    helpCta: "Talk to Our Team",
  },
  "custom-website": {
    slug: "custom-website",
    name: "Custom Website Forms",
    subtitle:
      "Create custom forms, embed them on your website, and collect enquiries directly into your RVYO lead workflow.",
    cta: "Connect in Minutes",
    setupTag: "Simple Setup",
    setupTitle: "Live in three steps",
    setupText:
      "Create a form, customise the fields, and start collecting website enquiries directly into RVYO.",
    steps: [
      {
        title: "Create Forms",
        text: "Create a custom enquiry form in RVYO for your website, landing page, or campaign.",
      },
      {
        title: "Adjust Fields",
        text: "Add and arrange the fields you need, such as name, phone number, email, project type, and budget.",
      },
      {
        title: "Integrate & Collect Leads",
        text: "Embed the form on your website and start collecting enquiries directly into your RVYO lead workflow.",
      },
    ],
    moreTag: "More Connections",
    moreTitle: "Connect your business tools",
    moreText:
      "RVYO connects with the platforms you already use to capture leads, communicate with clients, collect payments, and run your design business.",
    cards: [
      {
        name: "Razorpay",
        text: "Collect project payments and track transactions directly through RVYO.",
      },
      {
        name: "WhatsApp",
        text: "Stay connected with clients, teams, and vendors through WhatsApp while working within your RVYO workflow.",
      },
      {
        name: "Meta Ads",
        text: "Bring Meta Ads leads into RVYO and manage them from enquiry to project.",
      },
    ],
    faqTag: "Custom Website Forms",
    faqTitle: "Everything you need to know",
    faqs: [
      {
        q: "What does the Custom Website Forms integration do?",
        a: "The Custom Website Forms integration helps you create forms, embed them on your website, and collect enquiries directly into your RVYO lead workflow.",
      },
      {
        q: "How do I create a custom form in RVYO?",
        a: "Go to the Integrations module, select Custom Website Forms, and follow the on-screen instructions to create and customise your form.",
      },
      {
        q: "Can I customise the form fields?",
        a: "Yes. You can add and arrange fields such as name, phone number, email, project type, budget, and message.",
      },
      {
        q: "Can I embed the form on my website?",
        a: "Yes. Once your form is ready, you can integrate it with your website and start collecting enquiries.",
      },
      {
        q: "Where do website enquiries go in RVYO?",
        a: "Website enquiries are collected directly into your RVYO lead workflow, so you can manage and follow up on them from one place.",
      },
      {
        q: "Do I need technical knowledge to create a form?",
        a: "No. The form builder is designed to be simple to create, customise, and integrate from your RVYO workspace.",
      },
      {
        q: "What other integrations does RVYO support?",
        a: "RVYO supports integrations with Razorpay, Meta Ads, Google Ads, WhatsApp, Email, and Custom Website Forms.",
      },
    ],
    helpTitle: "Still have a question?",
    helpText:
      "Our team is here to help you create and connect your Custom Website Form and get the most out of your RVYO workspace.",
    helpCta: "Talk to Our Team",
  },
};
