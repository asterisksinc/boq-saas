export type BusinessType =
    | "manufacturer" | "distributor" | "wholesaler" | "retailer" | "dealer"
    | "contractor" | "service_provider" | "fabricator" | "custom_manufacturer";

export type ListingStatus = "draft" | "submitted" | "under_review" | "verified" | "certified" | "rejected" | "suspended" | "archived";

export interface Category {
    key: string;
    label: string;
    subcategories: string[];
}

export interface VendorContact {
    phone: string;
    email: string;
    address: string;
}

export const CATEGORIES: Category[] = [
    { key: "flooring", label: "Flooring & Surfaces", subcategories: ["Tiles", "Marble", "Italian Marble", "Granite", "Quartz", "Wooden Flooring", "Natural Stone"] },
    { key: "wood", label: "Wood & Boards", subcategories: ["Plywood", "MDF", "HDF", "Veneer", "Laminates"] },
    { key: "furniture", label: "Furniture", subcategories: ["Custom Furniture", "Modular Furniture", "Upholstery"] },
    { key: "lighting", label: "Lighting", subcategories: ["Decorative Lighting", "Architectural Lighting", "Outdoor Lighting", "Smart Lighting"] },
    { key: "fabrics", label: "Fabrics & Furnishing", subcategories: ["Curtains", "Upholstery Fabric", "Blinds", "Carpets"] },
    { key: "kitchen", label: "Kitchen & Hardware", subcategories: ["Hinges", "Channels", "Handles", "Kitchen Accessories", "Modular Kitchen Hardware"] },
    { key: "bathroom", label: "Bathroom & Sanitaryware", subcategories: ["Faucets", "Basins", "Sanitaryware", "Shower Systems"] },
    { key: "wall", label: "Wall & Ceiling", subcategories: ["Wallpaper", "Wall Panels", "Paint", "False Ceiling"] },
    { key: "glass", label: "Glass & Metal", subcategories: ["Toughened Glass", "Aluminium", "Stainless Steel"] },
    { key: "decor", label: "Decor & Accessories", subcategories: ["Mirrors", "Artwork", "Decorative Objects"] },
    { key: "appliances", label: "Appliances", subcategories: ["Kitchen Appliances", "HVAC", "Home Automation"] },
    { key: "services", label: "Services", subcategories: ["Civil Work", "Carpentry", "Electrical", "Installation"] },
];

export const CATEGORY_LABEL: Record<string, string> = Object.fromEntries(CATEGORIES.map((c) => [c.key, c.label]));

export const BUSINESS_TYPES: Array<{ value: BusinessType; label: string }> = [
    { value: "manufacturer", label: "Manufacturer" },
    { value: "distributor", label: "Distributor" },
    { value: "wholesaler", label: "Wholesaler" },
    { value: "retailer", label: "Retailer" },
    { value: "dealer", label: "Dealer" },
    { value: "contractor", label: "Contractor" },
    { value: "service_provider", label: "Service Provider" },
    { value: "fabricator", label: "Fabricator" },
    { value: "custom_manufacturer", label: "Custom Manufacturer" },
];

export const BUSINESS_TYPE_LABEL = Object.fromEntries(BUSINESS_TYPES.map((t) => [t.value, t.label])) as Record<BusinessType, string>;

export type RadiusOption = 5 | 10 | 25 | 50 | 100 | "city" | "state";
export const RADIUS_OPTIONS: Array<{ value: RadiusOption; label: string }> = [
    { value: 5, label: "5 km" },
    { value: 10, label: "10 km" },
    { value: 25, label: "25 km" },
    { value: 50, label: "50 km" },
    { value: 100, label: "100 km" },
    { value: "city", label: "Entire city" },
    { value: "state", label: "Entire state" },
];

export interface Place {
    id: string;
    label: string;
    kind: "city" | "area" | "pincode";
    city: string;
    state: string;
    lat: number;
    lng: number;
}

export const PLACES: Place[] = [
    { id: "hyd", label: "Hyderabad, Telangana", kind: "city", city: "Hyderabad", state: "Telangana", lat: 17.385, lng: 78.4867 },
    { id: "hyd-banjara", label: "Banjara Hills, Hyderabad", kind: "area", city: "Hyderabad", state: "Telangana", lat: 17.4156, lng: 78.4347 },
    { id: "hyd-gachi", label: "Gachibowli, Hyderabad", kind: "area", city: "Hyderabad", state: "Telangana", lat: 17.4401, lng: 78.3489 },
    { id: "hyd-500034", label: "500034 · Banjara Hills, Hyderabad", kind: "pincode", city: "Hyderabad", state: "Telangana", lat: 17.4156, lng: 78.4347 },
    { id: "blr", label: "Bengaluru, Karnataka", kind: "city", city: "Bengaluru", state: "Karnataka", lat: 12.9716, lng: 77.5946 },
    { id: "blr-indira", label: "Indiranagar, Bengaluru", kind: "area", city: "Bengaluru", state: "Karnataka", lat: 12.9784, lng: 77.6408 },
    { id: "blr-whitefield", label: "Whitefield, Bengaluru", kind: "area", city: "Bengaluru", state: "Karnataka", lat: 12.9698, lng: 77.75 },
    { id: "pune", label: "Pune, Maharashtra", kind: "city", city: "Pune", state: "Maharashtra", lat: 18.5204, lng: 73.8567 },
    { id: "pune-kp", label: "Koregaon Park, Pune", kind: "area", city: "Pune", state: "Maharashtra", lat: 18.5362, lng: 73.8939 },
    { id: "chennai", label: "Chennai, Tamil Nadu", kind: "city", city: "Chennai", state: "Tamil Nadu", lat: 13.0827, lng: 80.2707 },
    { id: "chennai-adyar", label: "Adyar, Chennai", kind: "area", city: "Chennai", state: "Tamil Nadu", lat: 13.0012, lng: 80.2565 },
    { id: "mumbai", label: "Mumbai, Maharashtra", kind: "city", city: "Mumbai", state: "Maharashtra", lat: 19.076, lng: 72.8777 },
    { id: "mumbai-andheri", label: "Andheri East, Mumbai", kind: "area", city: "Mumbai", state: "Maharashtra", lat: 19.1136, lng: 72.8697 },
];

export const POPULAR_CITIES = ["hyd", "blr", "pune", "chennai", "mumbai"];

export const NEARBY_CITIES: Record<string, string[]> = {
    Hyderabad: ["Bengaluru", "Pune"],
    Bengaluru: ["Chennai", "Hyderabad"],
    Pune: ["Mumbai", "Hyderabad"],
    Chennai: ["Bengaluru", "Hyderabad"],
    Mumbai: ["Pune"],
};

export interface Review {
    author: string;
    company: string;
    rating: number;
    date: string;
    text: string;
    verifiedInteraction: boolean;
}

export interface Vendor {
    id: string;
    name: string;
    initials: string;
    description: string;
    categories: string[];
    materials: string[];
    brands: string[];
    businessTypes: BusinessType[];
    years: number;
    rating: number | null;
    reviewCount: number;
    area: string;
    city: string;
    state: string;
    pincode: string;
    lat: number | null;
    lng: number | null;
    status: ListingStatus;
    verifiedOn: string | null;
    certification: { approvedOn: string; reviewDue: string } | null;
    hours: { open: string; close: string; days: string };
    hasCatalogue: boolean;
    hasPortfolio: boolean;
    delivery: { local: boolean; outstation: boolean };
    installation: boolean;
    serviceAreas: string[];
    installationAreas: string[];
    minOrder: string | null;
    languages: string[];
    portfolio: Array<{ title: string; caption: string }>;
    reviews: Review[];
    updatedAt: string;
}

export function getPlace(id: string) {
    return PLACES.find((place) => place.id === id) ?? null;
}

export function isDiscoverable(vendor: Vendor) {
    return vendor.status === "verified" || vendor.status === "certified";
}

export function isCertified(vendor: Vendor, now = new Date()) {
    return vendor.status === "certified" && !!vendor.certification && new Date(vendor.certification.reviewDue) >= now;
}
