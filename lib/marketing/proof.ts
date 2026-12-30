// Customer proof for the public site. Every list is empty until there are real, approved entries:
// the website copy says placeholders must not be published. A section with an empty list does not render.

export type Testimonial = { quote: string; name: string; company: string; photo?: string };
export type Metric = { tag: string; value: string; title: string; text: string };

/** Shown on Home, Product Overview and About. Add three or more real quotes to switch the sections on. */
export const TESTIMONIALS: Testimonial[] = [];

/** About › "Our Journey in Data". Use figures you can back up. */
export const COMPANY_METRICS: Metric[] = [];
