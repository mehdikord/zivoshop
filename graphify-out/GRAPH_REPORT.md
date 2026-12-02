# Graph Report - zivoshop  (2026-12-02)

## Corpus Check
- 429 files · ~417,151 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 17 file(s) not represented in the graph (top: (none) 13, .ico 1, .schema 1)

## Summary
- 6401 nodes · 11691 edges · 220 communities (133 shown, 87 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 60 edges (avg confidence: 0.88)
- Token cost: 235,822 input · 0 output

## Graph Freshness
- Built from commit: `b326cef9`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Product.ts
- prismaNamespace.ts
- Order.ts
- User.ts
- AttributeValue.ts
- Address.ts
- Category.ts
- Review.ts
- mobile-menu-drawer.tsx
- OrderStatusHistory.ts
- ProductAttributeValue.ts
- order-detail-dialog.tsx
- City.ts
- OrderItem.ts
- Attribute.ts
- Wishlist.ts
- commonInputTypes.ts
- Testimonial.ts
- types/index.ts
- prismaNamespaceBrowser.ts
- Province.ts
- storefront.ts
- addresses/page.tsx
- Admin.ts
- Media.ts
- Payment.ts
- ProductDetail.ts
- SearchLog.ts
- ProductImage.ts
- ProductVideo.ts
- ReviewImage.ts
- Coupon.ts
- utils.ts
- Brand.ts
- MediaFolder.ts
- product-detail-page.tsx
- allowBuilds
- cart-drawer.tsx
- Banner.ts
- PersonalAccessToken.ts
- ActivityLog.ts
- PasswordResetToken.ts
- SiteSetting.ts
- ContactMessage.ts
- Feature.ts
- Newsletter.ts
- Page.ts
- verifyAdminToken
- logActivity
- PrismaClient
- formatNumber
- client.ts
- enums.ts
- auth.ts
- app/layout.tsx
- media-processing.ts
- utils.ts
- jalali-calendar.tsx
- (dashboard)/page.tsx
- sonner
- product-listing.tsx
- dependencies
- Editorial fashion photography
- compilerOptions
- toEnglishDigits
- settings/route.ts
- package.json
- media-library.tsx
- attributes-manager.tsx
- components.json
- Zivo_PRD.md
- (dashboard)/products/page.tsx
- ActivityLogDelegate
- AddressDelegate
- AdminDelegate
- BannerDelegate
- BrandDelegate
- CategoryDelegate
- CityDelegate
- testimonials-manager.tsx
- ContactMessageDelegate
- CouponDelegate
- FeatureDelegate
- MediaDelegate
- MediaFolderDelegate
- NewsletterDelegate
- OrderDelegate
- OrderItemDelegate
- OrderStatusHistoryDelegate
- PageDelegate
- PasswordResetTokenDelegate
- PaymentDelegate
- PersonalAccessTokenDelegate
- ProductDelegate
- (dashboard)/orders/page.tsx
- ProductDetailDelegate
- ProductImageDelegate
- cart-drawer.tsx
- Skeleton
- ProductVideoDelegate
- ProvinceDelegate
- ReviewDelegate
- ReviewImageDelegate
- SearchLogDelegate
- SiteSettingDelegate
- attributes-admin.ts
- UserDelegate
- WishlistDelegate
- seed-locations.ts
- users/page.tsx
- auth.ts
- zarinpal/route.ts
- header-actions.tsx
- Prisma__ProductClient
- db-config.ts
- MediaLibrary
- scripts
- categories/page.tsx
- activity-logger.ts
- seed-demo.ts
- search-core.tsx
- filter-store.ts
- @prisma/client
- useAuthStore
- cn
- banner-form-dialog.tsx
- Prisma__OrderClient
- Prisma__UserClient
- about-client.tsx
- sections/index.ts
- Prisma__AddressClient
- Prisma__CategoryClient
- sale-showcase.tsx
- Prisma__ReviewClient
- Prisma__CityClient
- admin-sidebar.tsx
- Prisma__OrderItemClient
- Prisma__OrderStatusHistoryClient
- category-form.tsx
- order-status-dialog.tsx
- Prisma__ProvinceClient
- ProductsPage
- Prisma__WishlistClient
- Product photography
- Prisma__AdminClient
- Prisma__BrandClient
- Prisma__CouponClient
- Prisma__MediaClient
- Prisma__MediaFolderClient
- Prisma__PaymentClient
- Prisma__ProductDetailClient
- Prisma__ProductImageClient
- Prisma__ProductVideoClient
- Prisma__ReviewImageClient
- Prisma__SearchLogClient
- product-form.tsx
- Prisma__ActivityLogClient
- Prisma__BannerClient
- Prisma__ContactMessageClient
- Prisma__FeatureClient
- Prisma__NewsletterClient
- Prisma__PageClient
- Prisma__PasswordResetTokenClient
- Prisma__PersonalAccessTokenClient
- Prisma__SiteSettingClient
- PrismaClientBaseOptions
- download-images.sh
- [slug]/page.tsx
- postcss.config.mjs
- migrate-uploads-to-storage.sh
- activity-logs/page.tsx
- product-section.tsx
- hero-slider.tsx
- (dashboard)/orders/[id]/page.tsx
- 38. Footer
- 4. سیستم رنگ
- 63. اولویت‌بندی توسعه
- README.md
- testimonials/[id]/route.ts
- 15. صفحه محصولات
- 17. سیستم سایزبندی
- 28. احراز هویت
- 6. اصول کلی UI/UX
- 7. Responsive Design
- 8. ساختار کلی سایت
- CLAUDE.md
- .claude/CLAUDE.md
- 19. صفحه جزئیات محصول
- 25. Order
- 2. اهداف اصلی پروژه
- 3. هویت بصری برند
- 9. Header
- سند نیازمندی‌های محصول (PRD)
- mega-menu.tsx
- category-showcase.tsx
- product-views.tsx
- formatCount
- media-details-panel.tsx
- header.tsx
- AttributeDelegate
- AttributeValueDelegate
- ProductAttributeValueDelegate
- TestimonialDelegate
- useNavigation
- logo.tsx
- accordion.tsx
- header-search.tsx
- filter-sheet.tsx
- enums.ts
- CheckoutState
- FilterHandlers
- admin/shipping-settings/route.ts
- Prisma__AttributeValueClient
- Prisma__ProductAttributeValueClient
- AuthState
- CartState
- BrandFormDialog
- Prisma__AttributeClient
- Prisma__TestimonialClient

## God Nodes (most connected - your core abstractions)
1. `cn()` - 315 edges
2. `next` - 168 edges
3. `verifyAdminToken()` - 153 edges
4. `react` - 141 edges
5. `lucide-react` - 139 edges
6. `logActivity()` - 99 edges
7. `extractIp()` - 95 edges
8. `extractUserAgent()` - 95 edges
9. `Button()` - 94 edges
10. `toEnglishDigits()` - 88 edges

## Surprising Connections (you probably didn't know these)
- `GET()` --calls--> `verifyAdminToken()`  [EXTRACTED]
  app/api/admin/activity-logs/route.ts → lib/auth.ts
- `GET()` --calls--> `verifyAdminToken()`  [EXTRACTED]
  app/api/admin/activity-logs/stats/route.ts → lib/auth.ts
- `GET()` --calls--> `verifyAdminToken()`  [EXTRACTED]
  app/api/admin/admins/route.ts → lib/auth.ts
- `GET()` --calls--> `verifyAdminToken()`  [EXTRACTED]
  app/api/admin/contact-messages/route.ts → lib/auth.ts
- `POST()` --calls--> `verifyAdminToken()`  [EXTRACTED]
  app/api/admin/contact-messages/route.ts → lib/auth.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Outerwear / cold-weather looks** — public_images_editorial_c, public_images_editorial_coat2, public_images_editorial_d [INFERRED 0.75]
- **Apparel catalog product shots (beauty-* files)** — public_images_beauty_1, public_images_beauty_2, public_images_beauty_3 [INFERRED 0.85]
- **Editorial model shoots for storefront** — public_images_editorial_h, public_images_editorial_i, public_images_editorial_j, public_images_editorial_white, public_images_rack_clothes [INFERRED 0.85]
- **Head-and-shoulders model portraits** — public_images_editorial_a, public_images_editorial_b, public_images_editorial_coat, public_images_editorial_e, public_images_editorial_f [INFERRED 0.85]
- **Placeholder fallback assets** — public_images_placeholder_jpg, public_images_placeholder_svg, public_images_product_placeholder_image [INFERRED 0.95]

## Communities (220 total, 87 thin omitted)

### Community 0 - "Product.ts"
Cohesion: 0.01
Nodes (173): AggregateProduct, DecimalFieldUpdateOperationsInput, EnumProductStatusFieldUpdateOperationsInput, GetProductAggregateType, GetProductGroupByPayload, NullableIntFieldUpdateOperationsInput, Product$attributeValuesArgs, Product$detailsArgs (+165 more)

### Community 1 - "prismaNamespace.ts"
Cohesion: 0.01
Nodes (195): ActivityLogOrderByRelevanceFieldEnum, ActivityLogScalarFieldEnum, AddressOrderByRelevanceFieldEnum, AddressScalarFieldEnum, AdminOrderByRelevanceFieldEnum, AdminScalarFieldEnum, AnyNull, Args (+187 more)

### Community 2 - "Order.ts"
Cohesion: 0.02
Nodes (128): AggregateOrder, EnumOrderStatusFieldUpdateOperationsInput, GetOrderAggregateType, GetOrderGroupByPayload, Order$couponArgs, Order$itemsArgs, Order$paymentsArgs, Order$statusHistoriesArgs (+120 more)

### Community 3 - "User.ts"
Cohesion: 0.02
Nodes (116): AggregateUser, GetUserAggregateType, GetUserGroupByPayload, User$addressesArgs, User$ordersArgs, User$reviewsArgs, User$searchLogsArgs, User$wishlistsArgs (+108 more)

### Community 4 - "AttributeValue.ts"
Cohesion: 0.02
Nodes (90): AggregateAttributeValue, AttributeValue$productsArgs, AttributeValueAggregateArgs, AttributeValueAttributeIdNameCompoundUniqueInput, AttributeValueAvgAggregateInputType, AttributeValueAvgAggregateOutputType, AttributeValueAvgOrderByAggregateInput, AttributeValueCountAggregateInputType (+82 more)

### Community 5 - "Address.ts"
Cohesion: 0.02
Nodes (104): AddressAggregateArgs, AddressAvgAggregateInputType, AddressAvgAggregateOutputType, AddressAvgOrderByAggregateInput, AddressCountAggregateInputType, AddressCountAggregateOutputType, AddressCountArgs, AddressCountOrderByAggregateInput (+96 more)

### Community 6 - "Category.ts"
Cohesion: 0.02
Nodes (104): AggregateCategory, Category$childrenArgs, Category$parentArgs, Category$productsArgs, CategoryAggregateArgs, CategoryAvgAggregateInputType, CategoryAvgAggregateOutputType, CategoryAvgOrderByAggregateInput (+96 more)

### Community 7 - "Review.ts"
Cohesion: 0.02
Nodes (104): AggregateReview, GetReviewAggregateType, GetReviewGroupByPayload, Review$imagesArgs, ReviewAggregateArgs, ReviewAvgAggregateInputType, ReviewAvgAggregateOutputType, ReviewAvgOrderByAggregateInput (+96 more)

### Community 8 - "mobile-menu-drawer.tsx"
Cohesion: 0.18
Nodes (20): formatShortDate(), formatToman(), ProductStatus, Fact(), LoadState, ProductDetail, ProductQuickView(), Section() (+12 more)

### Community 9 - "OrderStatusHistory.ts"
Cohesion: 0.02
Nodes (90): AggregateOrderStatusHistory, GetOrderStatusHistoryAggregateType, GetOrderStatusHistoryGroupByPayload, OrderStatusHistory$adminArgs, OrderStatusHistoryAggregateArgs, OrderStatusHistoryAvgAggregateInputType, OrderStatusHistoryAvgAggregateOutputType, OrderStatusHistoryAvgOrderByAggregateInput (+82 more)

### Community 10 - "ProductAttributeValue.ts"
Cohesion: 0.02
Nodes (89): AggregateProductAttributeValue, GetProductAttributeValueAggregateType, GetProductAttributeValueGroupByPayload, ProductAttributeValueAggregateArgs, ProductAttributeValueAvgAggregateInputType, ProductAttributeValueAvgAggregateOutputType, ProductAttributeValueAvgOrderByAggregateInput, ProductAttributeValueCountAggregateInputType (+81 more)

### Community 11 - "order-detail-dialog.tsx"
Cohesion: 0.06
Nodes (69): ALIGN_LABELS, Banner, BannersPage(), handleDelete(), loadBanners(), positionBadge(), POSITION_COLORS, POSITION_LABELS (+61 more)

### Community 12 - "City.ts"
Cohesion: 0.02
Nodes (89): AggregateCity, City$addressesArgs, CityAggregateArgs, CityAvgAggregateInputType, CityAvgAggregateOutputType, CityAvgOrderByAggregateInput, CityCountAggregateInputType, CityCountAggregateOutputType (+81 more)

### Community 13 - "OrderItem.ts"
Cohesion: 0.02
Nodes (89): AggregateOrderItem, GetOrderItemAggregateType, GetOrderItemGroupByPayload, OrderItemAggregateArgs, OrderItemAvgAggregateInputType, OrderItemAvgAggregateOutputType, OrderItemAvgOrderByAggregateInput, OrderItemCountAggregateInputType (+81 more)

### Community 14 - "Attribute.ts"
Cohesion: 0.03
Nodes (71): AggregateAttribute, Attribute$valuesArgs, AttributeAggregateArgs, AttributeAvgAggregateInputType, AttributeAvgAggregateOutputType, AttributeAvgOrderByAggregateInput, AttributeCountAggregateInputType, AttributeCountAggregateOutputType (+63 more)

### Community 15 - "Wishlist.ts"
Cohesion: 0.02
Nodes (89): AggregateWishlist, GetWishlistAggregateType, GetWishlistGroupByPayload, WishlistAggregateArgs, WishlistAvgAggregateInputType, WishlistAvgAggregateOutputType, WishlistAvgOrderByAggregateInput, WishlistCountAggregateInputType (+81 more)

### Community 16 - "commonInputTypes.ts"
Cohesion: 0.02
Nodes (85): BigIntFilter, BigIntNullableFilter, BigIntNullableWithAggregatesFilter, BigIntWithAggregatesFilter, BoolFilter, BoolWithAggregatesFilter, DateTimeFilter, DateTimeNullableFilter (+77 more)

### Community 17 - "Testimonial.ts"
Cohesion: 0.04
Nodes (55): AggregateTestimonial, GetTestimonialAggregateType, GetTestimonialGroupByPayload, TestimonialAggregateArgs, TestimonialAvgAggregateInputType, TestimonialAvgAggregateOutputType, TestimonialAvgOrderByAggregateInput, TestimonialCountAggregateInputType (+47 more)

### Community 18 - "types/index.ts"
Cohesion: 0.08
Nodes (34): fetchOrder(), generateMetadata(), OrderDetailPage(), Props, AttributeSelector(), FilterAttribute(), ProductCard(), ProductGrid() (+26 more)

### Community 19 - "prismaNamespaceBrowser.ts"
Cohesion: 0.02
Nodes (80): ActivityLogOrderByRelevanceFieldEnum, ActivityLogScalarFieldEnum, AddressOrderByRelevanceFieldEnum, AddressScalarFieldEnum, AdminOrderByRelevanceFieldEnum, AdminScalarFieldEnum, AnyNull, AttributeOrderByRelevanceFieldEnum (+72 more)

### Community 20 - "Province.ts"
Cohesion: 0.02
Nodes (82): AggregateProvince, GetProvinceAggregateType, GetProvinceGroupByPayload, Province$addressesArgs, Province$citiesArgs, ProvinceAggregateArgs, ProvinceAvgAggregateInputType, ProvinceAvgAggregateOutputType (+74 more)

### Community 21 - "storefront.ts"
Cohesion: 0.11
Nodes (24): GET(), GET(), GET(), GET(), POST(), GET(), GET(), AttributeLink (+16 more)

### Community 22 - "addresses/page.tsx"
Cohesion: 0.11
Nodes (32): AccountAddresses(), closeForm(), handleSave(), ApiAddress, mapApiAddress(), AddressTile(), AttributeDialog(), FlagRow() (+24 more)

### Community 23 - "Admin.ts"
Cohesion: 0.03
Nodes (76): Admin$orderStatusHistoriesArgs, AdminAggregateArgs, AdminAvgAggregateInputType, AdminAvgAggregateOutputType, AdminAvgOrderByAggregateInput, AdminCountAggregateInputType, AdminCountAggregateOutputType, AdminCountArgs (+68 more)

### Community 24 - "Media.ts"
Cohesion: 0.03
Nodes (75): AggregateMedia, GetMediaAggregateType, GetMediaGroupByPayload, Media$folderArgs, MediaAggregateArgs, MediaAvgAggregateInputType, MediaAvgAggregateOutputType, MediaAvgOrderByAggregateInput (+67 more)

### Community 25 - "Payment.ts"
Cohesion: 0.03
Nodes (75): AggregatePayment, EnumPaymentStatusFieldUpdateOperationsInput, GetPaymentAggregateType, GetPaymentGroupByPayload, PaymentAggregateArgs, PaymentAvgAggregateInputType, PaymentAvgAggregateOutputType, PaymentAvgOrderByAggregateInput (+67 more)

### Community 26 - "ProductDetail.ts"
Cohesion: 0.03
Nodes (75): AggregateProductDetail, EnumProductDetailTypeFieldUpdateOperationsInput, GetProductDetailAggregateType, GetProductDetailGroupByPayload, ProductDetailAggregateArgs, ProductDetailAvgAggregateInputType, ProductDetailAvgAggregateOutputType, ProductDetailAvgOrderByAggregateInput (+67 more)

### Community 27 - "SearchLog.ts"
Cohesion: 0.03
Nodes (75): AggregateSearchLog, GetSearchLogAggregateType, GetSearchLogGroupByPayload, SearchLog$userArgs, SearchLogAggregateArgs, SearchLogAvgAggregateInputType, SearchLogAvgAggregateOutputType, SearchLogAvgOrderByAggregateInput (+67 more)

### Community 28 - "ProductImage.ts"
Cohesion: 0.03
Nodes (74): AggregateProductImage, GetProductImageAggregateType, GetProductImageGroupByPayload, ProductImageAggregateArgs, ProductImageAvgAggregateInputType, ProductImageAvgAggregateOutputType, ProductImageAvgOrderByAggregateInput, ProductImageCountAggregateInputType (+66 more)

### Community 29 - "ProductVideo.ts"
Cohesion: 0.03
Nodes (74): AggregateProductVideo, GetProductVideoAggregateType, GetProductVideoGroupByPayload, ProductVideoAggregateArgs, ProductVideoAvgAggregateInputType, ProductVideoAvgAggregateOutputType, ProductVideoAvgOrderByAggregateInput, ProductVideoCountAggregateInputType (+66 more)

### Community 30 - "ReviewImage.ts"
Cohesion: 0.03
Nodes (74): AggregateReviewImage, GetReviewImageAggregateType, GetReviewImageGroupByPayload, ReviewImageAggregateArgs, ReviewImageAvgAggregateInputType, ReviewImageAvgAggregateOutputType, ReviewImageAvgOrderByAggregateInput, ReviewImageCountAggregateInputType (+66 more)

### Community 31 - "Coupon.ts"
Cohesion: 0.03
Nodes (72): AggregateCoupon, Coupon$ordersArgs, CouponAggregateArgs, CouponAvgAggregateInputType, CouponAvgAggregateOutputType, CouponAvgOrderByAggregateInput, CouponCountAggregateInputType, CouponCountAggregateOutputType (+64 more)

### Community 32 - "utils.ts"
Cohesion: 0.06
Nodes (38): ShippingConfig, ShippingProvinceRow, ShippingSettingsPage(), ContactClient(), handleSubmit(), validate(), digitsOnly(), NotFound() (+30 more)

### Community 33 - "Brand.ts"
Cohesion: 0.03
Nodes (71): AggregateBrand, Brand$productsArgs, BrandAggregateArgs, BrandAvgAggregateInputType, BrandAvgAggregateOutputType, BrandAvgOrderByAggregateInput, BrandCountAggregateInputType, BrandCountAggregateOutputType (+63 more)

### Community 34 - "MediaFolder.ts"
Cohesion: 0.03
Nodes (71): AggregateMediaFolder, GetMediaFolderAggregateType, GetMediaFolderGroupByPayload, MediaFolder$mediaArgs, MediaFolderAggregateArgs, MediaFolderAvgAggregateInputType, MediaFolderAvgAggregateOutputType, MediaFolderAvgOrderByAggregateInput (+63 more)

### Community 35 - "product-detail-page.tsx"
Cohesion: 0.09
Nodes (29): Price(), Collapsible(), DetailSection(), ProductDetailPage(), handleAdd(), SectionNav(), SECTIONS, SpecRow() (+21 more)

### Community 36 - "allowBuilds"
Cohesion: 0.29
Nodes (6): allowBuilds, esbuild, prisma, @prisma/engines, sharp, unrs-resolver

### Community 37 - "cart-drawer.tsx"
Cohesion: 0.15
Nodes (27): CartSummary(), AddressStep(), CheckoutLayout(), crumbItems, CheckoutStepper(), OrderNotesStep(), OrderSummaryStep(), PaymentStep() (+19 more)

### Community 38 - "Banner.ts"
Cohesion: 0.03
Nodes (57): AggregateBanner, BannerAggregateArgs, BannerAvgAggregateInputType, BannerAvgAggregateOutputType, BannerAvgOrderByAggregateInput, BannerCountAggregateInputType, BannerCountAggregateOutputType, BannerCountArgs (+49 more)

### Community 39 - "PersonalAccessToken.ts"
Cohesion: 0.04
Nodes (55): AggregatePersonalAccessToken, GetPersonalAccessTokenAggregateType, GetPersonalAccessTokenGroupByPayload, PersonalAccessTokenAggregateArgs, PersonalAccessTokenAvgAggregateInputType, PersonalAccessTokenAvgAggregateOutputType, PersonalAccessTokenAvgOrderByAggregateInput, PersonalAccessTokenCountAggregateInputType (+47 more)

### Community 40 - "ActivityLog.ts"
Cohesion: 0.04
Nodes (56): ActivityLogAggregateArgs, ActivityLogAvgAggregateInputType, ActivityLogAvgAggregateOutputType, ActivityLogAvgOrderByAggregateInput, ActivityLogCountAggregateInputType, ActivityLogCountAggregateOutputType, ActivityLogCountArgs, ActivityLogCountOrderByAggregateInput (+48 more)

### Community 41 - "PasswordResetToken.ts"
Cohesion: 0.04
Nodes (56): AggregatePasswordResetToken, DateTimeFieldUpdateOperationsInput, GetPasswordResetTokenAggregateType, GetPasswordResetTokenGroupByPayload, PasswordResetTokenAggregateArgs, PasswordResetTokenAvgAggregateInputType, PasswordResetTokenAvgAggregateOutputType, PasswordResetTokenAvgOrderByAggregateInput (+48 more)

### Community 42 - "SiteSetting.ts"
Cohesion: 0.04
Nodes (56): AggregateSiteSetting, EnumSettingTypeFieldUpdateOperationsInput, GetSiteSettingAggregateType, GetSiteSettingGroupByPayload, SiteSettingAggregateArgs, SiteSettingAvgAggregateInputType, SiteSettingAvgAggregateOutputType, SiteSettingAvgOrderByAggregateInput (+48 more)

### Community 43 - "ContactMessage.ts"
Cohesion: 0.04
Nodes (55): AggregateContactMessage, ContactMessageAggregateArgs, ContactMessageAvgAggregateInputType, ContactMessageAvgAggregateOutputType, ContactMessageAvgOrderByAggregateInput, ContactMessageCountAggregateInputType, ContactMessageCountAggregateOutputType, ContactMessageCountArgs (+47 more)

### Community 44 - "Feature.ts"
Cohesion: 0.04
Nodes (55): AggregateFeature, FeatureAggregateArgs, FeatureAvgAggregateInputType, FeatureAvgAggregateOutputType, FeatureAvgOrderByAggregateInput, FeatureCountAggregateInputType, FeatureCountAggregateOutputType, FeatureCountArgs (+47 more)

### Community 45 - "Newsletter.ts"
Cohesion: 0.04
Nodes (55): AggregateNewsletter, GetNewsletterAggregateType, GetNewsletterGroupByPayload, NewsletterAggregateArgs, NewsletterAvgAggregateInputType, NewsletterAvgAggregateOutputType, NewsletterAvgOrderByAggregateInput, NewsletterCountAggregateInputType (+47 more)

### Community 46 - "Page.ts"
Cohesion: 0.04
Nodes (55): AggregatePage, GetPageAggregateType, GetPageGroupByPayload, PageAggregateArgs, PageAvgAggregateInputType, PageAvgAggregateOutputType, PageAvgOrderByAggregateInput, PageCountAggregateInputType (+47 more)

### Community 47 - "verifyAdminToken"
Cohesion: 0.05
Nodes (36): metadata, GET(), GET(), POST(), GET(), DELETE(), PATCH(), GET() (+28 more)

### Community 48 - "logActivity"
Cohesion: 0.12
Nodes (46): DELETE(), GET(), PATCH(), DELETE(), GET(), PATCH(), GET(), POST() (+38 more)

### Community 50 - "formatNumber"
Cohesion: 0.13
Nodes (28): CardTitle(), CopyButton(), OrderDetailClient(), AccountOrders(), ApiOrder, TabKey, TABS, AccountDashboard() (+20 more)

### Community 51 - "client.ts"
Cohesion: 0.05
Nodes (34): ActivityLog, Address, Admin, Attribute, AttributeValue, Banner, Brand, Category (+26 more)

### Community 52 - "enums.ts"
Cohesion: 0.05
Nodes (36): ActivityLog, Address, Admin, Attribute, AttributeValue, Banner, Brand, Category (+28 more)

### Community 53 - "auth.ts"
Cohesion: 0.11
Nodes (26): DELETE(), GET(), PATCH(), GET(), POST(), GET(), POST(), POST() (+18 more)

### Community 54 - "app/layout.tsx"
Cohesion: 0.10
Nodes (26): GET(), ContactPage(), dynamic, metadata, cormorant, metadata, RootLayout(), vazirmatn (+18 more)

### Community 55 - "media-processing.ts"
Cohesion: 0.04
Nodes (74): BulkBody, POST(), runtime, DELETE(), GET(), parseId(), PATCH(), runtime (+66 more)

### Community 56 - "utils.ts"
Cohesion: 0.21
Nodes (15): Chip, FilterActiveBar(), FilterBrands(), FilterCategories(), FilterContext, FilterContextValue, useFilterContext(), FilterOnSale() (+7 more)

### Community 57 - "jalali-calendar.tsx"
Cohesion: 0.11
Nodes (26): JalaliCalendar(), handleSelectDay(), JalaliCalendarProps, Popover(), PopoverContent(), PopoverDescription(), PopoverHeader(), PopoverTitle() (+18 more)

### Community 58 - "(dashboard)/page.tsx"
Cohesion: 0.12
Nodes (21): AdminDashboardPage(), DashboardStats, formatCurrency(), OrdersChart(), statusConfig, StatusData, actions, QuickActions() (+13 more)

### Community 59 - "sonner"
Cohesion: 0.12
Nodes (18): AdminRow, AdminsPage(), formatDate(), statusOptions, BrandRow, BrandsPage(), FeatureRow, FeaturesPage() (+10 more)

### Community 60 - "product-listing.tsx"
Cohesion: 0.13
Nodes (20): GET(), CatalogFallback(), generateMetadata(), ProductsPage(), SearchParams, toSearchParams(), CatalogPagination(), FilterProvider() (+12 more)

### Community 61 - "dependencies"
Cohesion: 0.06
Nodes (32): dependencies, bcryptjs@^3.0.3, class-variance-authority@^0.7.1, clsx@^2.1.1, dotenv@^17.4.2, @hookform/resolvers@^5.9.0, jalaali-js@^2.0.1, jose@^6.2.9 (+24 more)

### Community 62 - "Editorial fashion photography"
Cohesion: 0.12
Nodes (24): Apparel product photography (hanger/cropped catalog shots), Product shot: chambray heart-print shirt on hanger, Product shot: black 705 logo t-shirt on wooden hanger, Product shot: blush satin jogger pants on model, Clothing rack / retail display imagery, Editorial: auburn-haired model against turquoise window frame, Editorial: studio portrait in blue/violet light, black sweater, Editorial: floral wrap maxi dress with straw bag by the sea (+16 more)

### Community 63 - "compilerOptions"
Cohesion: 0.09
Nodes (22): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+14 more)

### Community 64 - "toEnglishDigits"
Cohesion: 0.15
Nodes (21): GET(), parseDate(), BulkBody, BulkFlag, BulkStatus, Failure, FLAGS, parseIds() (+13 more)

### Community 65 - "settings/route.ts"
Cohesion: 0.60
Nodes (5): GET(), PUT(), readStructuredSettings(), validateSettings(), buildSiteSettings()

### Community 66 - "package.json"
Cohesion: 0.10
Nodes (27): eslintConfig, devDependencies, eslint@^9, eslint-config-next@16.2.0, shadcn@^4.18.0, tailwindcss@^4, @tailwindcss/postcss@^4, tsx@^4.23.12 (+19 more)

### Community 67 - "media-library.tsx"
Cohesion: 0.10
Nodes (28): handleFile(), BrandFormDialogProps, faNumber, FILE_ACCEPT, MAX_IMAGE_BYTES, MAX_VIDEO_BYTES, MEDIA_SORT_OPTIONS, MEDIA_STATUS_OPTIONS (+20 more)

### Community 68 - "attributes-manager.tsx"
Cohesion: 0.11
Nodes (35): ProductAttributesPage(), AdminAttribute, AdminAttributeValue, ApiResult, attributeApi(), HEX_INPUT_RE, moveItem(), normalizeHex() (+27 more)

### Community 69 - "components.json"
Cohesion: 0.11
Nodes (18): aliases, components, hooks, lib, ui, utils, iconLibrary, registries (+10 more)

### Community 70 - "Zivo_PRD.md"
Cohesion: 0.04
Nodes (51): 10. صفحه اصلی, 11. Hero Slider, 12. بخش مزایای خرید, 13. دسته‌بندی‌ها, 14. Product Card, 16. مدل محصول, 18. سیستم رنگ محصول, 1. معرفی محصول (+43 more)

### Community 71 - "(dashboard)/products/page.tsx"
Cohesion: 0.16
Nodes (19): Meta, Option, TONES, BulkPayload, BulkResult, DEFAULT_FILTERS, faNumber, FLAG_LABELS (+11 more)

### Community 79 - "testimonials-manager.tsx"
Cohesion: 0.11
Nodes (25): TestimonialsPage(), Errors, FieldError(), RATING_LABELS, TestimonialDialog(), fa(), Kpi(), Meta (+17 more)

### Community 94 - "(dashboard)/orders/page.tsx"
Cohesion: 0.09
Nodes (28): Avatar(), BULK_TARGETS, csvCell(), DATE_PRESETS, DatePreset, EmptyState(), endOfDay(), ItemStack() (+20 more)

### Community 97 - "cart-drawer.tsx"
Cohesion: 0.13
Nodes (20): CartPage(), metadata, CartDrawer(), handleRemove(), CartItem(), CartPageClient(), handleRemove(), crumbItems (+12 more)

### Community 98 - "Skeleton"
Cohesion: 0.12
Nodes (24): CheckoutFallback(), CheckoutPage(), metadata, metadata, OrderFailedPage(), metadata, OrderSuccessPage(), ProductLoading() (+16 more)

### Community 105 - "attributes-admin.ts"
Cohesion: 0.20
Nodes (25): DELETE(), findValue(), Params, PATCH(), DELETE(), Params, PATCH(), Params (+17 more)

### Community 108 - "seed-locations.ts"
Cohesion: 0.21
Nodes (14): adapter, candidates, CityRow, cleanName(), FA_TO_EN, main(), makeUniqueSlug(), parseCities() (+6 more)

### Community 109 - "users/page.tsx"
Cohesion: 0.16
Nodes (12): formatDate(), statusOptions, UserDetail, UserRow, UsersPage(), formatCurrency(), formatDate(), statusConfig (+4 more)

### Community 110 - "auth.ts"
Cohesion: 0.23
Nodes (9): POST(), POST(), GET(), apiError(), ApiResponse, apiSuccess(), setAdminAuthCookie(), signAdminToken() (+1 more)

### Community 111 - "zarinpal/route.ts"
Cohesion: 0.24
Nodes (10): GET(), POST(), getBaseUrl(), getMerchantId(), requestPayment(), verifyPayment(), ZARINPAL_ERRORS, ZarinpalRequestPayload (+2 more)

### Community 112 - "header-actions.tsx"
Cohesion: 0.18
Nodes (18): RowActions(), folderButton(), RowActionsMenu(), StatusMenu(), AccountMenu(), firstName(), DropdownMenu(), DropdownMenuCheckboxItem() (+10 more)

### Community 114 - "db-config.ts"
Cohesion: 0.19
Nodes (11): DbConfig, DEV_FALLBACK, getDbConfig(), parseDatabaseUrl(), positiveInt(), createPrismaClient(), @prisma/adapter-mariadb@^7.9.1, PrismaClient (+3 more)

### Community 115 - "MediaLibrary"
Cohesion: 0.10
Nodes (22): isAllowedType(), BulkButton(), EmptyState(), IconAction(), MediaLibrary(), bulk(), changeDensity(), changeView() (+14 more)

### Community 116 - "scripts"
Cohesion: 0.15
Nodes (13): scripts, build, db:generate, db:migrate, db:migrate:dev, db:reset, db:seed, db:seed:demo (+5 more)

### Community 117 - "categories/page.tsx"
Cohesion: 0.16
Nodes (16): CategoriesPage(), ListSkeleton(), Segmented(), StatCard(), STATUS_FILTERS, StatusFilter, ViewMode, buildCategoryTree() (+8 more)

### Community 118 - "activity-logger.ts"
Cohesion: 0.24
Nodes (10): GET(), ActivityAction, ActivityActionLabels, ActivityLogEntry, buffer, ensureTimer(), flushBuffer(), registerShutdownHandler() (+2 more)

### Community 119 - "seed-demo.ts"
Cohesion: 0.11
Nodes (25): BANNERS, between(), BRAND_FA, CATALOG, CATEGORY_FA, COLOR_FA, CUSTOMERS, Def (+17 more)

### Community 120 - "search-core.tsx"
Cohesion: 0.19
Nodes (24): BrandChip(), CategoryRow(), CategoryTile(), EmptyView(), escapeRegExp(), Highlight(), IdleView(), LoadingView() (+16 more)

### Community 121 - "filter-store.ts"
Cohesion: 0.24
Nodes (9): useFilters(), zustand, activeFilterCount(), applyFilters(), FilterState, FilterValues, initialState, SORT_OPTIONS (+1 more)

### Community 122 - "@prisma/client"
Cohesion: 0.18
Nodes (6): @prisma/client@^7.9.1, config, decodeBase64AsWasm(), LogOptions, PrismaClientConstructor, @prisma/client

### Community 123 - "useAuthStore"
Cohesion: 0.07
Nodes (42): AccountLayout(), ORDER_DETAIL, PAGES, AccountProfile(), SectionHead(), SubmitButton(), LoginPage(), metadata (+34 more)

### Community 124 - "cn"
Cohesion: 0.09
Nodes (49): emptySettings(), FieldError(), FieldName, LogoField(), SectionHeader(), SettingsField(), SettingsFieldProps, SiteSettingsPage() (+41 more)

### Community 125 - "banner-form-dialog.tsx"
Cohesion: 0.14
Nodes (24): ALIGN_LABELS, BannerFormData, BannerFormDialog(), BannerFormDialogProps, bannerSchema, POSITION_LABELS, CouponFormData, CouponFormDialog() (+16 more)

### Community 128 - "about-client.tsx"
Cohesion: 0.32
Nodes (6): AboutClient(), MILESTONES, TEAM, VALUES, AboutPage(), metadata

### Community 129 - "sections/index.ts"
Cohesion: 0.17
Nodes (17): HomePage(), Brands(), CampaignBanner(), Feature, features, Features(), SaleSection(), SaleSectionSkeleton() (+9 more)

### Community 132 - "sale-showcase.tsx"
Cohesion: 0.10
Nodes (15): AnnouncementBar(), AnnouncementConfig, DEFAULT_CONFIG, digitsOnly(), GRID_BG, NOISE_BG, RailButton(), SALE_HREF (+7 more)

### Community 135 - "admin-sidebar.tsx"
Cohesion: 0.16
Nodes (17): DashboardLayout(), adminNavGroups, NavGroup, NavItem, AdminHeader(), AdminInfo, SEGMENT_LABELS, segmentLabel() (+9 more)

### Community 138 - "category-form.tsx"
Cohesion: 0.14
Nodes (18): EditCategoryPage(), NewCategoryPage(), Card(), CategoryForm(), handleNameChange(), handleSave(), validate(), CategoryFormProps (+10 more)

### Community 139 - "order-status-dialog.tsx"
Cohesion: 0.19
Nodes (16): eligibleFor(), OrderStatusDialog(), OrderStatusDialogProps, faNumber, getStatusMeta(), ORDER_STATUS_META, OrderStatusMeta, StatusPill() (+8 more)

### Community 141 - "ProductsPage"
Cohesion: 0.12
Nodes (12): LoadingSkeleton(), Pager(), parseStoredFilters(), ProductsPage(), changeView(), removeChip(), updateFilter(), readStorage() (+4 more)

### Community 143 - "Product photography"
Cohesion: 0.40
Nodes (5): Flat lay: black tee, grey trousers, white sneakers, watch, Placeholder image (beige, generic image glyph) JPG, Placeholder image SVG (800x800, #F4F1EC bg, sun+mountain glyph), Product photography, Product: plain white crew-neck t-shirt on model

### Community 155 - "product-form.tsx"
Cohesion: 0.07
Nodes (30): EditProductPage(), NewProductPage(), ProductAttributesField(), attributeIdsFrom(), Card(), comparable(), EMPTY_FORM, FieldError() (+22 more)

### Community 165 - "PrismaClientBaseOptions"
Cohesion: 0.67
Nodes (3): PrismaClientBaseOptions, PrismaClientOptionsWithAccelerateUrl, PrismaClientOptionsWithAdapter

### Community 167 - "[slug]/page.tsx"
Cohesion: 0.23
Nodes (10): GET(), GET(), generateMetadata(), generateStaticParams(), Params, ProductPage(), revalidate, getProductBySlug() (+2 more)

### Community 171 - "activity-logs/page.tsx"
Cohesion: 0.19
Nodes (10): ACTION_GROUPS, ActivityLog, ActivityLogsPage(), ActivityStats, DetailRow(), getActionColor(), getActionIcon(), LogDetailModal() (+2 more)

### Community 172 - "product-section.tsx"
Cohesion: 0.27
Nodes (7): fetchers, ProductKind, ProductSection(), fetchBestsellerProducts(), fetchDiscountedProducts(), fetchNewestProducts(), rejectProducts()

### Community 173 - "hero-slider.tsx"
Cohesion: 0.22
Nodes (5): HeroSlider(), HeroSliderSkeleton(), prefersReducedMotion(), SideBannerCard(), SideBannerPlaceholder()

### Community 174 - "(dashboard)/orders/[id]/page.tsx"
Cohesion: 0.16
Nodes (22): Card(), Chip(), dateTime(), DetailSkeleton(), FLOW, FLOW_LABELS, InfoCell(), OrderDetailData (+14 more)

### Community 175 - "38. Footer"
Cohesion: 0.40
Nodes (5): 38. Footer, ارتباط, خدمات مشتریان, خرید, درباره Zivo

### Community 176 - "4. سیستم رنگ"
Cohesion: 0.50
Nodes (4): 4.1 رنگ‌های اصلی, 4.2 نسبت تقریبی استفاده, 4.3 رنگ‌های Semantic, 4. سیستم رنگ

### Community 177 - "63. اولویت‌بندی توسعه"
Cohesion: 0.50
Nodes (4): 63. اولویت‌بندی توسعه, P0 --- ضروری, P1 --- مهم, P2 --- تکمیلی

### Community 178 - "README.md"
Cohesion: 0.50
Nodes (3): Deploy on Vercel, Getting Started, Learn More

### Community 179 - "testimonials/[id]/route.ts"
Cohesion: 0.24
Nodes (14): DELETE(), fail(), find(), GET(), Params, PATCH(), GET(), POST() (+6 more)

### Community 180 - "15. صفحه محصولات"
Cohesion: 0.67
Nodes (3): 15. صفحه محصولات, Filter, Sort

### Community 181 - "17. سیستم سایزبندی"
Cohesion: 0.67
Nodes (3): 17. سیستم سایزبندی, سوتین, لباس شب

### Community 182 - "28. احراز هویت"
Cohesion: 0.67
Nodes (3): 28. احراز هویت, ثبت‌نام, ورود

### Community 183 - "6. اصول کلی UI/UX"
Cohesion: 0.67
Nodes (3): 6.1 سبک طراحی, 6.2 انیمیشن, 6. اصول کلی UI/UX

### Community 184 - "7. Responsive Design"
Cohesion: 0.67
Nodes (3): 7.1 موبایل, 7.2 Bottom Dock موبایل, 7. Responsive Design

### Community 185 - "8. ساختار کلی سایت"
Cohesion: 0.67
Nodes (3): 8. ساختار کلی سایت, صفحات اصلی, صفحات حساب کاربری

### Community 194 - "mega-menu.tsx"
Cohesion: 0.19
Nodes (13): NavigationContext, Panel, EMPTY, responseCache, SearchState, catalogHref, EMPTY_NAVIGATION, NavBrand (+5 more)

### Community 195 - "category-showcase.tsx"
Cohesion: 0.21
Nodes (13): GET(), CategoryCards(), bentoSpans(), CategoryShowcase(), onRailScroll(), CategoryTile, pad(), Span (+5 more)

### Community 196 - "product-views.tsx"
Cohesion: 0.26
Nodes (16): discountPercentOf(), fa(), ProductRow, STOCK_STYLES, StockLevel, stockLevel(), Props, Flags() (+8 more)

### Community 197 - "formatCount"
Cohesion: 0.20
Nodes (10): MediaPage(), optimizeAll(), StatCard(), formatBytes(), formatCount(), MediaStats, JobRow(), Props (+2 more)

### Community 198 - "media-details-panel.tsx"
Cohesion: 0.24
Nodes (12): InfoRow(), MediaDetailsPanel(), PanelBody(), copyUrl(), absoluteUrl(), copyText(), fileExtension(), formatMediaDate() (+4 more)

### Community 199 - "header.tsx"
Cohesion: 0.22
Nodes (11): HamburgerIcon(), Header(), HeaderProps, MainRow(), MobileSearchTrigger(), RowBackground(), SlideRow(), CartButton() (+3 more)

### Community 204 - "useNavigation"
Cohesion: 0.20
Nodes (11): useNavigation(), BrandsPanel(), CatalogPanel(), MegaMenu(), clearTimers(), closeNow(), closeSoon(), openSoon() (+3 more)

### Community 205 - "logo.tsx"
Cohesion: 0.25
Nodes (9): AdminLoginPage(), FEATURES, metadata, safeNextPath(), useBranding(), IMAGE_HEIGHT, Logo(), LogoProps (+1 more)

### Community 206 - "accordion.tsx"
Cohesion: 0.36
Nodes (8): metadata, RulesPage(), RULES_SECTIONS, RulesClient(), Accordion(), AccordionContent(), AccordionItem(), AccordionTrigger()

### Community 207 - "header-search.tsx"
Cohesion: 0.27
Nodes (7): HEADER_SEARCH_INPUT_ID, HeaderSearch(), useRotatingHint(), PageScrim(), subscribe(), Key(), SearchKeyboardHints()

### Community 208 - "filter-sheet.tsx"
Cohesion: 0.40
Nodes (8): FilterSheet(), Drawer(), DrawerContent(), DrawerFooter(), DrawerHeader(), DrawerOverlay(), DrawerPortal(), DrawerTitle()

### Community 209 - "enums.ts"
Cohesion: 0.20
Nodes (9): ActivityUserType, BannerAlign, BannerPosition, CouponType, OrderStatus, PaymentStatus, ProductDetailType, ProductStatus (+1 more)

### Community 212 - "admin/shipping-settings/route.ts"
Cohesion: 0.38
Nodes (5): DEFAULT_SHIPPING_FEE, DEFAULT_SHIPPING_THRESHOLD, GET(), PUT(), readShippingConfig()

### Community 217 - "BrandFormDialog"
Cohesion: 0.40
Nodes (4): BrandFormDialog(), handleNameChange(), handleSave(), toSlug()

## Ambiguous Edges - Review These
- `Clothing rack / retail display imagery` → `Street style: woman in plaid coat with burgundy studded bag (not a rack)`  [AMBIGUOUS]
  public/images/rack-clothes.jpg · relation: conceptually_related_to
- `Outerwear & seasonal lifestyle` → `Editorial: blonde model in sheer black top, dark studio`  [AMBIGUOUS]
  public/images/editorial-coat.jpg · relation: conceptually_related_to
- `Portrait / beauty close-ups` → `Product shot: chambray heart-print shirt on hanger`  [AMBIGUOUS]
  public/images/beauty-1.jpg · relation: conceptually_related_to

## Knowledge Gaps
- **10 isolated node(s):** `imgs`, `Flat lay: black tee, grey trousers, white sneakers, watch`, `Product: plain white crew-neck t-shirt on model`, `Product shot: black 705 logo t-shirt on wooden hanger`, `Product shot: blush satin jogger pants on model` (+5 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 4691 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **87 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@prisma/client` connect `@prisma/client` to `Product.ts`, `prismaNamespace.ts`, `Order.ts`, `User.ts`, `AttributeValue.ts`, `Address.ts`, `Category.ts`, `Review.ts`, `OrderStatusHistory.ts`, `ProductAttributeValue.ts`, `City.ts`, `OrderItem.ts`, `Attribute.ts`, `Wishlist.ts`, `commonInputTypes.ts`, `Testimonial.ts`, `prismaNamespaceBrowser.ts`, `Province.ts`, `Admin.ts`, `Media.ts`, `Payment.ts`, `ProductDetail.ts`, `SearchLog.ts`, `ProductImage.ts`, `ProductVideo.ts`, `ReviewImage.ts`, `Coupon.ts`, `Brand.ts`, `MediaFolder.ts`, `Banner.ts`, `PersonalAccessToken.ts`, `ActivityLog.ts`, `PasswordResetToken.ts`, `SiteSetting.ts`, `ContactMessage.ts`, `Feature.ts`, `Newsletter.ts`, `Page.ts`, `client.ts`, `package.json`?**
  _High betweenness centrality (0.422) - this node is a cross-community bridge._
- **What connects `imgs`, `Flat lay: black tee, grey trousers, white sneakers, watch`, `Product: plain white crew-neck t-shirt on model` to the rest of the system?**
  _10 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Product.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.011494252873563218 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `utils.ts` to `about-client.tsx`, `sections/index.ts`, `sale-showcase.tsx`, `admin-sidebar.tsx`, `mobile-menu-drawer.tsx`, `category-form.tsx`, `order-detail-dialog.tsx`, `order-status-dialog.tsx`, `types/index.ts`, `addresses/page.tsx`, `product-form.tsx`, `product-detail-page.tsx`, `cart-drawer.tsx`, `activity-logs/page.tsx`, `product-section.tsx`, `(dashboard)/orders/[id]/page.tsx`, `formatNumber`, `app/layout.tsx`, `utils.ts`, `jalali-calendar.tsx`, `(dashboard)/page.tsx`, `sonner`, `product-listing.tsx`, `dependencies`, `mega-menu.tsx`, `media-library.tsx`, `attributes-manager.tsx`, `formatCount`, `media-details-panel.tsx`, `(dashboard)/products/page.tsx`, `product-views.tsx`, `header.tsx`, `category-showcase.tsx`, `package.json`, `logo.tsx`, `accordion.tsx`, `testimonials-manager.tsx`, `header-search.tsx`, `filter-sheet.tsx`, `(dashboard)/orders/page.tsx`, `cart-drawer.tsx`, `users/page.tsx`, `header-actions.tsx`, `categories/page.tsx`, `search-core.tsx`, `useAuthStore`, `cn`, `banner-form-dialog.tsx`?**
  _High betweenness centrality (0.115) - this node is a cross-community bridge._
- **Should `prismaNamespace.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.01020408163265306 - nodes in this community are weakly interconnected._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `Clothing rack / retail display imagery` and `Street style: woman in plaid coat with burgundy studded bag (not a rack)`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._
- **What is the exact relationship between `Outerwear & seasonal lifestyle` and `Editorial: blonde model in sheer black top, dark studio`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._