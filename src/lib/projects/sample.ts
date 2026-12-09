import { randomUUID } from "crypto";
import type {
  FeatureStatus,
  LinkKind,
  MilestoneStatus,
  ProjectInput,
  TechGroup,
} from "@/lib/projects/types";

/**
 * A fully filled example entry ("Transport Management System") so a new workspace can see what a great
 * portfolio record looks like. The client is fictional; every URL uses the reserved `.example` domains.
 * No gallery images on purpose — we don't ship fake screenshots.
 */

const id = () => randomUUID();

const feature = (title: string, description: string, status: FeatureStatus = "done") => ({
  id: id(),
  title,
  description,
  status,
});

const tech = (group: TechGroup, ...names: string[]) => names.map((name) => ({ id: id(), name, group }));

const link = (kind: LinkKind, label: string, url: string, isPublic: boolean) => ({ id: id(), kind, label, url, isPublic });

const milestone = (title: string, date: string, status: MilestoneStatus, description: string) => ({
  id: id(),
  title,
  date,
  status,
  description,
});

export function buildSampleProject(): ProjectInput {
  return {
    name: "Transport Management System",
    tagline: "Dispatch, live tracking and same-day billing for a 300-truck regional carrier",
    summary:
      "An end-to-end TMS that replaced spreadsheets, phone calls and paper delivery notes with one platform: planners dispatch loads in a few clicks, customers follow deliveries live, drivers capture proof of delivery on their phones and invoices go out the same day.",
    status: "live",
    type: "saas",
    industry: "Logistics",
    accent: "blue",
    logoUrl: "",
    coverUrl: "",
    featured: true,
    tags: ["Logistics", "Fleet management", "Real-time tracking", "Route optimisation", "Mobile app", "Sample"],
    client: {
      name: "Sarah Mitchell",
      company: "Atlas Ridge Logistics",
      country: "United States",
      email: "operations@atlasridge.example",
      phone: "+1 555 0142",
      website: "https://atlasridge.example",
    },
    overview: {
      problem:
        "Atlas Ridge ran 300+ trucks across 14 depots on spreadsheets, WhatsApp groups and a 15-year-old desktop billing tool. Dispatchers spent hours on the phone confirming driver locations, customers called repeatedly for ETAs, paper delivery notes went missing and invoices lagged deliveries by up to three weeks.",
      solution:
        "We built a cloud TMS made of three connected apps: a dispatcher web console, a driver mobile app and a branded customer tracking portal. Orders arrive from the customer portal, email or EDI, are auto-assigned to the best truck using live GPS, capacity and driver hours, and are routed with traffic-aware optimisation. Drivers receive their jobs on the phone, capture photos, barcodes and e-signatures as proof of delivery, and every completed trip flows straight into invoicing and the accounting system.",
      results:
        "Six months after go-live, empty miles were down 18%, on-time delivery rose from 86% to 97% and invoices are issued the same day as delivery. Each dispatcher now handles 40% more loads without overtime, and customer \"where is my truck?\" calls dropped by more than 70%.",
    },
    features: [
      feature(
        "Smart dispatch board",
        "Drag-and-drop load planning on a live map with one-click auto-assignment based on truck location, capacity, trailer type and remaining driver hours."
      ),
      feature(
        "Live GPS tracking",
        "Real-time vehicle positions from telematics and the driver app, geofenced arrival/departure events at depots and customer sites, and automatic delay alerts."
      ),
      feature(
        "Route optimisation",
        "Multi-stop, traffic-aware routes that respect delivery time windows, vehicle restrictions and fuel cost — re-optimised automatically when plans change."
      ),
      feature(
        "Driver mobile app",
        "Android and iOS app with the day's jobs, turn-by-turn navigation, offline mode for low-signal areas and in-app chat with dispatch."
      ),
      feature(
        "Electronic proof of delivery",
        "Photos, e-signatures, barcode scans and exception reasons captured at the door and synced instantly to the order and the customer."
      ),
      feature(
        "Customer tracking portal",
        "Branded live-tracking links, ETA notifications by SMS and email, and self-service download of PODs and invoices."
      ),
      feature(
        "Automated invoicing",
        "Rate cards, fuel surcharges and accessorial charges applied automatically; invoices are generated on delivery and synced to QuickBooks."
      ),
      feature(
        "Fuel & maintenance",
        "Fuel-card imports, service schedules, digital inspection checklists and breakdown logging for every vehicle in the fleet."
      ),
      feature(
        "Analytics & driver scorecards",
        "Dashboards for on-time performance, cost per mile, fleet utilisation and empty miles, plus weekly driver safety scorecards."
      ),
      feature(
        "Compliance & documents",
        "Licence, permit and insurance expiry tracking for drivers and vehicles with automated reminders before anything lapses.",
        "in_progress"
      ),
      feature(
        "Carrier marketplace",
        "Offer overflow loads to vetted subcontractors and receive instant rate confirmations without leaving the TMS.",
        "planned"
      ),
    ],
    tech: [
      ...tech("frontend", "Next.js", "React", "TypeScript", "Tailwind CSS", "Mapbox GL"),
      ...tech("backend", "Node.js", "NestJS", "GraphQL", "BullMQ"),
      ...tech("database", "PostgreSQL + PostGIS", "Redis"),
      ...tech("mobile", "React Native", "Expo"),
      ...tech("cloud", "AWS (ECS, S3, CloudFront)", "Docker", "GitHub Actions"),
      ...tech("integrations", "Google Maps Routes API", "QuickBooks Online", "Twilio SMS", "Telematics webhooks"),
      ...tech("tools", "Figma", "Sentry", "Jira"),
    ],
    metrics: [
      { id: id(), label: "Trucks tracked live", value: "320+" },
      { id: id(), label: "On-time deliveries", value: "97%" },
      { id: id(), label: "Fewer empty miles", value: "18%" },
      { id: id(), label: "Invoice turnaround", value: "Same day" },
    ],
    links: [
      link("live", "Customer tracking portal", "https://tms-demo.example.com", true),
      link("demo", "Interactive demo", "https://demo.tms-demo.example.com", true),
      link("admin", "Dispatcher console", "https://admin.tms-demo.example.com", false),
      link("repository", "Source code", "https://git.example.com/atlas-ridge/tms", false),
      link("docs", "API documentation", "https://docs.tms-demo.example.com", false),
    ],
    credentials: [
      {
        id: id(),
        label: "Customer demo",
        url: "https://demo.tms-demo.example.com",
        username: "demo@tms-demo.example.com",
        password: "Demo-2025!",
        notes: "Read-only dispatcher view loaded with sample data — safe to share with prospects.",
        isPublic: true,
      },
      {
        id: id(),
        label: "Super admin",
        url: "https://admin.tms-demo.example.com",
        username: "ops-admin@atlasridge.example",
        password: "replace-with-the-real-password",
        notes: "Internal only. Full access to billing, rate cards and user management — rotate after every handover.",
        isPublic: false,
      },
    ],
    milestones: [
      milestone(
        "Discovery & workshops",
        "2025-03-14",
        "done",
        "Shadowed dispatchers at three depots, mapped the order-to-cash flow and agreed the MVP scope."
      ),
      milestone(
        "UX design & prototype",
        "2025-04-18",
        "done",
        "Clickable prototypes of the dispatch board, driver app and tracking portal validated with 12 users."
      ),
      milestone(
        "MVP pilot: dispatch & tracking",
        "2025-06-27",
        "done",
        "Dispatch board, live GPS and the driver app piloted at the Denver depot with 40 trucks."
      ),
      milestone(
        "Billing & integrations",
        "2025-08-29",
        "done",
        "Automated invoicing, QuickBooks sync and telematics integration went live for the pilot depot."
      ),
      milestone(
        "Full rollout & go-live",
        "2025-10-06",
        "done",
        "All 14 depots migrated in three waves; the legacy desktop system was switched off."
      ),
      milestone(
        "Phase 2: compliance & carrier marketplace",
        "2027-03-31",
        "in_progress",
        "Document compliance module in QA; carrier marketplace in design with two pilot subcontractors."
      ),
    ],
    team: [
      { id: id(), name: "Daniel Reyes", role: "Project manager" },
      { id: id(), name: "Priya Nair", role: "Lead full-stack engineer" },
      { id: id(), name: "Omar Haddad", role: "Mobile developer" },
      { id: id(), name: "Lena Fischer", role: "UI/UX designer" },
      { id: id(), name: "Marcus Bell", role: "QA & DevOps engineer" },
    ],
    gallery: [],
    startDate: "2025-03-03",
    launchDate: "2025-10-06",
    budget: { amount: 85000, currency: "USD" },
    internalNotes:
      "Sample project — created to show what a complete portfolio entry looks like. Edit it or delete it any time.\n\nSupport retainer: 20 h/month, renews every October. Client prefers status updates on Mondays; escalate production incidents to their ops lead by phone. Phase 2 quote sent in November.",
  };
}
