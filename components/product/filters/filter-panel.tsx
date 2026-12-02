"use client";

import { useFilterContext } from "@/components/product/filters/filter-context";
import { FilterAttribute } from "@/components/product/filters/filter-attribute";
import { FilterBrands } from "@/components/product/filters/filter-brands";
import { FilterCategories } from "@/components/product/filters/filter-categories";
import { FilterOnSale } from "@/components/product/filters/filter-on-sale";
import { FilterPrice } from "@/components/product/filters/filter-price";
import { FilterRating } from "@/components/product/filters/filter-rating";
import { FilterSection } from "@/components/product/filters/filter-section";

/** The full set of filters, shared by the desktop sidebar and mobile sheet. */
export function FilterPanel() {
  const { query, options } = useFilterContext();

  return (
    <div>
      <FilterSection title="دسته‌بندی">
        <FilterCategories />
      </FilterSection>
      <FilterSection title="برند">
        <FilterBrands />
      </FilterSection>
      {options.attributes.map((attribute) => (
        <FilterSection key={attribute.id} title={attribute.name}>
          <FilterAttribute attribute={attribute} />
        </FilterSection>
      ))}
      <FilterSection title="محدوده قیمت">
        <FilterPrice key={`price-${query.minPrice}-${query.maxPrice}`} />
      </FilterSection>
      <FilterSection title="تخفیف">
        <FilterOnSale />
      </FilterSection>
      <FilterSection title="امتیاز" defaultOpen={false}>
        <FilterRating />
      </FilterSection>
    </div>
  );
}
