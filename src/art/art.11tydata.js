import { processImage } from "../../eleventy.config.js";

// Every artwork file in this folder becomes a page at /art/<name>/
export default {
  layout: "artwork.njk",
  permalink: data => `/art/${data.page.fileSlug}/`,
  eleventyComputed: {
    // Browser-tab / Google title, e.g. "Ridges of the Wild, acrylic painting". Naming the medium keeps
    // two pieces with the same name (pencil and acrylic versions) from looking like duplicate pages.
    seoTitle: data => `${data.title}, ${data.medium === "Acrylic" ? "acrylic painting" : "pencil drawing"}`,
    pic: async data => {
      const p = await processImage(data.image);
      return p && { thumb: p.thumb, large: p.large, width: p.width, height: p.height, webpSrcset: p.webpSrcset, jpegSrcset: p.jpegSrcset };
    },
    // Sizes are always inches, so "16 × 20 in" shows as "16 × 20"
    sizeText: data => String(data.size || "").replace(/\s*(in\.?|inch(es)?|["”″])\s*$/i, "").trim(),
    // Unique search/share description for each piece, e.g.
    // "Cougar Portrait, an original pencil drawing (16 × 20 in) by Boise, Idaho artist Cindy Smith. Original $350; prints $50."
    description: data => {
      const st = data.settings || {};
      const kind = data.medium === "Acrylic" ? "an original acrylic painting" : "an original pencil drawing";
      const size = String(data.size || "").replace(/\s*(in\.?|inch(es)?|["”″])\s*$/i, "").trim();
      const prices = [
        !data.sold && data.original_price ? `Original $${data.original_price}` : (data.sold ? "Original sold" : ""),
        data.prints_available !== false ? `prints $${data.print_price || st.print_price_default || 50}` : "",
      ].filter(Boolean).join("; ");
      return `${data.title}, ${kind}${size ? ` (${size} in)` : ""} by ${st.city || "Boise"}, ${st.region || "Idaho"} artist ${st.artist || "Cindy Smith"}.${prices ? ` ${prices}.` : ""}`;
    },
    // Picture shown when the page is shared (Facebook, texts)
    ogImage: async data => { const p = await processImage(data.image); return p ? p.large : null; },
    printPrice: data => (data.print_price || data.print_price === 0) ? data.print_price : data.settings.print_price_default,
    canBuyOriginal: data => !data.sold && !!data.original_price,
    canBuyPrint: data => data.prints_available !== false,
    // The "offers" part of the Product data Google reads (price, stock, shipping, returns).
    // Shipping and returns come from Site settings, so they match what checkout charges and the
    // "Shipping & returns" text: flat fee per order, U.S. only; no returns (damaged items are refunded).
    offerLd: data => {
      const st = data.settings || {};
      const original = !data.sold && !!data.original_price;
      const print = data.prints_available !== false;
      const printPrice = (data.print_price || data.print_price === 0) ? data.print_price : st.print_price_default;
      return {
        "@type": "Offer",
        priceCurrency: "USD",
        price: (original ? data.original_price : printPrice) || 0,
        availability: original || print ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
        itemCondition: "https://schema.org/NewCondition",
        url: `${st.url}${data.page.url}`,
        shippingDetails: {
          "@type": "OfferShippingDetails",
          shippingRate: { "@type": "MonetaryAmount", value: (original ? st.shipping_original : st.shipping_print) || 0, currency: "USD" },
          shippingDestination: { "@type": "DefinedRegion", addressCountry: "US" },
        },
        hasMerchantReturnPolicy: {
          "@type": "MerchantReturnPolicy",
          applicableCountry: "US",
          returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted",
        },
      };
    },
  },
};
