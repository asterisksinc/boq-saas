/**
 * RVYO legal pages. Generated from "RVYO - WEBSITE COPY NOV" (Legal Pages tab): drafting notes, citation tags and
 * lawyer-review reminders are left out, and "BOQ Builder" reads RVYO. Placeholders such as [Insert Legal Entity Name]
 * are filled from lib/legal/details.ts.
 */

export type LegalBlock =
  | { t: "h2" | "h3" | "h4"; text: string }
  | { t: "p"; html: string }
  | { t: "ul" | "ol"; items: string[] }
  | { t: "table"; head: string[]; rows: string[][] };

export type LegalPolicy = {
  eyebrow: string;
  title: string;
  intro: string;
  effectiveDate: string;
  lastUpdated: string;
  blocks: LegalBlock[];
};

export const LEGAL_POLICIES = {
  "privacy-policy": {
    "eyebrow": "Privacy Policy",
    "title": "How we protect your information",
    "intro": "How RVYO collects, uses, stores, shares and protects your personal and business data.",
    "effectiveDate": "01 December 2026",
    "lastUpdated": "01 December 2026",
    "blocks": [
      {
        "t": "h2",
        "text": "1. Introduction"
      },
      {
        "t": "p",
        "html": "Welcome to RVYO (\"we\", \"us\", \"our\", or \"the Platform\"). We are committed to protecting your privacy and ensuring the security of your personal and business data. This Privacy Policy explains how we collect, use, store, share, and protect information when you access or use our RVYO platform, website, and related services (collectively, the \"Services\")."
      },
      {
        "t": "p",
        "html": "RVYO is a construction technology platform that enables builders, contractors, estimators, architects, and construction professionals to create Bills of Quantities (BOQs), manage project costing, generate proposals, issue invoices, track project activities, and collaborate with clients and team members."
      },
      {
        "t": "p",
        "html": "By accessing or using our Services, you acknowledge that you have read and understood this Privacy Policy. If you do not agree with the practices described in this policy, please do not use our Services."
      },
      {
        "t": "h2",
        "text": "2. Scope and Application"
      },
      {
        "t": "p",
        "html": "This Privacy Policy applies to:"
      },
      {
        "t": "ul",
        "items": [
          "<b>Website visitors:</b> Individuals who visit our website at [insert website URL].",
          "<b>Registered users:</b> Individuals who create accounts and use the RVYO platform.",
          "<b>Organisation administrators:</b> Individuals who manage organisational accounts, teams, and subscriptions.",
          "<b>Team members:</b> Individuals invited to join organisations and collaborate on projects.",
          "<b>Clients and external collaborators:</b> Individuals who interact with organisation projects through client portals, proposals, invoices, or approvals.",
          "<b>Prospects and leads:</b> Individuals who request demos, contact our sales team, or subscribe to marketing communications.",
          "<b>Job applicants:</b> Individuals who apply for employment opportunities with RVYO."
        ]
      },
      {
        "t": "p",
        "html": "This policy does not apply to:"
      },
      {
        "t": "ul",
        "items": [
          "<b>Customer data processed on behalf of organisations:</b> When organisations use RVYO to manage their own projects, BOQs, proposals, invoices, and client data, we act as a data processor on behalf of the organisation (the data controller). The organisation's own privacy policy governs how they collect and use personal data. We process such data only in accordance with the organisation's instructions and our Data Processing Agreement (DPA).",
          "<b>Third-party websites and services:</b> Our Services may contain links to third-party websites, integrations, or services. We are not responsible for the privacy practices of those third parties. We encourage you to review their privacy policies."
        ]
      },
      {
        "t": "h2",
        "text": "3. Information We Collect"
      },
      {
        "t": "p",
        "html": "We collect and process different categories of information depending on how you interact with our Services."
      },
      {
        "t": "h3",
        "text": "3.1 Information You Provide Directly"
      },
      {
        "t": "h4",
        "text": "Account and Registration Information"
      },
      {
        "t": "p",
        "html": "When you create an account or register for our Services, we may collect:"
      },
      {
        "t": "ul",
        "items": [
          "Full name",
          "Email address",
          "Password (encrypted)",
          "Phone number",
          "Job title or role",
          "Company or organisation name",
          "Organisation domain",
          "Billing address",
          "Tax identification number (e.g., GST, VAT)",
          "Profile photograph or avatar"
        ]
      },
      {
        "t": "h4",
        "text": "Organisation and Billing Information"
      },
      {
        "t": "p",
        "html": "When you create or manage an organisational account, we may collect:"
      },
      {
        "t": "ul",
        "items": [
          "Organisation legal name",
          "Organisation domain and website",
          "Organisation address",
          "Contact email and phone number",
          "Billing contact details",
          "Payment method information (processed by payment providers; we do not store full card numbers)",
          "Subscription plan and billing cycle",
          "Invoice and payment history",
          "Tax and compliance information"
        ]
      },
      {
        "t": "h4",
        "text": "Project and Business Data"
      },
      {
        "t": "p",
        "html": "When you use RVYO to manage projects, BOQs, proposals, invoices, and documents, you may upload or enter:"
      },
      {
        "t": "ul",
        "items": [
          "Project names, descriptions, and details",
          "BOQ items, quantities, rates, and costing data",
          "Material specifications and supplier information",
          "Proposal content, terms, and pricing",
          "Invoice details, payment terms, and client information",
          "Document files (PDFs, images, spreadsheets, drawings)",
          "Task descriptions, assignments, and progress updates",
          "Approval requests, feedback, and client communications",
          "Team member information and role assignments",
          "Client contact details and communication preferences"
        ]
      },
      {
        "t": "p",
        "html": "<b>Important:</b> You are responsible for ensuring that you have the legal right to share any personal data you upload to RVYO. We act as a data processor for this information and process it only on your instructions."
      },
      {
        "t": "h4",
        "text": "Communication and Support Information"
      },
      {
        "t": "p",
        "html": "When you contact our support team, request demos, or communicate with us, we may collect:"
      },
      {
        "t": "ul",
        "items": [
          "Name and contact details",
          "Message content and attachments",
          "Support ticket history",
          "Demo request information",
          "Feedback and survey responses",
          "Email correspondence with our team"
        ]
      },
      {
        "t": "h4",
        "text": "Marketing and Preferences"
      },
      {
        "t": "p",
        "html": "When you subscribe to marketing communications or manage your preferences, we may collect:"
      },
      {
        "t": "ul",
        "items": [
          "Email address",
          "Communication preferences",
          "Subscription status",
          "Marketing interaction data (e.g., email opens, link clicks)"
        ]
      },
      {
        "t": "h4",
        "text": "Job Application Information"
      },
      {
        "t": "p",
        "html": "When you apply for employment opportunities, we may collect:"
      },
      {
        "t": "ul",
        "items": [
          "Resume or CV",
          "Cover letter",
          "Work history and education",
          "References and recommendations",
          "Portfolio or work samples",
          "Interview notes and assessments"
        ]
      },
      {
        "t": "h3",
        "text": "3.2 Information Collected Automatically"
      },
      {
        "t": "h4",
        "text": "Usage and Analytics Data"
      },
      {
        "t": "p",
        "html": "When you access or use our Services, we automatically collect:"
      },
      {
        "t": "ul",
        "items": [
          "IP address and device information",
          "Browser type and version",
          "Operating system",
          "Referring website or source",
          "Pages visited and time spent",
          "Clicks, interactions, and navigation patterns",
          "Features used and frequency of use",
          "Session duration and timestamps",
          "Error logs and crash reports",
          "Performance metrics and load times"
        ]
      },
      {
        "t": "h4",
        "text": "Cookies and Similar Technologies"
      },
      {
        "t": "p",
        "html": "We use cookies, web beacons, pixels, and similar technologies to:"
      },
      {
        "t": "ul",
        "items": [
          "Remember your login session and preferences",
          "Personalise your experience",
          "Analyse usage patterns and improve our Services",
          "Serve relevant marketing communications",
          "Prevent fraud and enhance security"
        ]
      },
      {
        "t": "p",
        "html": "For more information about our use of cookies, please see our Cookie Policy."
      },
      {
        "t": "h4",
        "text": "Location Data"
      },
      {
        "t": "p",
        "html": "We may collect approximate location data based on your IP address to:"
      },
      {
        "t": "ul",
        "items": [
          "Provide region-specific features and content",
          "Comply with geographic data residency requirements",
          "Detect and prevent fraudulent activity"
        ]
      },
      {
        "t": "p",
        "html": "We do not collect precise geolocation data unless you explicitly enable it for specific features."
      },
      {
        "t": "h3",
        "text": "3.3 Information from Third Parties"
      },
      {
        "t": "p",
        "html": "We may receive information about you from third-party sources, including:"
      },
      {
        "t": "ul",
        "items": [
          "<b>Social media platforms:</b> When you connect or log in via social media accounts (e.g., Google, LinkedIn, Microsoft).",
          "<b>Payment processors:</b> When you make payments or update billing information (e.g., Stripe, Razorpay).",
          "<b>Integration providers:</b> When you connect third-party integrations (e.g., Meta Lead Forms, Google Ads, WhatsApp Business, Zapier).",
          "<b>Marketing and analytics providers:</b> When you interact with our ads or marketing campaigns (e.g., Google Ads, Meta Ads, LinkedIn Ads).",
          "<b>Identity verification services:</b> When we verify your identity or organisation for security or compliance purposes.",
          "<b>Publicly available sources:</b> When we enrich organisational or contact data from public databases or business registries."
        ]
      },
      {
        "t": "h2",
        "text": "4. How We Use Your Information"
      },
      {
        "t": "p",
        "html": "We use the information we collect for the following purposes, each with a corresponding legal basis under applicable data protection laws (e.g., GDPR, CCPA, PDPA):"
      },
      {
        "t": "h3",
        "text": "4.1 To Provide and Maintain Our Services"
      },
      {
        "t": "p",
        "html": "<b>Legal Basis:</b> Performance of a Contract (GDPR Art. 6(1)(b))"
      },
      {
        "t": "p",
        "html": "We use your information to:"
      },
      {
        "t": "ul",
        "items": [
          "Create and manage your account and organisational workspace.",
          "Enable you to create BOQs, manage projects, generate proposals, issue invoices, and collaborate with team members and clients.",
          "Process payments, issue invoices, and manage subscriptions.",
          "Provide customer support and respond to your inquiries.",
          "Send service-related communications (e.g., account verification, password resets, billing notifications, security alerts).",
          "Maintain and improve the functionality, performance, and security of our Services."
        ]
      },
      {
        "t": "h3",
        "text": "4.2 To Communicate With You"
      },
      {
        "t": "p",
        "html": "<b>Legal Basis:</b> Legitimate Interests (GDPR Art. 6(1)(f)) or Consent (GDPR Art. 6(1)(a))"
      },
      {
        "t": "p",
        "html": "We use your information to:"
      },
      {
        "t": "ul",
        "items": [
          "Send you updates, announcements, and administrative messages related to your account or our Services.",
          "Respond to your support requests, demo inquiries, or contact form submissions.",
          "Notify you of changes to our Services, terms, or policies.",
          "Invite you to participate in surveys, feedback sessions, or beta programs.",
          "Send marketing communications about new features, products, or promotions (only with your consent where required by law)."
        ]
      },
      {
        "t": "p",
        "html": "You can opt out of marketing communications at any time by clicking the \"unsubscribe\" link in our emails or contacting us at [Insert Privacy Email]."
      },
      {
        "t": "h3",
        "text": "4.3 To Improve and Personalise Our Services"
      },
      {
        "t": "p",
        "html": "<b>Legal Basis:</b> Legitimate Interests (GDPR Art. 6(1)(f))"
      },
      {
        "t": "p",
        "html": "We use your information to:"
      },
      {
        "t": "ul",
        "items": [
          "Analyse usage patterns and user behaviour to improve our Services.",
          "Personalise your experience based on your preferences, role, and usage history.",
          "Test new features, designs, and functionality.",
          "Conduct research and development to enhance our platform.",
          "Generate aggregated, anonymised insights about platform usage and trends."
        ]
      },
      {
        "t": "h3",
        "text": "4.4 To Ensure Security and Prevent Fraud"
      },
      {
        "t": "p",
        "html": "<b>Legal Basis:</b> Legitimate Interests (GDPR Art. 6(1)(f)) or Legal Obligation (GDPR Art. 6(1)(c))"
      },
      {
        "t": "p",
        "html": "We use your information to:"
      },
      {
        "t": "ul",
        "items": [
          "Monitor and detect suspicious activity, unauthorised access, or security incidents.",
          "Verify your identity and organisational affiliation.",
          "Prevent fraud, abuse, spam, and malicious activity.",
          "Enforce our Terms of Service and other policies.",
          "Comply with legal and regulatory obligations related to security and fraud prevention."
        ]
      },
      {
        "t": "h3",
        "text": "4.5 To Comply With Legal Obligations"
      },
      {
        "t": "p",
        "html": "<b>Legal Basis:</b> Legal Obligation (GDPR Art. 6(1)(c))"
      },
      {
        "t": "p",
        "html": "We use your information to:"
      },
      {
        "t": "ul",
        "items": [
          "Comply with applicable laws, regulations, and legal processes (e.g., tax, accounting, data protection, employment laws).",
          "Respond to lawful requests from public authorities, courts, or law enforcement.",
          "Maintain records required by law (e.g., invoicing, tax, employment records).",
          "Report and disclose information as required by law or to protect our rights and interests."
        ]
      },
      {
        "t": "h3",
        "text": "4.6 For Marketing and Advertising"
      },
      {
        "t": "p",
        "html": "<b>Legal Basis:</b> Consent (GDPR Art. 6(1)(a)) or Legitimate Interests (GDPR Art. 6(1)(f))"
      },
      {
        "t": "p",
        "html": "We use your information to:"
      },
      {
        "t": "ul",
        "items": [
          "Send you marketing communications about our products, services, and promotions (only with your consent where required by law).",
          "Serve you relevant advertisements on our website or third-party platforms.",
          "Measure the effectiveness of our marketing campaigns.",
          "Personalise advertising content based on your interests and behaviour."
        ]
      },
      {
        "t": "p",
        "html": "You can opt out of marketing communications and targeted advertising at any time by adjusting your preferences in your account settings or contacting us."
      },
      {
        "t": "h3",
        "text": "4.7 For Employment Purposes"
      },
      {
        "t": "p",
        "html": "<b>Legal Basis:</b> Consent (GDPR Art. 6(1)(a)) or Legitimate Interests (GDPR Art. 6(1)(f))"
      },
      {
        "t": "p",
        "html": "We use job application information to:"
      },
      {
        "t": "ul",
        "items": [
          "Evaluate your qualifications and suitability for employment.",
          "Communicate with you about your application and interview process.",
          "Conduct background checks and reference checks (with your consent).",
          "Maintain records of job applications for future opportunities."
        ]
      },
      {
        "t": "h2",
        "text": "5. How We Share Your Information"
      },
      {
        "t": "p",
        "html": "We do not sell, rent, or trade your personal information to third parties. We may share your information in the following circumstances:"
      },
      {
        "t": "h3",
        "text": "5.1 With Your Consent"
      },
      {
        "t": "p",
        "html": "We may share your information with third parties when you explicitly consent to such sharing. For example:"
      },
      {
        "t": "ul",
        "items": [
          "When you connect third-party integrations (e.g., Meta Lead Forms, Google Ads, WhatsApp Business, Zapier).",
          "When you choose to share project data or documents with clients, collaborators, or external stakeholders.",
          "When you participate in public forums, communities, or testimonials."
        ]
      },
      {
        "t": "h3",
        "text": "5.2 With Service Providers and Processors"
      },
      {
        "t": "p",
        "html": "We engage third-party service providers and processors to help us operate, maintain, and improve our Services. These providers may have access to your information only to perform specific tasks on our behalf and are obligated to protect your information in accordance with this Privacy Policy and applicable data protection laws."
      },
      {
        "t": "p",
        "html": "Our service providers include:"
      },
      {
        "t": "ul",
        "items": [
          "<b>Cloud hosting and infrastructure:</b> [e.g., AWS, Google Cloud, Microsoft Azure]",
          "<b>Payment processing:</b> [e.g., Stripe, Razorpay, PayPal]",
          "<b>Email and communications:</b> [e.g., SendGrid, Mailgun, Twilio]",
          "<b>Analytics and monitoring:</b> [e.g., Google Analytics, Mixpanel, Sentry]",
          "<b>Customer support:</b> [e.g., Intercom, Zendesk, Freshdesk]",
          "<b>Marketing and advertising:</b> [e.g., Google Ads, Meta Ads, LinkedIn Ads]",
          "<b>Identity verification and security:</b> [e.g., Auth0, Okta, Duo]",
          "<b>Data backup and disaster recovery:</b> [e.g., Backblaze, AWS Backup]"
        ]
      },
      {
        "t": "p",
        "html": "A current list of our subprocessors is available at [insert subprocessors URL] or upon request."
      },
      {
        "t": "h3",
        "text": "5.3 With Organisational Customers (Data Controllers)"
      },
      {
        "t": "p",
        "html": "When you use RVYO as part of an organisational account, your information (including project data, BOQs, proposals, invoices, and client details) may be accessible to:"
      },
      {
        "t": "ul",
        "items": [
          "Organisation administrators and team members.",
          "Clients and external collaborators invited by the organisation.",
          "Third-party integrations connected by the organisation."
        ]
      },
      {
        "t": "p",
        "html": "The organisation (as the data controller) determines how this information is used and shared. We process such information only on behalf of the organisation and in accordance with their instructions and our Data Processing Agreement (DPA)."
      },
      {
        "t": "h3",
        "text": "5.4 For Legal and Compliance Reasons"
      },
      {
        "t": "p",
        "html": "We may disclose your information if required by law or in response to valid requests from public authorities, courts, or law enforcement. We may also disclose information to:"
      },
      {
        "t": "ul",
        "items": [
          "Comply with legal obligations (e.g., tax, accounting, employment laws).",
          "Protect our rights, property, or safety, or the rights, property, or safety of our users or others.",
          "Prevent fraud, abuse, or illegal activity.",
          "Enforce our Terms of Service or other agreements."
        ]
      },
      {
        "t": "h3",
        "text": "5.5 In Connection with Business Transfers"
      },
      {
        "t": "p",
        "html": "In the event of a merger, acquisition, reorganisation, bankruptcy, or sale of assets, your information may be transferred as part of the transaction. We will notify you via email or prominent notice on our website before your information is transferred and becomes subject to a different privacy policy."
      },
      {
        "t": "h3",
        "text": "5.6 Aggregated and Anonymised Data"
      },
      {
        "t": "p",
        "html": "We may create aggregated, anonymised, or de-identified data from your information and share it with third parties for research, analytics, marketing, or business development purposes. This data cannot reasonably be used to identify you."
      },
      {
        "t": "h2",
        "text": "6. Data Retention"
      },
      {
        "t": "p",
        "html": "We retain your personal information only for as long as necessary to fulfil the purposes described in this Privacy Policy, unless a longer retention period is required by law."
      },
      {
        "t": "h3",
        "text": "6.1 Account and Organisation Data"
      },
      {
        "t": "ul",
        "items": [
          "<b>Active accounts:</b> Retained for as long as your account or organisational subscription is active.",
          "<b>Inactive accounts:</b> Retained for 90 days after account closure to allow for data export or restoration, then deleted.",
          "<b>Trial accounts:</b> Retained for the duration of the trial period plus 30 days, then deleted if not converted to a paid subscription."
        ]
      },
      {
        "t": "h3",
        "text": "6.2 Project and Business Data"
      },
      {
        "t": "ul",
        "items": [
          "<b>Active projects:</b> Retained for as long as the project is active or the organisation's subscription is active.",
          "<b>Archived projects:</b> Retained for up to 7 years after project completion, or as required by law or organisational policy.",
          "<b>BOQs, proposals, invoices:</b> Retained for up to 7 years after creation, or as required by tax, accounting, or legal obligations."
        ]
      },
      {
        "t": "h3",
        "text": "6.3 Billing and Payment Data"
      },
      {
        "t": "ul",
        "items": [
          "<b>Invoices and payment records:</b> Retained for up to 7 years, or as required by tax and accounting laws.",
          "<b>Payment method information:</b> Retained only as long as necessary to process payments and manage subscriptions. Full card numbers are never stored by us; they are tokenised and stored by payment processors."
        ]
      },
      {
        "t": "h3",
        "text": "6.4 Communication and Support Data"
      },
      {
        "t": "ul",
        "items": [
          "<b>Support tickets and correspondence:</b> Retained for up to 3 years after resolution, or as needed to provide support and improve our Services.",
          "<b>Demo requests and inquiries:</b> Retained for up to 24 months, or until you withdraw consent."
        ]
      },
      {
        "t": "h3",
        "text": "6.5 Marketing Data"
      },
      {
        "t": "ul",
        "items": [
          "<b>Marketing preferences and subscription status:</b> Retained until you withdraw consent or opt out.",
          "<b>Marketing interaction data:</b> Retained for up to 24 months for analytics and campaign optimisation."
        ]
      },
      {
        "t": "h3",
        "text": "6.6 Job Application Data"
      },
      {
        "t": "ul",
        "items": [
          "<b>Unsuccessful applications:</b> Retained for up to 12 months, or longer with your consent for future opportunities.",
          "<b>Successful applications:</b> Retained as part of your employment records for the duration of employment plus applicable legal retention periods."
        ]
      },
      {
        "t": "h3",
        "text": "6.7 Usage and Analytics Data"
      },
      {
        "t": "ul",
        "items": [
          "<b>Usage logs and analytics:</b> Retained for up to 24 months for analysis, security, and improvement purposes.",
          "<b>Aggregated and anonymised data:</b> May be retained indefinitely for research and business intelligence."
        ]
      },
      {
        "t": "h3",
        "text": "6.8 Deletion and Export"
      },
      {
        "t": "p",
        "html": "You can request deletion or export of your data at any time by contacting us at [Insert Privacy Email] or using the data export and deletion features in your account settings. We will respond to your request within 30 days, subject to applicable legal exceptions."
      },
      {
        "t": "h2",
        "text": "7. Data Security"
      },
      {
        "t": "p",
        "html": "We implement appropriate technical and organisational measures to protect your personal information against unauthorised access, alteration, disclosure, or destruction. These measures include:"
      },
      {
        "t": "ul",
        "items": [
          "<b>Encryption:</b> Data in transit is encrypted using TLS/SSL. Data at rest is encrypted using industry-standard encryption algorithms.",
          "<b>Access controls:</b> Access to personal data is restricted to authorised personnel on a need-to-know basis, with multi-factor authentication and role-based access controls.",
          "<b>Network security:</b> Firewalls, intrusion detection systems, and regular security monitoring to protect our infrastructure.",
          "<b>Application security:</b> Regular security testing, vulnerability assessments, and code reviews to identify and remediate security issues.",
          "<b>Data minimisation:</b> We collect and retain only the data necessary for the purposes described in this policy.",
          "<b>Incident response:</b> Established procedures to detect, respond to, and notify affected parties in the event of a data breach or security incident.",
          "<b>Employee training:</b> Regular training for employees on data protection, security best practices, and privacy obligations.",
          "<b>Third-party assessments:</b> Regular audits and assessments of service providers and subprocessors to ensure compliance with security and privacy requirements."
        ]
      },
      {
        "t": "p",
        "html": "While we strive to protect your personal information, no method of transmission over the internet or electronic storage is 100% secure. We cannot guarantee absolute security, but we will notify you and take appropriate steps in the event of a data breach."
      },
      {
        "t": "h2",
        "text": "8. International Data Transfers"
      },
      {
        "t": "p",
        "html": "RVYO operates globally, and your information may be transferred to, stored, and processed in countries other than your own. These countries may have data protection laws that differ from those of your country."
      },
      {
        "t": "p",
        "html": "We ensure that appropriate safeguards are in place for international data transfers, including:"
      },
      {
        "t": "ul",
        "items": [
          "<b>Standard Contractual Clauses (SCCs):</b> We use SCCs approved by relevant data protection authorities for transfers from the European Economic Area (EEA) and United Kingdom to countries without adequate data protection laws.",
          "<b>Data Processing Agreements (DPAs):</b> We enter into DPAs with service providers and subprocessors to ensure they protect your data in accordance with applicable laws.",
          "<b>Certification frameworks:</b> Where applicable, we rely on certification frameworks such as the EU-U.S. Data Privacy Framework for transfers to the United States.",
          "<b>Data residency options:</b> For enterprise customers, we may offer data residency options to store data in specific geographic regions."
        ]
      },
      {
        "t": "p",
        "html": "By using our Services, you consent to the transfer of your information to countries outside your own, including the United States, India, and other jurisdictions where we operate."
      },
      {
        "t": "h2",
        "text": "9. Your Rights and Choices"
      },
      {
        "t": "p",
        "html": "Depending on your location and applicable data protection laws, you may have the following rights regarding your personal information:"
      },
      {
        "t": "h3",
        "text": "9.1 Right to Access"
      },
      {
        "t": "p",
        "html": "You have the right to request a copy of the personal information we hold about you. You can access much of this information directly through your account settings or by contacting us."
      },
      {
        "t": "h3",
        "text": "9.2 Right to Rectification"
      },
      {
        "t": "p",
        "html": "You have the right to request correction of inaccurate or incomplete personal information. You can update your information through your account settings or by contacting us."
      },
      {
        "t": "h3",
        "text": "9.3 Right to Erasure (Right to be Forgotten)"
      },
      {
        "t": "p",
        "html": "You have the right to request deletion of your personal information, subject to applicable legal exceptions (e.g., legal obligations, contractual requirements, legitimate interests). You can request deletion through your account settings or by contacting us."
      },
      {
        "t": "h3",
        "text": "9.4 Right to Restriction of Processing"
      },
      {
        "t": "p",
        "html": "You have the right to request restriction of processing your personal information in certain circumstances (e.g., if you contest the accuracy of the data, or if processing is unlawful but you oppose erasure)."
      },
      {
        "t": "h3",
        "text": "9.5 Right to Data Portability"
      },
      {
        "t": "p",
        "html": "You have the right to receive your personal information in a structured, commonly used, machine-readable format and to transmit that data to another controller. You can export your data through your account settings or by contacting us."
      },
      {
        "t": "h3",
        "text": "9.6 Right to Object"
      },
      {
        "t": "p",
        "html": "You have the right to object to processing of your personal information for certain purposes (e.g., direct marketing, profiling). You can opt out of marketing communications at any time by clicking the \"unsubscribe\" link in our emails or contacting us."
      },
      {
        "t": "h3",
        "text": "9.7 Right to Withdraw Consent"
      },
      {
        "t": "p",
        "html": "If we process your information based on your consent, you have the right to withdraw your consent at any time. Withdrawal of consent does not affect the lawfulness of processing before withdrawal."
      },
      {
        "t": "h3",
        "text": "9.8 Right to Lodge a Complaint"
      },
      {
        "t": "p",
        "html": "You have the right to lodge a complaint with a data protection authority if you believe our processing of your personal information violates applicable data protection laws."
      },
      {
        "t": "h3",
        "text": "9.9 How to Exercise Your Rights"
      },
      {
        "t": "p",
        "html": "To exercise your rights, please contact us at [Insert Privacy Email] or write to us at:"
      },
      {
        "t": "p",
        "html": "<b>RVYO<br> </b>Attn: Data Protection Officer<br> [Insert Company Address]<br> [Insert City, State, Postal Code]<br> [Insert Country]"
      },
      {
        "t": "p",
        "html": "We will respond to your request within 30 days, subject to applicable legal exceptions. We may need to verify your identity before processing your request."
      },
      {
        "t": "h3",
        "text": "9.10 California Privacy Rights (CCPA/CPRA)"
      },
      {
        "t": "p",
        "html": "If you are a California resident, you have additional rights under the California Consumer Privacy Act (CCPA) and California Privacy Rights Act (CPRA):"
      },
      {
        "t": "ul",
        "items": [
          "<b>Right to Know:</b> You have the right to know what personal information we collect, use, disclose, and sell.",
          "<b>Right to Delete:</b> You have the right to request deletion of your personal information.",
          "<b>Right to Opt-Out of Sale or Sharing:</b> We do not sell your personal information. You can opt out of sharing for targeted advertising by adjusting your preferences.",
          "<b>Right to Correct:</b> You have the right to correct inaccurate personal information.",
          "<b>Right to Limit Use of Sensitive Personal Information:</b> We do not use sensitive personal information for purposes that require limitation.",
          "<b>Non-Discrimination:</b> You have the right to non-discrimination for exercising your privacy rights."
        ]
      },
      {
        "t": "p",
        "html": "To exercise your California privacy rights, please contact us at [Insert Privacy Email] or visit our California Privacy Notice."
      },
      {
        "t": "h3",
        "text": "9.11 European Privacy Rights (GDPR)"
      },
      {
        "t": "p",
        "html": "If you are in the European Economic Area (EEA) or United Kingdom, you have the rights described above under GDPR. Our legal bases for processing your data include:"
      },
      {
        "t": "ul",
        "items": [
          "<b>Performance of a contract:</b> To provide our Services.",
          "<b>Consent:</b> For marketing and certain optional features.",
          "<b>Legitimate interests:</b> For security, fraud prevention, and service improvement.",
          "<b>Legal obligation:</b> For compliance with tax, accounting, and other laws."
        ]
      },
      {
        "t": "p",
        "html": "For more information, please see our European Privacy Notice."
      },
      {
        "t": "h2",
        "text": "10. Cookies and Tracking Technologies"
      },
      {
        "t": "p",
        "html": "We use cookies and similar technologies to enhance your experience, analyse usage, and serve relevant content. For detailed information about our use of cookies, please see our Cookie Policy."
      },
      {
        "t": "h3",
        "text": "10.1 Types of Cookies We Use"
      },
      {
        "t": "ul",
        "items": [
          "<b>Essential cookies:</b> Required for the functioning of our Services (e.g., login session, security).",
          "<b>Functional cookies:</b> Remember your preferences and settings (e.g., language, timezone).",
          "<b>Analytics cookies:</b> Help us understand how you use our Services (e.g., Google Analytics, Mixpanel).",
          "<b>Marketing cookies:</b> Used to serve relevant advertisements and measure campaign effectiveness (e.g., Google Ads, Meta Ads)."
        ]
      },
      {
        "t": "h3",
        "text": "10.2 Managing Cookies"
      },
      {
        "t": "p",
        "html": "You can manage your cookie preferences through your browser settings or our cookie consent banner. Please note that disabling certain cookies may affect the functionality of our Services."
      },
      {
        "t": "h2",
        "text": "11. Third-Party Integrations and Links"
      },
      {
        "t": "p",
        "html": "Our Services may integrate with third-party platforms and services (e.g., Meta Lead Forms, Google Ads, WhatsApp Business, Zapier, payment processors). When you connect or use these integrations, your information may be shared with those third parties in accordance with their privacy policies."
      },
      {
        "t": "p",
        "html": "We encourage you to review the privacy policies of any third-party services you interact with. We are not responsible for the privacy practices of third parties."
      },
      {
        "t": "h2",
        "text": "12. Children's Privacy"
      },
      {
        "t": "p",
        "html": "Our Services are not intended for children under the age of 18. We do not knowingly collect personal information from children. If we become aware that we have collected personal information from a child without parental consent, we will take steps to delete that information."
      },
      {
        "t": "h2",
        "text": "13. Changes to This Privacy Policy"
      },
      {
        "t": "p",
        "html": "We may update this Privacy Policy from time to time to reflect changes in our practices, technology, legal requirements, or other factors. We will notify you of material changes by:"
      },
      {
        "t": "ul",
        "items": [
          "Posting the updated policy on our website with a new \"Last Updated\" date.",
          "Sending you an email notification (for registered users).",
          "Displaying a prominent notice on our website or platform."
        ]
      },
      {
        "t": "p",
        "html": "We encourage you to review this Privacy Policy periodically to stay informed about how we protect your information."
      },
      {
        "t": "h2",
        "text": "14. Contact Us"
      },
      {
        "t": "p",
        "html": "If you have any questions, concerns, or requests regarding this Privacy Policy or our privacy practices, please contact us:"
      },
      {
        "t": "p",
        "html": "<b>By Email:<br> </b>[Insert Privacy Email]"
      },
      {
        "t": "p",
        "html": "<b>By Phone:<br> </b>[Insert Phone Number]"
      },
      {
        "t": "p",
        "html": "<b>By Mail:<br> </b>RVYO<br> Attn: Data Protection Officer<br> [Insert Company Address]<br> [Insert City, State, Postal Code]<br> [Insert Country]"
      },
      {
        "t": "p",
        "html": "<b>Data Protection Officer:<br> </b>[DPO Name]<br> [DPO Email]"
      },
      {
        "t": "h2",
        "text": "15. Additional Disclosures"
      },
      {
        "t": "h3",
        "text": "15.1 Data Controller and Processor Roles"
      },
      {
        "t": "ul",
        "items": [
          "<b>For website visitors, prospects, and marketing contacts:</b> RVYO acts as the data controller.",
          "<b>For registered users and organisational accounts:</b> RVYO acts as the data controller for account, billing, and usage data.",
          "<b>For project, BOQ, proposal, invoice, and client data entered by organisations:</b> RVYO acts as the data processor on behalf of the organisation (the data controller)."
        ]
      },
      {
        "t": "h3",
        "text": "15.2 Automated Decision-Making and Profiling"
      },
      {
        "t": "p",
        "html": "We do not use automated decision-making or profiling that produces legal or similarly significant effects on individuals. We may use automated tools for:"
      },
      {
        "t": "ul",
        "items": [
          "Fraud detection and prevention.",
          "Spam filtering and abuse prevention.",
          "Personalisation of user experience (e.g., recommended features, content)."
        ]
      },
      {
        "t": "p",
        "html": "You have the right to opt out of certain automated processing by contacting us."
      },
      {
        "t": "h3",
        "text": "15.3 Do Not Track Signals"
      },
      {
        "t": "p",
        "html": "Our Services do not currently respond to \"Do Not Track\" (DNT) signals from browsers. However, you can manage your tracking preferences through our cookie consent banner and browser settings."
      },
      {
        "t": "h3",
        "text": "15.4 Financial Incentives"
      },
      {
        "t": "p",
        "html": "We do not offer financial incentives for the collection, sale, or deletion of personal information. Any discounts or promotions offered are reasonably related to the value of your data."
      },
      {
        "t": "h2",
        "text": "16. Glossary"
      },
      {
        "t": "ul",
        "items": [
          "<b>Personal Data:</b> Any information that relates to an identified or identifiable individual.",
          "<b>Processing:</b> Any operation performed on personal data, including collection, use, storage, disclosure, and deletion.",
          "<b>Data Controller:</b> The entity that determines the purposes and means of processing personal data.",
          "<b>Data Processor:</b> The entity that processes personal data on behalf of the data controller.",
          "<b>Service Provider:</b> A third-party that processes personal data on our behalf for business purposes.",
          "<b>Subprocessor:</b> A third-party engaged by a service provider to process personal data.",
          "<b>Legitimate Interests:</b> A legal basis for processing personal data when it is necessary for our legitimate business interests, provided those interests are not overridden by your rights."
        ]
      },
      {
        "t": "p",
        "html": "Thank you for trusting RVYO with your data. We are committed to protecting your privacy and building a secure, transparent platform for the construction industry."
      }
    ]
  },
  "terms-of-service": {
    "eyebrow": "Terms of Service",
    "title": "The terms for using RVYO",
    "intro": "The agreement that governs your access to and use of the RVYO platform, website and services.",
    "effectiveDate": "[Insert Date]",
    "lastUpdated": "[Insert Date]",
    "blocks": [
      {
        "t": "p",
        "html": "These Terms of Service (“<b>Terms</b>”) govern your access to and use of the RVYO platform, website, mobile application, and related services (collectively, the “<b>Services</b>”) provided by <b>[Insert Legal Entity Name]</b> (“<b>RVYO</b>,” “<b>we</b>,” “<b>us</b>,” or “<b>our</b>”)."
      },
      {
        "t": "p",
        "html": "By creating an account, accessing, or using the Services, you agree to these Terms. If you do not agree, do not use the Services."
      },
      {
        "t": "h2",
        "text": "1. Definitions"
      },
      {
        "t": "p",
        "html": "In these Terms:"
      },
      {
        "t": "ul",
        "items": [
          "“<b>Account</b>” means the account created by you or your organisation to access the Services.",
          "“<b>User</b>” means any individual who accesses or uses the Services through an Account.",
          "“<b>Organisation</b>” means the business, company, studio, or entity that subscribes to the Services.",
          "“<b>Customer Data</b>” means data, content, documents, files, project information, client information, BOQs, invoices, images, and other materials submitted to or stored in the Services by you or your Users.",
          "“<b>Service Data</b>” means data generated through your use of the Services, including usage data, logs, diagnostics, and technical information.",
          "“<b>Subscription</b>” means your paid or free access to the Services under an applicable plan.",
          "“<b>Order Form</b>” means the signup flow, pricing page, invoice, quotation, or other document that identifies your Subscription, fees, and plan details.",
          "“<b>Documentation</b>” means RVYO’s user guides, help articles, product documentation, and support materials."
        ]
      },
      {
        "t": "h2",
        "text": "2. Eligibility and Account Responsibility"
      },
      {
        "t": "h3",
        "text": "2.1 Eligibility"
      },
      {
        "t": "p",
        "html": "You must be at least 18 years old and legally able to enter into a binding contract to use the Services."
      },
      {
        "t": "p",
        "html": "If you use the Services on behalf of an Organisation, you represent that you are authorised to accept these Terms on its behalf."
      },
      {
        "t": "h3",
        "text": "2.2 Account security"
      },
      {
        "t": "p",
        "html": "You are responsible for:"
      },
      {
        "t": "ul",
        "items": [
          "Maintaining the confidentiality of your login credentials.",
          "Restricting access to your Account and devices.",
          "Ensuring that Users under your Organisation comply with these Terms.",
          "Promptly notifying RVYO of unauthorised access or suspected security incidents."
        ]
      },
      {
        "t": "p",
        "html": "RVYO is not responsible for losses arising from unauthorised access caused by your failure to protect account credentials."
      },
      {
        "t": "h3",
        "text": "2.3 Accurate information"
      },
      {
        "t": "p",
        "html": "You agree to provide accurate, current, and complete information when creating an Account and to keep it updated."
      },
      {
        "t": "h2",
        "text": "3. Use of the Services"
      },
      {
        "t": "h3",
        "text": "3.1 Licence to use"
      },
      {
        "t": "p",
        "html": "Subject to your compliance with these Terms and applicable plan limits, RVYO grants you a limited, non-exclusive, non-transferable, revocable right to access and use the Services for your internal business purposes."
      },
      {
        "t": "h3",
        "text": "3.2 Permitted use"
      },
      {
        "t": "p",
        "html": "You may use the Services to:"
      },
      {
        "t": "ul",
        "items": [
          "Manage leads, clients, and projects.",
          "Create and manage BOQs, estimates, proposals, and invoices.",
          "Manage materials, vendors, procurement, and project workflows.",
          "Record and track expenses and payments.",
          "Create and share mood boards and business documents.",
          "Access reports, analytics, and project information.",
          "Use available integrations and communication tools."
        ]
      },
      {
        "t": "h3",
        "text": "3.3 User responsibilities"
      },
      {
        "t": "p",
        "html": "You are responsible for:"
      },
      {
        "t": "ul",
        "items": [
          "The accuracy, legality, and appropriateness of Customer Data.",
          "Obtaining necessary rights, permissions, and consents for Customer Data.",
          "Ensuring that your use of the Services complies with applicable laws.",
          "Managing access, roles, and permissions for your Users.",
          "Maintaining backups of Customer Data where required for your business continuity."
        ]
      },
      {
        "t": "h3",
        "text": "3.4 Prohibited use"
      },
      {
        "t": "p",
        "html": "You must not use the Services to:"
      },
      {
        "t": "ul",
        "items": [
          "Violate applicable laws, regulations, or third-party rights.",
          "Upload unlawful, infringing, misleading, defamatory, obscene, or harmful content.",
          "Upload malicious code, viruses, or harmful files.",
          "Attempt to gain unauthorised access to the Services or other user accounts.",
          "Interfere with, disrupt, or impair the Services.",
          "Reverse engineer, decompile, or attempt to extract source code, except where permitted by applicable law.",
          "Resell, sublicense, or provide the Services to third parties without RVYO’s written consent.",
          "Use the Services to send spam, unlawful marketing, or unsolicited communications.",
          "Misrepresent your identity or affiliation with RVYO."
        ]
      },
      {
        "t": "p",
        "html": "RVYO may suspend or terminate access where these restrictions are breached."
      },
      {
        "t": "h2",
        "text": "4. Customer Data"
      },
      {
        "t": "h3",
        "text": "4.1 Ownership"
      },
      {
        "t": "p",
        "html": "You retain ownership of Customer Data submitted to the Services."
      },
      {
        "t": "p",
        "html": "RVYO does not claim ownership of your Customer Data."
      },
      {
        "t": "h3",
        "text": "4.2 Licence to RVYO"
      },
      {
        "t": "p",
        "html": "You grant RVYO a limited, worldwide, non-exclusive licence to host, store, process, reproduce, transmit, and display Customer Data solely as necessary to provide, maintain, secure, support, and improve the Services."
      },
      {
        "t": "h3",
        "text": "4.3 Responsibility for Customer Data"
      },
      {
        "t": "p",
        "html": "You are responsible for ensuring that:"
      },
      {
        "t": "ul",
        "items": [
          "You have the legal right to submit Customer Data.",
          "You have obtained necessary consents from clients, employees, vendors, and other individuals.",
          "Customer Data does not infringe third-party rights.",
          "Customer Data complies with applicable laws and these Terms."
        ]
      },
      {
        "t": "h3",
        "text": "4.4 Data processing"
      },
      {
        "t": "p",
        "html": "Where RVYO processes personal data on your behalf, RVYO acts as a data processor and you act as a data fiduciary or controller, as applicable under Indian law."
      },
      {
        "t": "p",
        "html": "RVYO will process personal data only in accordance with your instructions, these Terms, and applicable law."
      },
      {
        "t": "h3",
        "text": "4.5 Data security"
      },
      {
        "t": "p",
        "html": "RVYO uses commercially reasonable technical and organisational measures to protect Customer Data."
      },
      {
        "t": "p",
        "html": "No method of transmission or storage is completely secure. You acknowledge that you use the Services at your own risk."
      },
      {
        "t": "h3",
        "text": "4.6 Data export and deletion"
      },
      {
        "t": "p",
        "html": "Subject to applicable plan features and legal requirements, you may export Customer Data through available export tools."
      },
      {
        "t": "p",
        "html": "Upon termination or expiration of your Subscription, RVYO may retain or delete Customer Data in accordance with its data-retention practices and applicable law."
      },
      {
        "t": "h2",
        "text": "5. Intellectual Property"
      },
      {
        "t": "h3",
        "text": "5.1 RVYO intellectual property"
      },
      {
        "t": "p",
        "html": "RVYO and its licensors own all rights, title, and interest in the Services, including:"
      },
      {
        "t": "ul",
        "items": [
          "Software.",
          "Platform architecture.",
          "User interface.",
          "Design.",
          "Branding.",
          "Logos.",
          "Content.",
          "Documentation.",
          "Improvements and updates."
        ]
      },
      {
        "t": "p",
        "html": "Except for the limited rights granted under these Terms, no rights are transferred to you."
      },
      {
        "t": "h3",
        "text": "5.2 Customer feedback"
      },
      {
        "t": "p",
        "html": "If you provide feedback, suggestions, or ideas regarding the Services, you grant RVYO a perpetual, worldwide, royalty-free licence to use such feedback to improve and develop the Services."
      },
      {
        "t": "h3",
        "text": "5.3 Restrictions"
      },
      {
        "t": "p",
        "html": "You must not:"
      },
      {
        "t": "ul",
        "items": [
          "Copy, modify, or create derivative works from the Services.",
          "Remove proprietary notices or branding.",
          "Use RVYO’s name, logo, or branding without written permission.",
          "Access the Services through unauthorised automated means."
        ]
      },
      {
        "t": "h2",
        "text": "6. Subscriptions, Fees, and Billing"
      },
      {
        "t": "h3",
        "text": "6.1 Plans"
      },
      {
        "t": "p",
        "html": "RVYO may offer Free and Paid plans. The features, limits, and pricing applicable to your plan are described on the pricing page, Order Form, or account billing section."
      },
      {
        "t": "h3",
        "text": "6.2 Fees"
      },
      {
        "t": "p",
        "html": "Paid Subscription fees are stated in Indian Rupees unless otherwise specified."
      },
      {
        "t": "p",
        "html": "Fees are exclusive of applicable taxes, including GST, unless expressly stated otherwise."
      },
      {
        "t": "h3",
        "text": "6.3 Billing cycle"
      },
      {
        "t": "p",
        "html": "Depending on your selected plan, fees may be charged monthly or annually in advance."
      },
      {
        "t": "h3",
        "text": "6.4 Renewal"
      },
      {
        "t": "p",
        "html": "Paid Subscriptions may renew automatically unless cancelled before the renewal date."
      },
      {
        "t": "p",
        "html": "RVYO will provide reasonable notice of renewal where required by applicable law."
      },
      {
        "t": "h3",
        "text": "6.5 Late payment"
      },
      {
        "t": "p",
        "html": "If payment is not received by the due date, RVYO may suspend or restrict access to the Services."
      },
      {
        "t": "h3",
        "text": "6.6 Refunds"
      },
      {
        "t": "p",
        "html": "Except where required by applicable law or expressly stated in an Order Form, fees are non-refundable."
      },
      {
        "t": "h3",
        "text": "6.7 Price changes"
      },
      {
        "t": "p",
        "html": "RVYO may change pricing or plan features. Where required, RVYO will provide advance notice before changes apply to your Subscription."
      },
      {
        "t": "h2",
        "text": "7. Free Plan"
      },
      {
        "t": "h3",
        "text": "7.1 Free access"
      },
      {
        "t": "p",
        "html": "RVYO may offer a Free Plan with limited features, storage, users, projects, or other usage limits."
      },
      {
        "t": "h3",
        "text": "7.2 Changes to Free Plan"
      },
      {
        "t": "p",
        "html": "RVYO may modify, suspend, or discontinue the Free Plan at any time."
      },
      {
        "t": "h3",
        "text": "7.3 No service-level commitment"
      },
      {
        "t": "p",
        "html": "The Free Plan may not include the same availability, support, security, or feature commitments as Paid Plans."
      },
      {
        "t": "h2",
        "text": "8. Third-Party Integrations"
      },
      {
        "t": "h3",
        "text": "8.1 Integrations"
      },
      {
        "t": "p",
        "html": "The Services may support integrations with third-party platforms, including:"
      },
      {
        "t": "ul",
        "items": [
          "Razorpay.",
          "Meta Ads.",
          "Google Ads.",
          "WhatsApp.",
          "Email.",
          "Custom website forms."
        ]
      },
      {
        "t": "h3",
        "text": "8.2 Third-party terms"
      },
      {
        "t": "p",
        "html": "Your use of third-party integrations is also subject to the applicable third party’s terms, privacy policy, and usage requirements."
      },
      {
        "t": "p",
        "html": "RVYO does not control third-party platforms and is not responsible for their availability, functionality, security, or actions."
      },
      {
        "t": "h3",
        "text": "8.3 Integration changes"
      },
      {
        "t": "p",
        "html": "Third parties may change, restrict, or discontinue their services or APIs. RVYO may modify or discontinue an integration where necessary."
      },
      {
        "t": "h2",
        "text": "9. Availability and Support"
      },
      {
        "t": "h3",
        "text": "9.1 Service availability"
      },
      {
        "t": "p",
        "html": "RVYO aims to provide reliable access to the Services but does not guarantee uninterrupted or error-free availability."
      },
      {
        "t": "h3",
        "text": "9.2 Maintenance"
      },
      {
        "t": "p",
        "html": "RVYO may perform maintenance, updates, or changes to the Services. Where possible, RVYO will provide reasonable notice of planned downtime."
      },
      {
        "t": "h3",
        "text": "9.3 Support"
      },
      {
        "t": "p",
        "html": "Support availability may depend on your Subscription plan."
      },
      {
        "t": "p",
        "html": "RVYO may provide support through email, in-app chat, help centre, or other channels described on its website."
      },
      {
        "t": "h2",
        "text": "10. Warranties and Disclaimers"
      },
      {
        "t": "h3",
        "text": "10.1 Limited warranty"
      },
      {
        "t": "p",
        "html": "RVYO warrants that it will provide the Services with reasonable skill and care."
      },
      {
        "t": "h3",
        "text": "10.2 Disclaimer"
      },
      {
        "t": "p",
        "html": "Except as expressly stated in these Terms, the Services are provided “as is” and “as available.”"
      },
      {
        "t": "p",
        "html": "To the maximum extent permitted by law, RVYO disclaims all implied warranties, including warranties of merchantability, fitness for a particular purpose, accuracy, and non-infringement."
      },
      {
        "t": "h3",
        "text": "10.3 No professional advice"
      },
      {
        "t": "p",
        "html": "RVYO does not provide legal, tax, accounting, financial, or construction advice."
      },
      {
        "t": "p",
        "html": "You are responsible for obtaining professional advice where required."
      },
      {
        "t": "h2",
        "text": "11. Limitation of Liability"
      },
      {
        "t": "h3",
        "text": "11.1 Exclusion of indirect damages"
      },
      {
        "t": "p",
        "html": "To the maximum extent permitted by law, RVYO shall not be liable for indirect, incidental, special, consequential, or punitive damages, including loss of profits, revenue, goodwill, data, or business interruption."
      },
      {
        "t": "h3",
        "text": "11.2 Liability cap"
      },
      {
        "t": "p",
        "html": "Subject to applicable law, RVYO’s total aggregate liability arising from or relating to the Services shall not exceed the fees paid by you to RVYO in the 12 months preceding the event giving rise to the claim."
      },
      {
        "t": "h3",
        "text": "11.3 Exceptions"
      },
      {
        "t": "p",
        "html": "Nothing in these Terms limits liability that cannot be limited under applicable law, including liability for fraud, wilful misconduct, gross negligence, or breach of statutory data-protection obligations."
      },
      {
        "t": "h2",
        "text": "12. Indemnity"
      },
      {
        "t": "p",
        "html": "You agree to indemnify and hold RVYO harmless from claims, damages, losses, and expenses arising from:"
      },
      {
        "t": "ul",
        "items": [
          "Your use of the Services.",
          "Your Customer Data.",
          "Your breach of these Terms.",
          "Your violation of applicable law or third-party rights.",
          "Your use of third-party integrations."
        ]
      },
      {
        "t": "h2",
        "text": "13. Suspension and Termination"
      },
      {
        "t": "h3",
        "text": "13.1 By you"
      },
      {
        "t": "p",
        "html": "You may cancel your Subscription or close your Account at any time through your account settings or by contacting RVYO support."
      },
      {
        "t": "h3",
        "text": "13.2 By RVYO"
      },
      {
        "t": "p",
        "html": "RVYO may suspend or terminate your access if you:"
      },
      {
        "t": "ul",
        "items": [
          "Breach these Terms.",
          "Fail to pay applicable fees.",
          "Use the Services unlawfully or in a harmful manner.",
          "Create risk or legal exposure for RVYO."
        ]
      },
      {
        "t": "h3",
        "text": "13.3 Effect of termination"
      },
      {
        "t": "p",
        "html": "Upon termination:"
      },
      {
        "t": "ul",
        "items": [
          "Your right to access the Services ends.",
          "RVYO may retain or delete Customer Data in accordance with its retention practices.",
          "Sections relating to intellectual property, disclaimers, liability, indemnity, and governing law survive termination."
        ]
      },
      {
        "t": "h2",
        "text": "14. Changes to the Services and Terms"
      },
      {
        "t": "p",
        "html": "RVYO may update these Terms or modify the Services from time to time."
      },
      {
        "t": "p",
        "html": "Where changes are material, RVYO will provide reasonable notice through the Services, email, or its website."
      },
      {
        "t": "p",
        "html": "Continued use of the Services after the effective date of updated Terms constitutes acceptance of the updated Terms."
      },
      {
        "t": "h2",
        "text": "15. Governing Law and Disputes"
      },
      {
        "t": "p",
        "html": "These Terms are governed by the laws of India."
      },
      {
        "t": "p",
        "html": "Any dispute arising from or relating to these Terms shall be resolved through good-faith discussion. If unresolved, the dispute shall be referred to arbitration under the Arbitration and Conciliation Act, 1996."
      },
      {
        "t": "p",
        "html": "The seat and venue of arbitration shall be <b>[Insert City, India]</b>."
      },
      {
        "t": "p",
        "html": "Nothing in these Terms prevents either party from seeking urgent interim relief from a competent court."
      },
      {
        "t": "h2",
        "text": "16. Contact"
      },
      {
        "t": "p",
        "html": "For questions about these Terms, contact:"
      },
      {
        "t": "p",
        "html": "<b>RVYO<br> [Insert Legal Entity Name]<br> [Insert Registered Address]<br> Email:</b> [Insert Support Email]<br> <b>Website:</b> [Insert Website URL]"
      }
    ]
  },
  "cookie-policy": {
    "eyebrow": "Cookie Policy",
    "title": "How we use cookies",
    "intro": "How RVYO uses cookies and similar technologies, and how you can manage your preferences.",
    "effectiveDate": "[Insert Date]",
    "lastUpdated": "[Insert Date]",
    "blocks": [
      {
        "t": "p",
        "html": "This Cookie Policy explains how <b>RVYO</b> (“<b>we</b>,” “<b>us</b>,” or “<b>our</b>”) uses cookies and similar technologies on its website, web application, and related digital services."
      },
      {
        "t": "p",
        "html": "It should be read together with our <b>Privacy Policy</b>."
      },
      {
        "t": "p",
        "html": "By using our website or Services, you consent to the use of cookies as described in this policy, except where you withdraw or change your cookie preferences through the available controls."
      },
      {
        "t": "h2",
        "text": "1. What Are Cookies?"
      },
      {
        "t": "p",
        "html": "Cookies are small text files placed on your device when you visit a website or use an online service."
      },
      {
        "t": "p",
        "html": "They help websites function properly, remember preferences, understand how visitors use the site, and support marketing activities."
      },
      {
        "t": "p",
        "html": "We may also use similar technologies, including:"
      },
      {
        "t": "ul",
        "items": [
          "Local storage.",
          "Session storage.",
          "Pixels.",
          "Web beacons.",
          "SDKs.",
          "Tracking tags."
        ]
      },
      {
        "t": "p",
        "html": "For simplicity, we refer to all of these as “cookies.”"
      },
      {
        "t": "h2",
        "text": "2. Why We Use Cookies"
      },
      {
        "t": "p",
        "html": "We use cookies to:"
      },
      {
        "t": "ul",
        "items": [
          "Keep the RVYO platform secure and functional.",
          "Remember your login session and preferences.",
          "Understand how visitors use our website.",
          "Improve website performance and user experience.",
          "Measure the effectiveness of marketing campaigns.",
          "Deliver relevant content and advertisements.",
          "Support integrations and communication tools."
        ]
      },
      {
        "t": "p",
        "html": "We do not use cookies to collect information in a way that is incompatible with this policy."
      },
      {
        "t": "h2",
        "text": "3. Types of Cookies We Use"
      },
      {
        "t": "p",
        "html": "We use the following categories of cookies:"
      },
      {
        "t": "table",
        "head": [
          "Category",
          "Purpose",
          "Consent"
        ],
        "rows": [
          [
            "Strictly Necessary Cookies",
            "Required for the website and platform to function",
            "Not required"
          ],
          [
            "Functional Cookies",
            "Remember preferences and improve user experience",
            "Required"
          ],
          [
            "Performance &amp; Analytics Cookies",
            "Help us understand how the website is used",
            "Required"
          ],
          [
            "Marketing &amp; Advertising Cookies",
            "Help us measure campaigns and deliver relevant ads",
            "Required"
          ]
        ]
      },
      {
        "t": "h3",
        "text": "3.1 Strictly Necessary Cookies"
      },
      {
        "t": "p",
        "html": "These cookies are essential for the website and RVYO platform to work properly."
      },
      {
        "t": "p",
        "html": "They enable core functions such as:"
      },
      {
        "t": "ul",
        "items": [
          "Keeping you signed in.",
          "Maintaining session security.",
          "Preventing fraudulent activity.",
          "Remembering cookie preferences.",
          "Supporting basic platform functionality."
        ]
      },
      {
        "t": "p",
        "html": "These cookies cannot be switched off because the Services may not function properly without them."
      },
      {
        "t": "h3",
        "text": "3.2 Functional Cookies"
      },
      {
        "t": "p",
        "html": "Functional cookies help us remember choices you make and provide a more personalised experience."
      },
      {
        "t": "p",
        "html": "They may remember:"
      },
      {
        "t": "ul",
        "items": [
          "Language preference.",
          "Theme preference.",
          "Region or location.",
          "Interface settings.",
          "Previously viewed content."
        ]
      },
      {
        "t": "h3",
        "text": "3.3 Performance &amp; Analytics Cookies"
      },
      {
        "t": "p",
        "html": "These cookies help us understand how visitors interact with our website and Services."
      },
      {
        "t": "p",
        "html": "They help us measure:"
      },
      {
        "t": "ul",
        "items": [
          "Page views.",
          "Traffic sources.",
          "User journeys.",
          "Feature usage.",
          "Website performance.",
          "Error rates."
        ]
      },
      {
        "t": "p",
        "html": "This helps us improve the website, product experience, and Services."
      },
      {
        "t": "h3",
        "text": "3.4 Marketing &amp; Advertising Cookies"
      },
      {
        "t": "p",
        "html": "Marketing cookies help us measure the effectiveness of our marketing campaigns and deliver more relevant content."
      },
      {
        "t": "p",
        "html": "They may be used to:"
      },
      {
        "t": "ul",
        "items": [
          "Track ad performance.",
          "Measure conversions.",
          "Understand campaign effectiveness.",
          "Show relevant advertisements.",
          "Build audiences for marketing purposes."
        ]
      },
      {
        "t": "p",
        "html": "These cookies are set only with your consent."
      },
      {
        "t": "h2",
        "text": "4. Cookies We May Use"
      },
      {
        "t": "p",
        "html": "The exact cookies used may change as we improve the Services."
      },
      {
        "t": "table",
        "head": [
          "Cookie Category",
          "Example Purpose",
          "Duration"
        ],
        "rows": [
          [
            "Strictly Necessary",
            "Session management, security, login",
            "Session or up to 12 months"
          ],
          [
            "Functional",
            "Language, theme, and preference storage",
            "Up to 12 months"
          ],
          [
            "Performance &amp; Analytics",
            "Website usage and performance measurement",
            "Up to 24 months"
          ],
          [
            "Marketing &amp; Advertising",
            "Campaign measurement and ad personalisation",
            "Up to 24 months"
          ]
        ]
      },
      {
        "t": "p",
        "html": "Cookie durations are indicative and may change based on the specific cookie, browser settings, or third-party provider."
      },
      {
        "t": "h2",
        "text": "5. Third-Party Cookies"
      },
      {
        "t": "p",
        "html": "Some cookies may be set by third-party services that we integrate with or use to operate and improve the Services."
      },
      {
        "t": "p",
        "html": "These may include:"
      },
      {
        "t": "ul",
        "items": [
          "Razorpay.",
          "Meta Ads.",
          "Google Ads.",
          "Google Analytics or similar analytics tools.",
          "WhatsApp.",
          "Email service providers.",
          "Customer support tools."
        ]
      },
      {
        "t": "p",
        "html": "These third parties may collect information in accordance with their own privacy policies."
      },
      {
        "t": "p",
        "html": "We do not control third-party cookies. Please review the privacy and cookie policies of the relevant third-party providers for more information."
      },
      {
        "t": "h2",
        "text": "6. Cookie Consent"
      },
      {
        "t": "p",
        "html": "We seek your consent before using non-essential cookies."
      },
      {
        "t": "p",
        "html": "You may choose to:"
      },
      {
        "t": "ul",
        "items": [
          "Accept all cookies.",
          "Reject non-essential cookies.",
          "Customise your cookie preferences.",
          "Withdraw consent at any time."
        ]
      },
      {
        "t": "p",
        "html": "Your consent choices apply to the device and browser you use when making the selection."
      },
      {
        "t": "p",
        "html": "Under India’s Digital Personal Data Protection Act, 2023, consent should be free, specific, informed, unconditional, and unambiguous, given through a clear affirmative action."
      },
      {
        "t": "h2",
        "text": "7. Managing Cookies"
      },
      {
        "t": "p",
        "html": "You can manage cookies through:"
      },
      {
        "t": "ul",
        "items": [
          "The cookie preference banner.",
          "Your browser settings.",
          "Your RVYO account settings, where applicable.",
          "Third-party opt-out tools, where available."
        ]
      },
      {
        "t": "h3",
        "text": "Browser settings"
      },
      {
        "t": "p",
        "html": "Most browsers allow you to:"
      },
      {
        "t": "ul",
        "items": [
          "View cookies.",
          "Delete cookies.",
          "Block cookies.",
          "Block third-party cookies.",
          "Clear browsing data."
        ]
      },
      {
        "t": "p",
        "html": "If you block or delete cookies, some parts of the RVYO website or platform may not function properly."
      },
      {
        "t": "h2",
        "text": "8. Your Rights"
      },
      {
        "t": "p",
        "html": "Depending on applicable law, you may have rights relating to your personal data, including:"
      },
      {
        "t": "ul",
        "items": [
          "The right to know what personal data is collected.",
          "The right to access your personal data.",
          "The right to correct inaccurate personal data.",
          "The right to erase personal data.",
          "The right to withdraw consent.",
          "The right to lodge a complaint, where applicable."
        ]
      },
      {
        "t": "p",
        "html": "To exercise your rights or ask a question about cookies, contact us at:"
      },
      {
        "t": "p",
        "html": "<b>Email:</b> [Insert Privacy Email]<br> <b>Website:</b> [Insert Website URL]"
      },
      {
        "t": "p",
        "html": "The DPDP Act gives individuals rights over their personal data, including the right to know what is collected, request correction or erasure, and withdraw consent."
      },
      {
        "t": "h2",
        "text": "9. Changes to This Policy"
      },
      {
        "t": "p",
        "html": "We may update this Cookie Policy from time to time."
      },
      {
        "t": "p",
        "html": "When we make material changes, we will update the “Last Updated” date and may notify you through the Services, email, or our website."
      },
      {
        "t": "p",
        "html": "Continued use of the Services after changes are published constitutes acceptance of the updated policy."
      },
      {
        "t": "h2",
        "text": "10. Contact Us"
      },
      {
        "t": "p",
        "html": "If you have questions about this Cookie Policy, contact:"
      },
      {
        "t": "p",
        "html": "<b>RVYO<br> [Insert Legal Entity Name]<br> [Insert Registered Address]<br> Email:</b> [Insert Privacy Email]<br> <b>Website:</b> [Insert Website URL]"
      }
    ]
  },
  "refund-policy": {
    "eyebrow": "Refund Policy",
    "title": "How refunds work at RVYO",
    "intro": "When subscription payments can be refunded or credited, and how to request a refund.",
    "effectiveDate": "[Insert Date]",
    "lastUpdated": "[Insert Date]",
    "blocks": [
      {
        "t": "p",
        "html": "This Refund Policy explains when and how refunds may be issued for subscriptions and payments made for the RVYO platform and related Services."
      },
      {
        "t": "p",
        "html": "This policy should be read together with our Terms of Service, Privacy Policy, and Cookie Policy."
      },
      {
        "t": "p",
        "html": "By subscribing to or using RVYO, you agree to this Refund Policy."
      },
      {
        "t": "h2",
        "text": "1. About This Policy"
      },
      {
        "t": "p",
        "html": "RVYO is a software-as-a-service platform for interior design businesses."
      },
      {
        "t": "p",
        "html": "When you subscribe to a paid RVYO plan, you receive access to the Services for the billing period you have selected, subject to the plan features and limits applicable to your Subscription."
      },
      {
        "t": "p",
        "html": "<b>This policy explains:</b>"
      },
      {
        "t": "ul",
        "items": [
          "When refunds may be available.",
          "When refunds are not available.",
          "How to request a refund.",
          "How refunds are processed.",
          "How cancellations affect your Subscription."
        ]
      },
      {
        "t": "h2",
        "text": "2. Subscription Plans"
      },
      {
        "t": "p",
        "html": "<b>RVYO may offer:</b>"
      },
      {
        "t": "ul",
        "items": [
          "A Free Plan.",
          "A Paid Monthly Plan.",
          "A Paid Annual Plan.",
          "Other plans or add-ons, where applicable."
        ]
      },
      {
        "t": "p",
        "html": "The features, limits, pricing, and billing cycle for your plan are described on the RVYO pricing page, checkout page, invoice, or account billing section."
      },
      {
        "t": "h2",
        "text": "3. Cancellation"
      },
      {
        "t": "h3",
        "text": "3.1 How to cancel"
      },
      {
        "t": "p",
        "html": "You may cancel your paid Subscription at any time through:"
      },
      {
        "t": "ul",
        "items": [
          "Your RVYO account billing settings.",
          "The cancellation option available in the platform.",
          "By contacting RVYO support at [Insert Support Email]."
        ]
      },
      {
        "t": "h3",
        "text": "3.2 When cancellation takes effect"
      },
      {
        "t": "p",
        "html": "Cancellation takes effect at the end of your current paid billing period."
      },
      {
        "t": "p",
        "html": "You will continue to have access to the Services until the end of the period you have already paid for."
      },
      {
        "t": "p",
        "html": "You will not be charged for the next billing period after cancellation."
      },
      {
        "t": "h3",
        "text": "3.3 No penalty for cancellation"
      },
      {
        "t": "p",
        "html": "You may cancel your Subscription without a cancellation penalty."
      },
      {
        "t": "p",
        "html": "Cancellation stops future renewals. It does not automatically create a right to a refund for the current billing period."
      },
      {
        "t": "h2",
        "text": "4. Refund Eligibility"
      },
      {
        "t": "h3",
        "text": "4.1 Monthly plans"
      },
      {
        "t": "p",
        "html": "<b>For monthly subscriptions:</b>"
      },
      {
        "t": "ul",
        "items": [
          "You may cancel at any time.",
          "Your access continues until the end of the current monthly billing period.",
          "No refund is provided for the unused portion of the current month, except where required by applicable law or where RVYO determines that a refund is appropriate."
        ]
      },
      {
        "t": "h3",
        "text": "4.2 Annual plans"
      },
      {
        "t": "p",
        "html": "<b>For annual subscriptions:</b>"
      },
      {
        "t": "ul",
        "items": [
          "You may cancel at any time.",
          "Your access continues until the end of the current annual billing period.",
          "No refund is provided for the unused portion of the current annual period, except where required by applicable law or where RVYO determines that a refund is appropriate."
        ]
      },
      {
        "t": "h3",
        "text": "4.3 Free plan"
      },
      {
        "t": "p",
        "html": "The Free Plan does not involve any payment and is therefore not eligible for a refund."
      },
      {
        "t": "h3",
        "text": "4.4 Add-ons and optional purchases"
      },
      {
        "t": "p",
        "html": "Add-ons, one-time purchases, and optional services may have separate refund terms."
      },
      {
        "t": "p",
        "html": "If no separate terms are provided, the refund terms in this policy apply."
      },
      {
        "t": "h2",
        "text": "5. When Refunds May Be Issued"
      },
      {
        "t": "p",
        "html": "RVYO may issue a refund in the following circumstances:"
      },
      {
        "t": "table",
        "head": [
          "Situation",
          "Refund position"
        ],
        "rows": [
          [
            "Duplicate charge",
            "Eligible for refund"
          ],
          [
            "Billing error",
            "Eligible for refund"
          ],
          [
            "Incorrect plan or amount charged",
            "Eligible for refund or account credit"
          ],
          [
            "Service not delivered due to RVYO’s fault",
            "Eligible for refund or account credit"
          ],
          [
            "Technical failure that RVYO cannot resolve within a reasonable time",
            "Eligible for refund or account credit"
          ],
          [
            "Unauthorised transaction",
            "Reviewed and refunded where verified"
          ],
          [
            "Cancellation before renewal date",
            "No further charge; access continues until period end"
          ],
          [
            "Voluntary cancellation during an active billing period",
            "Generally no refund, unless required by law"
          ],
          [
            "Change of mind after using the Services",
            "Generally no refund"
          ],
          [
            "Lack of required features",
            "Generally no refund, unless the feature was misrepresented or unavailable"
          ]
        ]
      },
      {
        "t": "h2",
        "text": "6. When Refunds Are Not Available"
      },
      {
        "t": "p",
        "html": "Refunds are generally not available in the following circumstances:"
      },
      {
        "t": "ul",
        "items": [
          "You changed your mind after purchasing a Subscription.",
          "You did not use the Services during the billing period.",
          "You cancelled after the billing period began.",
          "You failed to cancel before automatic renewal.",
          "You did not receive the outcome you expected from using the Services.",
          "You did not have the required technical environment, internet connection, or device compatibility.",
          "You did not complete onboarding or setup.",
          "You used the Services in violation of our Terms of Service.",
          "Your Account was suspended or terminated for breach of these Terms.",
          "The request is made after the applicable refund request window."
        ]
      },
      {
        "t": "h2",
        "text": "7. Refund Request Process"
      },
      {
        "t": "h3",
        "text": "7.1 How to request a refund"
      },
      {
        "t": "p",
        "html": "To request a refund, contact RVYO support at:"
      },
      {
        "t": "p",
        "html": "<b>Email: [Insert Support Email]</b>"
      },
      {
        "t": "p",
        "html": "<b>Include the following details:</b>"
      },
      {
        "t": "ul",
        "items": [
          "Full name.",
          "Registered email address.",
          "RVYO account ID, if available.",
          "Invoice number or payment reference.",
          "Date of payment.",
          "Reason for the refund request.",
          "Supporting documents, where applicable."
        ]
      },
      {
        "t": "h3",
        "text": "7.2 Review process"
      },
      {
        "t": "p",
        "html": "RVYO will review refund requests in good faith."
      },
      {
        "t": "p",
        "html": "We may contact you for additional information or clarification before making a decision."
      },
      {
        "t": "h3",
        "text": "7.3 Response time"
      },
      {
        "t": "p",
        "html": "RVYO aims to respond to refund requests within [Insert Number] business days of receiving a complete request."
      },
      {
        "t": "h3",
        "text": "7.4 Refund decision"
      },
      {
        "t": "p",
        "html": "If a refund is approved, RVYO will process the refund using the original payment method where possible."
      },
      {
        "t": "p",
        "html": "If the original payment method is unavailable, RVYO may issue a refund through an alternative method or provide account credit, subject to applicable law and RVYO’s discretion."
      },
      {
        "t": "h2",
        "text": "8. Refund Timeline"
      },
      {
        "t": "p",
        "html": "Approved refunds are typically processed within [Insert Number] business days of approval."
      },
      {
        "t": "p",
        "html": "The time taken for the refund to appear in your account may depend on:"
      },
      {
        "t": "ul",
        "items": [
          "Your bank.",
          "Your payment provider.",
          "Your card issuer.",
          "The payment method used.",
          "Weekend or public holiday processing times."
        ]
      },
      {
        "t": "p",
        "html": "RVYO is not responsible for delays caused by banks, card issuers, or payment providers."
      },
      {
        "t": "h2",
        "text": "9. Taxes and Charges"
      },
      {
        "t": "p",
        "html": "Refunds may be adjusted for applicable taxes, payment-gateway charges, or other non-refundable charges, where permitted by law."
      },
      {
        "t": "p",
        "html": "Where a refund is issued, any applicable tax adjustment will be handled in accordance with applicable tax laws and invoice requirements."
      },
      {
        "t": "h2",
        "text": "10. Chargebacks"
      },
      {
        "t": "p",
        "html": "Please contact RVYO support before initiating a chargeback or payment dispute."
      },
      {
        "t": "p",
        "html": "We will review your concern and work to resolve legitimate billing issues directly."
      },
      {
        "t": "p",
        "html": "Unauthorised or unjustified chargebacks may result in suspension or termination of your Account."
      },
      {
        "t": "h2",
        "text": "11. Changes to This Policy"
      },
      {
        "t": "p",
        "html": "RVYO may update this Refund Policy from time to time."
      },
      {
        "t": "p",
        "html": "When we make material changes, we will update the “Last Updated” date and may notify you through the Services, email, or our website."
      },
      {
        "t": "p",
        "html": "Continued use of the Services after changes are published constitutes acceptance of the updated policy."
      },
      {
        "t": "h2",
        "text": "12. Contact Us"
      },
      {
        "t": "p",
        "html": "If you have questions about this Refund Policy, contact:"
      },
      {
        "t": "p",
        "html": "RVYO<br> [Insert Legal Entity Name]<br> [Insert Registered Address]<br> Email: [Insert Support Email]<br> Website: [Insert Website URL]"
      }
    ]
  },
  "data-processing": {
    "eyebrow": "Data Processing",
    "title": "How we process your data",
    "intro": "How RVYO processes personal data for our customers, and the safeguards we apply to it.",
    "effectiveDate": "[Insert Date]",
    "lastUpdated": "[Insert Date]",
    "blocks": [
      {
        "t": "p",
        "html": "This Data Processing Policy explains how <b>RVYO</b> (“<b>we</b>,” “<b>us</b>,” or “<b>our</b>”) processes personal data on behalf of its customers through the RVYO platform, website, mobile application, and related services (collectively, the “<b>Services</b>”)."
      },
      {
        "t": "p",
        "html": "This policy should be read together with our <b>Privacy Policy</b>, <b>Terms of Service</b>, and <b>Cookie Policy</b>."
      },
      {
        "t": "h2",
        "text": "1. Purpose"
      },
      {
        "t": "p",
        "html": "RVYO provides a technology platform that helps interior design businesses manage leads, projects, BOQs, proposals, invoices, expenses, vendors, documents, and client communication."
      },
      {
        "t": "p",
        "html": "To provide these Services, RVYO may process personal data submitted by customers, their team members, clients, vendors, and other authorised users."
      },
      {
        "t": "p",
        "html": "This policy describes:"
      },
      {
        "t": "ul",
        "items": [
          "The roles and responsibilities of RVYO and its customers.",
          "The categories of personal data processed.",
          "The purposes of processing.",
          "The lawful basis for processing.",
          "Data security measures.",
          "Data retention and deletion practices.",
          "Sub-processors and third-party integrations.",
          "Data subject rights.",
          "Breach notification and incident response.",
          "International data transfers, where applicable."
        ]
      },
      {
        "t": "h2",
        "text": "2. Roles of the Parties"
      },
      {
        "t": "h3",
        "text": "2.1 Customer as Data Fiduciary"
      },
      {
        "t": "p",
        "html": "Where a customer uses RVYO to process personal data of its clients, employees, vendors, or other individuals, the customer is generally the <b>Data Fiduciary</b>."
      },
      {
        "t": "p",
        "html": "As Data Fiduciary, the customer determines:"
      },
      {
        "t": "ul",
        "items": [
          "Why personal data is collected.",
          "What personal data is collected.",
          "How personal data is used.",
          "Who has access to personal data.",
          "How long personal data is retained.",
          "How data subject requests are handled."
        ]
      },
      {
        "t": "h3",
        "text": "2.2 RVYO as Data Processor"
      },
      {
        "t": "p",
        "html": "RVYO acts as a <b>Data Processor</b> when it processes personal data on behalf of a customer."
      },
      {
        "t": "p",
        "html": "As Data Processor, RVYO processes personal data only:"
      },
      {
        "t": "ul",
        "items": [
          "On the customer’s documented instructions.",
          "To provide, maintain, secure, and support the Services.",
          "In accordance with applicable law.",
          "In accordance with this policy and the customer’s agreement with RVYO."
        ]
      },
      {
        "t": "h3",
        "text": "2.3 RVYO as Data Fiduciary"
      },
      {
        "t": "p",
        "html": "RVYO acts as a <b>Data Fiduciary</b> for personal data it collects directly from website visitors, prospective customers, and users for its own business purposes, such as:"
      },
      {
        "t": "ul",
        "items": [
          "Account creation.",
          "Customer support.",
          "Billing and payments.",
          "Product improvement.",
          "Marketing communications.",
          "Security and fraud prevention."
        ]
      },
      {
        "t": "p",
        "html": "Under the Digital Personal Data Protection Act, 2023, a Data Fiduciary remains responsible for compliance with the Act, including processing undertaken on its behalf by a Data Processor."
      },
      {
        "t": "h2",
        "text": "3. Scope of Processing"
      },
      {
        "t": "h3",
        "text": "3.1 Services covered"
      },
      {
        "t": "p",
        "html": "This policy applies to personal data processed through:"
      },
      {
        "t": "ul",
        "items": [
          "The RVYO website.",
          "The RVYO web application.",
          "Mobile applications, where applicable.",
          "Customer support channels.",
          "Billing and payment systems.",
          "Third-party integrations.",
          "APIs and developer tools.",
          "Marketing and communication systems."
        ]
      },
      {
        "t": "h3",
        "text": "3.2 Customer Data"
      },
      {
        "t": "p",
        "html": "Customer Data includes personal data and business information submitted to or stored in the Services by customers or their authorised users."
      },
      {
        "t": "p",
        "html": "Examples include:"
      },
      {
        "t": "ul",
        "items": [
          "Client names and contact details.",
          "Employee and team member details.",
          "Vendor and supplier information.",
          "Project information.",
          "BOQ and estimate data.",
          "Invoice and payment records.",
          "Expense records.",
          "Documents, images, and files.",
          "Mood boards and design assets.",
          "Communication records.",
          "Support requests."
        ]
      },
      {
        "t": "h3",
        "text": "3.3 Service Data"
      },
      {
        "t": "p",
        "html": "RVYO may also process Service Data generated through use of the Services, including:"
      },
      {
        "t": "ul",
        "items": [
          "Account and login information.",
          "Device and browser information.",
          "IP address.",
          "Usage activity.",
          "Logs and diagnostics.",
          "Error reports.",
          "Security events.",
          "Support interactions."
        ]
      },
      {
        "t": "p",
        "html": "Service Data is used to operate, secure, support, and improve the Services."
      },
      {
        "t": "h2",
        "text": "4. Categories of Personal Data"
      },
      {
        "t": "p",
        "html": "We may process the following categories of personal data:"
      },
      {
        "t": "table",
        "head": [
          "Category",
          "Examples",
          "Purpose"
        ],
        "rows": [
          [
            "Identity Data",
            "Name, username, job title",
            "Account creation and identification"
          ],
          [
            "Contact Data",
            "Email address, phone number, address",
            "Communication and support"
          ],
          [
            "Account Data",
            "Login credentials, role, permissions",
            "Access management and security"
          ],
          [
            "Business Data",
            "Company name, organisation details, business address",
            "Service delivery and administration"
          ],
          [
            "Project Data",
            "Project name, client details, project status, documents",
            "Project management and delivery"
          ],
          [
            "Financial Data",
            "Invoice details, payment records, expense records",
            "Billing, invoicing, and financial tracking"
          ],
          [
            "Vendor Data",
            "Vendor name, contact details, quotations, purchase records",
            "Vendor and procurement management"
          ],
          [
            "Communication Data",
            "Messages, emails, WhatsApp communication, support requests",
            "Client and team communication"
          ],
          [
            "Usage Data",
            "Feature usage, activity logs, device information",
            "Service operation and improvement"
          ],
          [
            "Marketing Data",
            "Newsletter preferences, campaign interactions",
            "Marketing and communication"
          ],
          [
            "Support Data",
            "Support tickets, queries, feedback",
            "Customer support and issue resolution"
          ]
        ]
      },
      {
        "t": "p",
        "html": "We process only the personal data necessary for the specified purpose."
      },
      {
        "t": "h2",
        "text": "5. Purposes of Processing"
      },
      {
        "t": "p",
        "html": "We process personal data to:"
      },
      {
        "t": "ul",
        "items": [
          "Create and manage user accounts.",
          "Provide access to the Services.",
          "Enable project, BOQ, invoice, expense, and vendor management.",
          "Facilitate communication between customers, clients, and vendors.",
          "Process payments and manage billing.",
          "Provide customer support.",
          "Improve the Services and user experience.",
          "Ensure security and prevent fraud.",
          "Comply with legal and regulatory obligations.",
          "Send service-related communications.",
          "Send marketing communications, where permitted."
        ]
      },
      {
        "t": "h2",
        "text": "6. Lawful Basis for Processing"
      },
      {
        "t": "p",
        "html": "We process personal data based on one or more of the following lawful bases:"
      },
      {
        "t": "table",
        "head": [
          "Lawful basis",
          "Examples"
        ],
        "rows": [
          [
            "Consent",
            "Marketing communications, optional cookies, optional features"
          ],
          [
            "Contract",
            "Providing and supporting the Services"
          ],
          [
            "Legal obligation",
            "Tax, accounting, regulatory, and legal requirements"
          ],
          [
            "Legitimate interest",
            "Security, fraud prevention, service improvement"
          ],
          [
            "Vital interest",
            "Protecting life or safety, where applicable"
          ]
        ]
      },
      {
        "t": "p",
        "html": "Under the DPDP Act, consent must be free, specific, informed, unconditional, and unambiguous, given through a clear affirmative action, and limited to the personal data necessary for the specified purpose."
      },
      {
        "t": "h2",
        "text": "7. Data Subject Rights"
      },
      {
        "t": "p",
        "html": "Depending on applicable law, individuals may have the following rights:"
      },
      {
        "t": "ul",
        "items": [
          "Right to access personal data.",
          "Right to correct inaccurate personal data.",
          "Right to erase personal data.",
          "Right to withdraw consent.",
          "Right to object to processing.",
          "Right to data portability.",
          "Right to lodge a complaint.",
          "Right to know about data processing."
        ]
      },
      {
        "t": "p",
        "html": "To exercise these rights, contact:"
      },
      {
        "t": "p",
        "html": "<b>Email:</b> [Insert Privacy Email]<br> <b>Website:</b> [Insert Website URL]"
      },
      {
        "t": "p",
        "html": "RVYO will assist customers in responding to data subject requests where required by applicable law."
      },
      {
        "t": "p",
        "html": "The DPDP Act requires notice to individuals explaining the personal data collected, the purpose of processing, and how they may exercise their rights."
      },
      {
        "t": "h2",
        "text": "8. Data Security"
      },
      {
        "t": "p",
        "html": "RVYO uses commercially reasonable technical and organisational measures to protect personal data, including:"
      },
      {
        "t": "ul",
        "items": [
          "Access controls and role-based permissions.",
          "Encryption in transit and at rest, where applicable.",
          "Secure authentication and session management.",
          "Regular security reviews.",
          "Logging and monitoring.",
          "Data backup and recovery practices.",
          "Incident response procedures.",
          "Vendor and sub-processor due diligence."
        ]
      },
      {
        "t": "p",
        "html": "No method of transmission or storage is completely secure. While we take reasonable steps to protect personal data, we cannot guarantee absolute security."
      },
      {
        "t": "h2",
        "text": "9. Data Retention and Deletion"
      },
      {
        "t": "p",
        "html": "We retain personal data only as long as necessary to:"
      },
      {
        "t": "ul",
        "items": [
          "Provide the Services.",
          "Fulfil the purpose of processing.",
          "Comply with legal and regulatory obligations.",
          "Resolve disputes.",
          "Enforce our agreements.",
          "Maintain business records."
        ]
      },
      {
        "t": "p",
        "html": "When personal data is no longer required, we may delete or anonymise it in accordance with our retention practices and applicable law."
      },
      {
        "t": "p",
        "html": "Customers may request deletion of personal data subject to applicable legal and contractual requirements."
      },
      {
        "t": "h2",
        "text": "10. Sub-Processors"
      },
      {
        "t": "p",
        "html": "RVYO may engage sub-processors to support the delivery of the Services."
      },
      {
        "t": "p",
        "html": "Sub-processors may include:"
      },
      {
        "t": "ul",
        "items": [
          "Cloud hosting providers.",
          "Payment processors.",
          "Email service providers.",
          "Communication providers.",
          "Analytics providers.",
          "Customer support tools.",
          "Security and monitoring providers."
        ]
      },
      {
        "t": "p",
        "html": "RVYO ensures that sub-processors are bound by contractual obligations to protect personal data and process it only as necessary to provide the Services."
      },
      {
        "t": "p",
        "html": "Customers will be notified of material changes to sub-processors where required by applicable law or contract."
      },
      {
        "t": "h2",
        "text": "11. Third-Party Integrations"
      },
      {
        "t": "p",
        "html": "The Services may support integrations with third-party platforms, including:"
      },
      {
        "t": "ul",
        "items": [
          "Razorpay.",
          "Meta Ads.",
          "Google Ads.",
          "WhatsApp.",
          "Email.",
          "Custom website forms."
        ]
      },
      {
        "t": "p",
        "html": "These integrations may involve the transfer or processing of personal data by third parties."
      },
      {
        "t": "p",
        "html": "Customers are responsible for ensuring that they have the necessary rights, consents, and legal basis to transfer personal data to third-party integrations."
      },
      {
        "t": "p",
        "html": "RVYO does not control third-party platforms and is not responsible for their privacy practices."
      },
      {
        "t": "h2",
        "text": "12. International Data Transfers"
      },
      {
        "t": "p",
        "html": "Where personal data is transferred outside India, RVYO will ensure that appropriate safeguards are in place in accordance with applicable law."
      },
      {
        "t": "p",
        "html": "These safeguards may include:"
      },
      {
        "t": "ul",
        "items": [
          "Contractual clauses.",
          "Standard contractual clauses.",
          "Adequacy decisions.",
          "Other lawful transfer mechanisms."
        ]
      },
      {
        "t": "p",
        "html": "Customers will be notified of material changes to international data transfer practices where required by applicable law."
      },
      {
        "t": "h2",
        "text": "13. Data Breach and Incident Response"
      },
      {
        "t": "p",
        "html": "In the event of a personal data breach, RVYO will:"
      },
      {
        "t": "ul",
        "items": [
          "Assess the scope and impact of the breach.",
          "Contain and mitigate the breach.",
          "Notify affected customers where required by applicable law.",
          "Assist customers in meeting their notification obligations.",
          "Take corrective action to prevent recurrence.",
          "Maintain records of the incident and response."
        ]
      },
      {
        "t": "p",
        "html": "RVYO will notify customers without undue delay after becoming aware of a personal data breach affecting Customer Data."
      },
      {
        "t": "h2",
        "text": "14. Customer Responsibilities"
      },
      {
        "t": "p",
        "html": "Customers are responsible for:"
      },
      {
        "t": "ul",
        "items": [
          "Obtaining necessary consents from data subjects.",
          "Providing accurate and lawful instructions to RVYO.",
          "Ensuring that personal data is collected lawfully.",
          "Ensuring that personal data does not infringe third-party rights.",
          "Managing user access and permissions.",
          "Responding to data subject requests.",
          "Complying with applicable privacy and data-protection laws.",
          "Maintaining appropriate backups where required for business continuity."
        ]
      },
      {
        "t": "h2",
        "text": "15. Changes to This Policy"
      },
      {
        "t": "p",
        "html": "We may update this Data Processing Policy from time to time."
      },
      {
        "t": "p",
        "html": "When we make material changes, we will update the “Last Updated” date and may notify you through the Services, email, or our website."
      },
      {
        "t": "p",
        "html": "Continued use of the Services after changes are published constitutes acceptance of the updated policy."
      },
      {
        "t": "h2",
        "text": "16. Contact Us"
      },
      {
        "t": "p",
        "html": "If you have questions about this Data Processing Policy, contact:"
      },
      {
        "t": "p",
        "html": "<b>RVYO<br> [Insert Legal Entity Name]<br> [Insert Registered Address]<br> Email:</b> [Insert Privacy Email]<br> <b>Website:</b> [Insert Website URL]"
      }
    ]
  },
  "security": {
    "eyebrow": "Security",
    "title": "How we keep your data secure",
    "intro": "The practices, controls and processes we use to protect RVYO and the information you trust us with.",
    "effectiveDate": "[Insert Date]",
    "lastUpdated": "[Insert Date]",
    "blocks": [
      {
        "t": "p",
        "html": "At RVYO, security is a foundational part of how we build and operate our platform. We are committed to protecting the confidentiality, integrity, and availability of the data entrusted to us by our customers, users, and partners."
      },
      {
        "t": "p",
        "html": "This Security page explains the security practices, controls, and processes we use to help protect RVYO and the information processed through our Services."
      },
      {
        "t": "h2",
        "text": "1. Our Security Commitment"
      },
      {
        "t": "p",
        "html": "RVYO is designed to help interior design businesses manage sensitive business information, including client details, project data, BOQs, invoices, expenses, vendor information, and business documents."
      },
      {
        "t": "p",
        "html": "We take a layered approach to security that includes:"
      },
      {
        "t": "ul",
        "items": [
          "Secure software development practices.",
          "Access controls and identity management.",
          "Data protection and encryption.",
          "Monitoring and logging.",
          "Incident response.",
          "Vendor and sub-processor management.",
          "Continuous improvement."
        ]
      },
      {
        "t": "p",
        "html": "Security is not a one-time activity. It is an ongoing responsibility across our people, processes, and technology."
      },
      {
        "t": "h2",
        "text": "2. Data Protection"
      },
      {
        "t": "h3",
        "text": "2.1 Data in transit"
      },
      {
        "t": "p",
        "html": "We use industry-standard encryption to protect data transmitted between your device and RVYO’s Services."
      },
      {
        "t": "p",
        "html": "This helps protect information from interception or unauthorised access while it is being transmitted."
      },
      {
        "t": "h3",
        "text": "2.2 Data at rest"
      },
      {
        "t": "p",
        "html": "We use appropriate safeguards to protect data stored within RVYO’s systems."
      },
      {
        "t": "p",
        "html": "This may include encryption, access controls, secure storage practices, and other technical measures designed to reduce the risk of unauthorised access."
      },
      {
        "t": "h3",
        "text": "2.3 Data minimisation"
      },
      {
        "t": "p",
        "html": "We aim to collect and process only the personal data necessary to provide, operate, secure, and improve the Services."
      },
      {
        "t": "p",
        "html": "We do not knowingly collect more personal data than is required for the stated purpose."
      },
      {
        "t": "h3",
        "text": "2.4 Data segregation"
      },
      {
        "t": "p",
        "html": "Where technically and operationally applicable, customer data is logically segregated to help prevent unauthorised access between customer accounts."
      },
      {
        "t": "h2",
        "text": "3. Access Control"
      },
      {
        "t": "h3",
        "text": "3.1 Role-based access"
      },
      {
        "t": "p",
        "html": "RVYO uses role-based access controls to help ensure that users can access only the information and functionality appropriate to their role."
      },
      {
        "t": "p",
        "html": "Access permissions may vary based on:"
      },
      {
        "t": "ul",
        "items": [
          "User role.",
          "Organisation.",
          "Project assignment.",
          "Module access.",
          "Administrative permissions."
        ]
      },
      {
        "t": "h3",
        "text": "3.2 Principle of least privilege"
      },
      {
        "t": "p",
        "html": "We follow the principle of least privilege, granting users only the access required to perform their intended responsibilities."
      },
      {
        "t": "p",
        "html": "Access rights are reviewed and updated as roles, teams, and business needs change."
      },
      {
        "t": "h3",
        "text": "3.3 Authentication"
      },
      {
        "t": "p",
        "html": "RVYO supports secure authentication practices, including:"
      },
      {
        "t": "ul",
        "items": [
          "Unique user accounts.",
          "Password protection.",
          "Session management.",
          "Multi-factor authentication, where available.",
          "Secure password reset flows."
        ]
      },
      {
        "t": "h3",
        "text": "3.4 Session management"
      },
      {
        "t": "p",
        "html": "We use session controls to help protect user accounts and reduce the risk of unauthorised access."
      },
      {
        "t": "p",
        "html": "This may include session timeouts, secure session tokens, and controls to detect unusual login activity."
      },
      {
        "t": "p",
        "html": "Strong access control, least-privilege permissions, and multi-factor authentication are widely recognised as core SaaS security practices."
      },
      {
        "t": "h2",
        "text": "4. Application Security"
      },
      {
        "t": "h3",
        "text": "4.1 Secure development"
      },
      {
        "t": "p",
        "html": "RVYO follows secure software development practices to help reduce security risks across the product lifecycle."
      },
      {
        "t": "p",
        "html": "This may include:"
      },
      {
        "t": "ul",
        "items": [
          "Secure coding standards.",
          "Code reviews.",
          "Automated testing.",
          "Vulnerability scanning.",
          "Dependency management.",
          "Change management controls.",
          "Security review before major releases."
        ]
      },
      {
        "t": "h3",
        "text": "4.2 Vulnerability management"
      },
      {
        "t": "p",
        "html": "We monitor and address security vulnerabilities in a timely and risk-based manner."
      },
      {
        "t": "p",
        "html": "Where a vulnerability is identified, we assess its impact, prioritise remediation, and deploy appropriate fixes."
      },
      {
        "t": "h3",
        "text": "4.3 Penetration testing"
      },
      {
        "t": "p",
        "html": "RVYO may conduct security assessments and penetration testing to identify and address potential weaknesses in the platform."
      },
      {
        "t": "p",
        "html": "The frequency, scope, and results of such testing may vary based on product maturity, infrastructure changes, and business requirements."
      },
      {
        "t": "h3",
        "text": "4.4 Secure integrations"
      },
      {
        "t": "p",
        "html": "RVYO integrations are designed to use secure connection methods and appropriate authorisation controls."
      },
      {
        "t": "p",
        "html": "Third-party integrations may include:"
      },
      {
        "t": "ul",
        "items": [
          "Razorpay.",
          "Meta Ads.",
          "Google Ads.",
          "WhatsApp.",
          "Email.",
          "Custom website forms."
        ]
      },
      {
        "t": "p",
        "html": "Customers are responsible for ensuring that they use third-party integrations in accordance with applicable terms, permissions, and privacy requirements."
      },
      {
        "t": "h2",
        "text": "5. Infrastructure Security"
      },
      {
        "t": "h3",
        "text": "5.1 Cloud infrastructure"
      },
      {
        "t": "p",
        "html": "RVYO may use reputable cloud infrastructure providers to host and operate the Services."
      },
      {
        "t": "p",
        "html": "These providers are selected based on their security practices, reliability, and ability to support RVYO’s operational requirements."
      },
      {
        "t": "h3",
        "text": "5.2 Network security"
      },
      {
        "t": "p",
        "html": "We use appropriate network security controls to help protect RVYO’s systems and data."
      },
      {
        "t": "p",
        "html": "These controls may include:"
      },
      {
        "t": "ul",
        "items": [
          "Firewalls.",
          "Network segmentation.",
          "Secure configurations.",
          "Access restrictions.",
          "Traffic monitoring.",
          "DDoS mitigation, where applicable."
        ]
      },
      {
        "t": "h3",
        "text": "5.3 Environment separation"
      },
      {
        "t": "p",
        "html": "Where applicable, RVYO separates production, staging, and development environments to reduce the risk of unauthorised access to production data."
      },
      {
        "t": "h2",
        "text": "6. Monitoring and Logging"
      },
      {
        "t": "h3",
        "text": "6.1 Security monitoring"
      },
      {
        "t": "p",
        "html": "We monitor RVYO systems and user activity to help detect potential security events, unusual behaviour, and operational issues."
      },
      {
        "t": "p",
        "html": "Monitoring may include:"
      },
      {
        "t": "ul",
        "items": [
          "Login activity.",
          "Access attempts.",
          "Administrative actions.",
          "Data access patterns.",
          "System errors.",
          "Security alerts."
        ]
      },
      {
        "t": "h3",
        "text": "6.2 Audit logs"
      },
      {
        "t": "p",
        "html": "RVYO maintains logs of key activities to support security investigations, accountability, and operational troubleshooting."
      },
      {
        "t": "p",
        "html": "Logs may include:"
      },
      {
        "t": "ul",
        "items": [
          "User login events.",
          "Permission changes.",
          "Data access events.",
          "Administrative actions.",
          "Configuration changes.",
          "Integration activity."
        ]
      },
      {
        "t": "h3",
        "text": "6.3 Alerting"
      },
      {
        "t": "p",
        "html": "Where appropriate, RVYO uses alerting mechanisms to identify and respond to potential security or operational incidents."
      },
      {
        "t": "p",
        "html": "Continuous monitoring, anomaly detection, and incident-response planning are important components of a mature SaaS security programme."
      },
      {
        "t": "h2",
        "text": "7. Incident Response"
      },
      {
        "t": "h3",
        "text": "7.1 Incident response plan"
      },
      {
        "t": "p",
        "html": "RVYO maintains an incident-response process to help identify, assess, contain, and resolve security incidents."
      },
      {
        "t": "p",
        "html": "Our process may include:"
      },
      {
        "t": "ul",
        "items": [
          "Detection and triage.",
          "Impact assessment.",
          "Containment and mitigation.",
          "Investigation and root-cause analysis.",
          "Customer notification, where required.",
          "Recovery and remediation.",
          "Post-incident review."
        ]
      },
      {
        "t": "h3",
        "text": "7.2 Customer notification"
      },
      {
        "t": "p",
        "html": "Where a security incident affects customer data and notification is required by applicable law or contract, RVYO will notify affected customers without undue delay."
      },
      {
        "t": "h3",
        "text": "7.3 Continuous improvement"
      },
      {
        "t": "p",
        "html": "After an incident, we review what happened and take steps to improve our security controls, processes, and response capabilities."
      },
      {
        "t": "p",
        "html": "A defined and tested incident-response process is an important part of secure SaaS operations."
      },
      {
        "t": "h2",
        "text": "8. Business Continuity"
      },
      {
        "t": "h3",
        "text": "8.1 Backups"
      },
      {
        "t": "p",
        "html": "RVYO may maintain backups of customer data to support recovery in the event of data loss, system failure, or other operational disruption."
      },
      {
        "t": "p",
        "html": "Backup frequency, retention period, and recovery capabilities may vary based on the Services and infrastructure configuration."
      },
      {
        "t": "h3",
        "text": "8.2 Disaster recovery"
      },
      {
        "t": "p",
        "html": "RVYO maintains operational practices to support continuity and recovery in the event of a major disruption."
      },
      {
        "t": "p",
        "html": "This may include:"
      },
      {
        "t": "ul",
        "items": [
          "Backup and restore procedures.",
          "Infrastructure recovery plans.",
          "Incident escalation.",
          "Service restoration processes.",
          "Business continuity planning."
        ]
      },
      {
        "t": "h3",
        "text": "8.3 Testing"
      },
      {
        "t": "p",
        "html": "Where appropriate, RVYO tests backup and recovery processes to help ensure they remain effective."
      },
      {
        "t": "h2",
        "text": "9. Vendor and Sub-Processor Security"
      },
      {
        "t": "p",
        "html": "RVYO may use third-party providers and sub-processors to support the delivery of the Services."
      },
      {
        "t": "p",
        "html": "These may include:"
      },
      {
        "t": "ul",
        "items": [
          "Cloud hosting providers.",
          "Payment processors.",
          "Email service providers.",
          "Communication providers.",
          "Analytics providers.",
          "Customer support tools.",
          "Security and monitoring providers."
        ]
      },
      {
        "t": "p",
        "html": "We aim to work with providers that maintain appropriate security practices and contractual safeguards."
      },
      {
        "t": "p",
        "html": "Customers will be notified of material changes to sub-processors where required by applicable law or contract."
      },
      {
        "t": "h2",
        "text": "10. Compliance and Certifications"
      },
      {
        "t": "p",
        "html": "RVYO is committed to maintaining appropriate security and privacy practices."
      },
      {
        "t": "p",
        "html": "Where applicable, RVYO may pursue or maintain compliance frameworks, certifications, or independent assessments."
      },
      {
        "t": "p",
        "html": "We will only publish claims about certifications, audits, or compliance frameworks when they are accurate, current, and verifiable."
      },
      {
        "t": "p",
        "html": "Do not claim SOC 2, ISO 27001, GDPR compliance, HIPAA compliance, or any other certification unless RVYO has obtained and can substantiate the relevant certification or assessment."
      },
      {
        "t": "h2",
        "text": "11. Customer Responsibilities"
      },
      {
        "t": "p",
        "html": "Security is a shared responsibility."
      },
      {
        "t": "p",
        "html": "Customers and users are responsible for:"
      },
      {
        "t": "ul",
        "items": [
          "Keeping login credentials confidential.",
          "Using strong, unique passwords.",
          "Enabling multi-factor authentication where available.",
          "Managing user access and permissions.",
          "Reviewing and approving user roles.",
          "Ensuring that Customer Data is collected lawfully.",
          "Obtaining necessary consents from clients, employees, and vendors.",
          "Using third-party integrations in accordance with their terms.",
          "Reporting suspected security incidents promptly."
        ]
      },
      {
        "t": "h2",
        "text": "12. Reporting a Security Issue"
      },
      {
        "t": "p",
        "html": "If you believe you have discovered a security vulnerability or experienced a security incident involving RVYO, please contact us immediately."
      },
      {
        "t": "p",
        "html": "<b>Email:</b> [Insert Security Email]<br> <b>Website:</b> [Insert Website URL]"
      },
      {
        "t": "p",
        "html": "Please include:"
      },
      {
        "t": "ul",
        "items": [
          "A clear description of the issue.",
          "Steps to reproduce the issue, where applicable.",
          "Affected URLs, accounts, or systems.",
          "Screenshots or supporting evidence.",
          "Your contact information."
        ]
      },
      {
        "t": "p",
        "html": "We request that you do not publicly disclose potential vulnerabilities until we have had a reasonable opportunity to investigate and address them."
      },
      {
        "t": "h2",
        "text": "13. Changes to This Page"
      },
      {
        "t": "p",
        "html": "We may update this Security page from time to time to reflect changes in our security practices, infrastructure, services, or applicable legal requirements."
      },
      {
        "t": "p",
        "html": "When we make material changes, we will update the “Last Updated” date and may notify you through the Services, email, or our website."
      },
      {
        "t": "h2",
        "text": "14. Contact Us"
      },
      {
        "t": "p",
        "html": "If you have questions about RVYO’s security practices, contact:"
      },
      {
        "t": "p",
        "html": "<b>RVYO<br> [Insert Legal Entity Name]<br> [Insert Registered Address]<br> Email:</b> [Insert Security Email]<br> <b>Website:</b> [Insert Website URL]"
      }
    ]
  },
  "acceptable-use-policy": {
    "eyebrow": "Acceptable Use Policy",
    "title": "Using RVYO responsibly",
    "intro": "The rules every user, team and organisation agrees to follow when using RVYO.",
    "effectiveDate": "[Insert Date]",
    "lastUpdated": "[Insert Date]",
    "blocks": [
      {
        "t": "p",
        "html": "This Acceptable Use Policy (“<b>Policy</b>”) explains the rules for using the RVYO platform, website, mobile application, APIs, integrations, and related services (collectively, the “<b>Services</b>”)."
      },
      {
        "t": "p",
        "html": "It applies to every user, customer, team member, administrator, and organisation that accesses or uses RVYO."
      },
      {
        "t": "p",
        "html": "By using the Services, you agree to follow this Policy. If you do not agree, do not use the Services."
      },
      {
        "t": "p",
        "html": "This Policy should be read together with our <b>Terms of Service</b>, <b>Privacy Policy</b>, <b>Cookie Policy</b>, and <b>Data Processing Policy</b>."
      },
      {
        "t": "h2",
        "text": "1. Purpose"
      },
      {
        "t": "p",
        "html": "RVYO is a technology platform designed to help interior design businesses manage leads, projects, BOQs, proposals, invoices, expenses, vendors, documents, and client communication."
      },
      {
        "t": "p",
        "html": "We provide the Services to support lawful, professional, and responsible business use."
      },
      {
        "t": "p",
        "html": "This Policy helps protect:"
      },
      {
        "t": "ul",
        "items": [
          "Our customers and their data.",
          "Our platform and infrastructure.",
          "Our team and service providers.",
          "Other users and third parties.",
          "The integrity and availability of the Services."
        ]
      },
      {
        "t": "h2",
        "text": "2. Who Must Follow This Policy"
      },
      {
        "t": "p",
        "html": "This Policy applies to:"
      },
      {
        "t": "ul",
        "items": [
          "Individual users.",
          "Business owners.",
          "Interior designers.",
          "Design studios.",
          "Design-build firms.",
          "Project managers.",
          "Team members.",
          "Administrators.",
          "Contractors and vendors, where applicable.",
          "Any person accessing RVYO through an authorised account."
        ]
      },
      {
        "t": "p",
        "html": "If you use RVYO on behalf of an organisation, you are responsible for ensuring that everyone in your organisation follows this Policy."
      },
      {
        "t": "h2",
        "text": "3. Permitted Use"
      },
      {
        "t": "p",
        "html": "You may use RVYO only for lawful business purposes related to managing and operating your interior design business."
      },
      {
        "t": "p",
        "html": "You may use the Services to:"
      },
      {
        "t": "ul",
        "items": [
          "Manage leads, clients, and projects.",
          "Create and manage BOQs, estimates, proposals, and invoices.",
          "Manage materials, vendors, procurement, and project workflows.",
          "Record and track expenses and payments.",
          "Create and share mood boards and business documents.",
          "Communicate with clients, team members, and vendors.",
          "Access reports, analytics, and project information.",
          "Use available integrations and connected tools."
        ]
      },
      {
        "t": "p",
        "html": "You must use the Services in a manner that is professional, lawful, and consistent with these Terms."
      },
      {
        "t": "h2",
        "text": "4. Account and Access Rules"
      },
      {
        "t": "h3",
        "text": "4.1 Account security"
      },
      {
        "t": "p",
        "html": "You are responsible for:"
      },
      {
        "t": "ul",
        "items": [
          "Keeping your login credentials confidential.",
          "Not sharing your account with unauthorised users.",
          "Using strong, unique passwords.",
          "Enabling multi-factor authentication where available.",
          "Promptly reporting suspected unauthorised access.",
          "Managing access and permissions for your team."
        ]
      },
      {
        "t": "h3",
        "text": "4.2 Accurate information"
      },
      {
        "t": "p",
        "html": "You must provide accurate, current, and complete information when creating an account and using the Services."
      },
      {
        "t": "p",
        "html": "You must not create an account using false, misleading, or unauthorised information."
      },
      {
        "t": "h3",
        "text": "4.3 Account ownership"
      },
      {
        "t": "p",
        "html": "If you create an account on behalf of an organisation, you represent that you are authorised to do so."
      },
      {
        "t": "p",
        "html": "The organisation may control, manage, and revoke access to accounts created for its business purposes."
      },
      {
        "t": "h3",
        "text": "4.4 No account sharing"
      },
      {
        "t": "p",
        "html": "You must not share your account credentials with others."
      },
      {
        "t": "p",
        "html": "Each user must use their own authorised account."
      },
      {
        "t": "h2",
        "text": "5. Data and Content Rules"
      },
      {
        "t": "h3",
        "text": "5.1 Your responsibility"
      },
      {
        "t": "p",
        "html": "You are responsible for the data, documents, images, files, and other content you upload, store, share, or transmit through RVYO."
      },
      {
        "t": "p",
        "html": "This includes:"
      },
      {
        "t": "ul",
        "items": [
          "Client information.",
          "Employee information.",
          "Vendor information.",
          "Project documents.",
          "BOQs and estimates.",
          "Invoices and payment records.",
          "Images and mood boards.",
          "Messages and communications."
        ]
      },
      {
        "t": "h3",
        "text": "5.2 Rights and permissions"
      },
      {
        "t": "p",
        "html": "You must ensure that you have the legal right to upload, store, and share any content you submit to RVYO."
      },
      {
        "t": "p",
        "html": "You must obtain necessary consents and permissions from clients, employees, vendors, and other individuals before uploading their personal data."
      },
      {
        "t": "h3",
        "text": "5.3 Personal data"
      },
      {
        "t": "p",
        "html": "You must not upload, store, or share personal data unless:"
      },
      {
        "t": "ul",
        "items": [
          "You have a lawful basis to do so.",
          "You have obtained necessary consents, where required.",
          "The data is relevant and necessary for your business purpose.",
          "You comply with applicable privacy and data-protection laws."
        ]
      },
      {
        "t": "p",
        "html": "Under India’s Digital Personal Data Protection Act, 2023, consent must be free, specific, informed, unconditional, and unambiguous, given through a clear affirmative action, and limited to the personal data necessary for the specified purpose."
      },
      {
        "t": "h3",
        "text": "5.4 Client and vendor data"
      },
      {
        "t": "p",
        "html": "You must not upload, store, or share client or vendor data unless you have the right to do so."
      },
      {
        "t": "p",
        "html": "You must respect the privacy and confidentiality of your clients, employees, vendors, and other third parties."
      },
      {
        "t": "h2",
        "text": "6. Prohibited Content"
      },
      {
        "t": "p",
        "html": "You must not upload, display, publish, transmit, store, update, or share content that:"
      },
      {
        "t": "ul",
        "items": [
          "Is unlawful or violates applicable laws.",
          "Infringes intellectual property, privacy, confidentiality, or other rights.",
          "Is defamatory, misleading, fraudulent, or deceptive.",
          "Is obscene, pornographic, or sexually explicit.",
          "Is invasive of another person’s privacy, including bodily privacy.",
          "Is harassing, threatening, abusive, or discriminatory.",
          "Is hateful, violent, or promotes violence.",
          "Relates to or encourages money laundering, gambling, or other unlawful activity.",
          "Contains malware, viruses, or malicious code.",
          "Contains false or misleading claims.",
          "Impersonates another person or organisation."
        ]
      },
      {
        "t": "p",
        "html": "These restrictions align with the types of unlawful or harmful content prohibited under India’s Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021."
      },
      {
        "t": "h2",
        "text": "7. Prohibited Activities"
      },
      {
        "t": "p",
        "html": "You must not use RVYO to:"
      },
      {
        "t": "ul",
        "items": [
          "Violate applicable laws or regulations.",
          "Infringe the rights of others.",
          "Send spam, unsolicited messages, or unlawful marketing.",
          "Harass, threaten, or abuse other users.",
          "Impersonate another person or organisation.",
          "Misrepresent your identity or affiliation.",
          "Engage in fraudulent, deceptive, or misleading activity.",
          "Upload malicious code, viruses, or harmful files.",
          "Attempt to gain unauthorised access to RVYO systems or other user accounts.",
          "Interfere with, disrupt, or impair the Services.",
          "Probe, scan, or test the security of the Services without written permission.",
          "Circumvent security controls or access restrictions.",
          "Reverse engineer, decompile, or attempt to extract source code, except where permitted by law.",
          "Resell, sublicense, or provide the Services to third parties without RVYO’s written consent.",
          "Use automated tools to scrape, extract, or misuse data without authorisation.",
          "Use the Services to send unlawful or unwanted communications.",
          "Use the Services in a way that could harm RVYO, its customers, or its reputation."
        ]
      },
      {
        "t": "h2",
        "text": "8. Integration and API Rules"
      },
      {
        "t": "h3",
        "text": "8.1 Third-party integrations"
      },
      {
        "t": "p",
        "html": "You may use available integrations only in accordance with:"
      },
      {
        "t": "ul",
        "items": [
          "These Terms.",
          "This Policy.",
          "The third party’s terms and privacy policy.",
          "Applicable laws and regulations."
        ]
      },
      {
        "t": "p",
        "html": "Available integrations may include:"
      },
      {
        "t": "ul",
        "items": [
          "Razorpay.",
          "Meta Ads.",
          "Google Ads.",
          "WhatsApp.",
          "Email.",
          "Custom website forms."
        ]
      },
      {
        "t": "h3",
        "text": "8.2 API use"
      },
      {
        "t": "p",
        "html": "If you access RVYO through APIs or developer tools, you must:"
      },
      {
        "t": "ul",
        "items": [
          "Use API keys securely.",
          "Follow rate limits and usage guidelines.",
          "Not misuse or abuse API access.",
          "Not attempt to bypass security controls.",
          "Not use APIs to access data without authorisation.",
          "Not use APIs to send spam or unlawful communications."
        ]
      },
      {
        "t": "h3",
        "text": "8.3 Integration responsibility"
      },
      {
        "t": "p",
        "html": "You are responsible for ensuring that your use of integrations complies with applicable laws and third-party terms."
      },
      {
        "t": "p",
        "html": "RVYO does not control third-party platforms and is not responsible for their actions, availability, or policies."
      },
      {
        "t": "h2",
        "text": "9. Communication Rules"
      },
      {
        "t": "p",
        "html": "You must use RVYO communication tools responsibly."
      },
      {
        "t": "p",
        "html": "You must not use RVYO to:"
      },
      {
        "t": "ul",
        "items": [
          "Send spam or unsolicited messages.",
          "Harass or threaten others.",
          "Send misleading or fraudulent messages.",
          "Impersonate another person or organisation.",
          "Send unlawful or harmful content.",
          "Misuse client or vendor contact information.",
          "Send messages without proper consent, where required."
        ]
      },
      {
        "t": "p",
        "html": "You must comply with applicable communication and privacy laws when using email, WhatsApp, or other communication channels."
      },
      {
        "t": "h2",
        "text": "10. Intellectual Property"
      },
      {
        "t": "p",
        "html": "You must respect RVYO’s intellectual property rights."
      },
      {
        "t": "p",
        "html": "You must not:"
      },
      {
        "t": "ul",
        "items": [
          "Copy, modify, or create derivative works from the Services.",
          "Remove proprietary notices or branding.",
          "Use RVYO’s name, logo, or branding without written permission.",
          "Reverse engineer or decompile the Services.",
          "Use RVYO’s content or documentation without permission."
        ]
      },
      {
        "t": "p",
        "html": "You must also respect the intellectual property rights of others."
      },
      {
        "t": "h2",
        "text": "11. Enforcement"
      },
      {
        "t": "p",
        "html": "RVYO may investigate suspected violations of this Policy."
      },
      {
        "t": "p",
        "html": "We may take action where we believe this Policy has been breached, including:"
      },
      {
        "t": "ul",
        "items": [
          "Warning the user.",
          "Restricting access.",
          "Suspending the account.",
          "Terminating the account.",
          "Removing content.",
          "Reporting unlawful activity to authorities.",
          "Taking legal action, where necessary."
        ]
      },
      {
        "t": "p",
        "html": "We aim to act fairly and proportionately, but we may take immediate action where there is a serious risk to security, safety, legality, or platform integrity."
      },
      {
        "t": "h2",
        "text": "12. Reporting Violations"
      },
      {
        "t": "p",
        "html": "If you believe someone is violating this Policy, please report it to:"
      },
      {
        "t": "p",
        "html": "<b>Email:</b> [Insert Support Email]<br> <b>Website:</b> [Insert Website URL]"
      },
      {
        "t": "p",
        "html": "Include:"
      },
      {
        "t": "ul",
        "items": [
          "A clear description of the issue.",
          "Relevant URLs, accounts, or content.",
          "Screenshots or supporting evidence.",
          "Your contact information."
        ]
      },
      {
        "t": "p",
        "html": "We may contact you for additional information before taking action."
      },
      {
        "t": "h2",
        "text": "13. Changes to This Policy"
      },
      {
        "t": "p",
        "html": "RVYO may update this Policy from time to time."
      },
      {
        "t": "p",
        "html": "When we make material changes, we will update the “Last Updated” date and may notify you through the Services, email, or our website."
      },
      {
        "t": "p",
        "html": "Continued use of the Services after changes are published constitutes acceptance of the updated Policy."
      },
      {
        "t": "h2",
        "text": "14. Contact Us"
      },
      {
        "t": "p",
        "html": "If you have questions about this Acceptable Use Policy, contact:"
      },
      {
        "t": "p",
        "html": "<b>RVYO<br> [Insert Legal Entity Name]<br> [Insert Registered Address]<br> Email:</b> [Insert Support Email]<br> <b>Website:</b> [Insert Website URL]"
      }
    ]
  },
} satisfies Record<string, LegalPolicy>;

export type LegalSlug = keyof typeof LEGAL_POLICIES;
