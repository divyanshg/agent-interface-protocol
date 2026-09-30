import type { ActionMeta } from "agent-interface-protocol";

function action(id: string, description: string, fields: Record<string, string>, example: Record<string, string>, consequential = false): ActionMeta {
  return {
    id, description, consequential,
    input_schema: {
      type: "object", description: "Named input fields. Quantities are decimal strings.",
      properties: Object.fromEntries(Object.entries(fields).map(([name, description]) => [name, { type: "string" as const, description }])),
      required: Object.keys(fields), additionalProperties: false,
    },
    input_example: example,
  };
}

export const searchProductsAction = action("search_products", "Search product names, categories and variant attributes. Empty query shows all products.", { query: "Search text" }, { query: "phone" });
export const viewProductAction = action("view_product", "Show product details and available variants.", { productId: "Product ID from catalog" }, { productId: "phone" });
export const addToCartAction = action("add_to_cart", "Add a variant to the cart. Checks available stock; does not place an order.", { variantId: "Variant ID from catalog", quantity: "Positive whole number as a string" }, { variantId: "phone-black-256", quantity: "1" });
export const updateCartAction = action("update_cart", "Set a cart line's quantity; zero removes it.", { variantId: "Variant ID already in cart", quantity: "Nonnegative whole number as a string" }, { variantId: "phone-black-256", quantity: "2" });
export const prepareCheckoutAction = action("prepare_checkout", "Preview exact items and total. Returns a checkout ID tied to the current cart. No order is placed.", {}, {});
export const placeOrderAction = action("place_order", "Place a simulated order using a current checkout ID. Only invoke when the user authorized placing the order. No real payment or shipment occurs. Repeated IDs return the existing order.", { checkoutId: "ID from prepare_checkout" }, { checkoutId: "checkout-id-from-preview" }, true);
export const storeActions = [searchProductsAction, viewProductAction, addToCartAction, updateCartAction, prepareCheckoutAction, placeOrderAction];
