import { getActiveTestimonials } from "@/lib/testimonials";
import { TestimonialsShowcase } from "@/components/sections/testimonials-showcase";

/**
 * «نظرات مشتریان» — server half. Loads the active testimonials managed in
 * admin (/admin/testimonials) and hides itself when there are none.
 */
export async function TestimonialsSection() {
  let items: Awaited<ReturnType<typeof getActiveTestimonials>> = [];
  try {
    items = await getActiveTestimonials();
  } catch (error) {
    console.error("TestimonialsSection: failed to load testimonials", error);
  }
  if (items.length === 0) return null;
  return <TestimonialsShowcase items={items} />;
}
