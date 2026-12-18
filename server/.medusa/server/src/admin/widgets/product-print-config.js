"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.config = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const admin_sdk_1 = require("@medusajs/admin-sdk");
const react_1 = require("react");
const ProductPrintConfigWidget = ({ data }) => {
    const meta = data.metadata || {};
    const [minQuantity, setMinQuantity] = (0, react_1.useState)(String(meta.min_quantity ?? 1));
    const [isCustomQuote, setIsCustomQuote] = (0, react_1.useState)(Boolean(meta.is_custom_quote));
    const [responsibleBrand, setResponsibleBrand] = (0, react_1.useState)(String(meta.responsible_brand ?? "Softwave Print"));
    const [available, setAvailable] = (0, react_1.useState)(meta.available !== false);
    const [quantityTiers, setQuantityTiers] = (0, react_1.useState)(Array.isArray(meta.quantity_tiers)
        ? meta.quantity_tiers.join(", ")
        : String(meta.quantity_tiers ?? ""));
    const [saving, setSaving] = (0, react_1.useState)(false);
    const [savedMsg, setSavedMsg] = (0, react_1.useState)("");
    (0, react_1.useEffect)(() => {
        const m = data.metadata || {};
        setMinQuantity(String(m.min_quantity ?? 1));
        setIsCustomQuote(Boolean(m.is_custom_quote));
        setResponsibleBrand(String(m.responsible_brand ?? "Softwave Print"));
        setAvailable(m.available !== false);
        setQuantityTiers(Array.isArray(m.quantity_tiers)
            ? m.quantity_tiers.join(", ")
            : String(m.quantity_tiers ?? ""));
    }, [data.id, data.metadata]);
    const handleSave = async () => {
        setSaving(true);
        setSavedMsg("");
        try {
            const tiers = quantityTiers
                .split(",")
                .map((s) => Number(s.trim()))
                .filter((n) => !Number.isNaN(n) && n > 0);
            const res = await fetch(`/admin/products/${data.id}`, {
                method: "POST",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    metadata: {
                        ...(data.metadata || {}),
                        min_quantity: Math.max(1, Number(minQuantity) || 1),
                        is_custom_quote: isCustomQuote,
                        responsible_brand: responsibleBrand,
                        available,
                        quantity_tiers: tiers.length ? tiers : undefined,
                    },
                }),
            });
            if (!res.ok)
                throw new Error("Failed to save product settings");
            setSavedMsg("Saved Softwave print settings.");
        }
        catch (err) {
            setSavedMsg(err.message || "Error saving settings");
        }
        finally {
            setSaving(false);
        }
    };
    return ((0, jsx_runtime_1.jsxs)("div", { className: "rounded-lg border border-ui-border-base bg-ui-bg-base p-6 shadow-elevation-card-rest", children: [(0, jsx_runtime_1.jsxs)("div", { className: "mb-4 flex items-center justify-between", children: [(0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("h2", { className: "text-base font-semibold text-ui-fg-base", children: "Softwave Print & Custom Order Settings" }), (0, jsx_runtime_1.jsx)("p", { className: "text-xs text-ui-fg-subtle", children: "Configure minimum quantities, quote-only mode, responsible brand, and availability." })] }), (0, jsx_runtime_1.jsx)("span", { className: "rounded-md bg-ui-bg-subtle px-2 py-1 text-xs font-medium text-ui-fg-muted", children: available ? "Available" : "Unavailable" })] }), (0, jsx_runtime_1.jsxs)("div", { className: "grid grid-cols-1 gap-4 md:grid-cols-2", children: [(0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("label", { className: "mb-1 block text-xs font-medium text-ui-fg-subtle", children: "Minimum Order Quantity" }), (0, jsx_runtime_1.jsx)("input", { type: "number", min: 1, value: minQuantity, onChange: (e) => setMinQuantity(e.target.value), className: "w-full rounded-md border border-ui-border-base bg-ui-bg-field px-3 py-2 text-sm text-ui-fg-base" })] }), (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("label", { className: "mb-1 block text-xs font-medium text-ui-fg-subtle", children: "Responsible Brand / Team" }), (0, jsx_runtime_1.jsxs)("select", { value: responsibleBrand, onChange: (e) => setResponsibleBrand(e.target.value), className: "w-full rounded-md border border-ui-border-base bg-ui-bg-field px-3 py-2 text-sm text-ui-fg-base", children: [(0, jsx_runtime_1.jsx)("option", { value: "Softwave Print", children: "Softwave Print" }), (0, jsx_runtime_1.jsx)("option", { value: "Softwave Marketing", children: "Softwave Marketing" }), (0, jsx_runtime_1.jsx)("option", { value: "Softwave Publishing", children: "Softwave Publishing" }), (0, jsx_runtime_1.jsx)("option", { value: "Softwave Packaging", children: "Softwave Packaging" }), (0, jsx_runtime_1.jsx)("option", { value: "Softwave Signage", children: "Softwave Signage" }), (0, jsx_runtime_1.jsx)("option", { value: "Softwave Gifts", children: "Softwave Gifts" })] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "md:col-span-2", children: [(0, jsx_runtime_1.jsx)("label", { className: "mb-1 block text-xs font-medium text-ui-fg-subtle", children: "Suggested Quantity Tiers (comma-separated, e.g. 100, 250, 500, 1000)" }), (0, jsx_runtime_1.jsx)("input", { type: "text", value: quantityTiers, onChange: (e) => setQuantityTiers(e.target.value), placeholder: "100, 250, 500, 1000", className: "w-full rounded-md border border-ui-border-base bg-ui-bg-field px-3 py-2 text-sm text-ui-fg-base" })] }), (0, jsx_runtime_1.jsxs)("label", { className: "flex items-center gap-2 text-sm text-ui-fg-base", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: isCustomQuote, onChange: (e) => setIsCustomQuote(e.target.checked) }), "Custom job (mark as \u201CQuote required\u201D instead of standard LKR total)"] }), (0, jsx_runtime_1.jsxs)("label", { className: "flex items-center gap-2 text-sm text-ui-fg-base", children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: available, onChange: (e) => setAvailable(e.target.checked) }), "Available for customer ordering"] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "mt-4 flex items-center gap-3", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", onClick: handleSave, disabled: saving, className: "rounded-md bg-ui-button-inverted px-4 py-2 text-xs font-medium text-ui-fg-on-inverted hover:opacity-90 disabled:opacity-50", children: saving ? "Saving..." : "Save Print Settings" }), savedMsg && (0, jsx_runtime_1.jsx)("span", { className: "text-xs text-ui-fg-subtle", children: savedMsg })] })] }));
};
exports.config = (0, admin_sdk_1.defineWidgetConfig)({
    zone: "product.details.after",
});
exports.default = ProductPrintConfigWidget;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoicHJvZHVjdC1wcmludC1jb25maWcuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi8uLi9zcmMvYWRtaW4vd2lkZ2V0cy9wcm9kdWN0LXByaW50LWNvbmZpZy50c3giXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7OztBQUFBLG1EQUF3RDtBQUN4RCxpQ0FBMkM7QUFXM0MsTUFBTSx3QkFBd0IsR0FBRyxDQUFDLEVBQUUsSUFBSSxFQUFzQixFQUFFLEVBQUU7SUFDaEUsTUFBTSxJQUFJLEdBQUcsSUFBSSxDQUFDLFFBQVEsSUFBSSxFQUFFLENBQUE7SUFDaEMsTUFBTSxDQUFDLFdBQVcsRUFBRSxjQUFjLENBQUMsR0FBRyxJQUFBLGdCQUFRLEVBQzVDLE1BQU0sQ0FBQyxJQUFJLENBQUMsWUFBWSxJQUFJLENBQUMsQ0FBQyxDQUMvQixDQUFBO0lBQ0QsTUFBTSxDQUFDLGFBQWEsRUFBRSxnQkFBZ0IsQ0FBQyxHQUFHLElBQUEsZ0JBQVEsRUFDaEQsT0FBTyxDQUFDLElBQUksQ0FBQyxlQUFlLENBQUMsQ0FDOUIsQ0FBQTtJQUNELE1BQU0sQ0FBQyxnQkFBZ0IsRUFBRSxtQkFBbUIsQ0FBQyxHQUFHLElBQUEsZ0JBQVEsRUFDdEQsTUFBTSxDQUFDLElBQUksQ0FBQyxpQkFBaUIsSUFBSSxnQkFBZ0IsQ0FBQyxDQUNuRCxDQUFBO0lBQ0QsTUFBTSxDQUFDLFNBQVMsRUFBRSxZQUFZLENBQUMsR0FBRyxJQUFBLGdCQUFRLEVBQ3hDLElBQUksQ0FBQyxTQUFTLEtBQUssS0FBSyxDQUN6QixDQUFBO0lBQ0QsTUFBTSxDQUFDLGFBQWEsRUFBRSxnQkFBZ0IsQ0FBQyxHQUFHLElBQUEsZ0JBQVEsRUFDaEQsS0FBSyxDQUFDLE9BQU8sQ0FBQyxJQUFJLENBQUMsY0FBYyxDQUFDO1FBQ2hDLENBQUMsQ0FBQyxJQUFJLENBQUMsY0FBYyxDQUFDLElBQUksQ0FBQyxJQUFJLENBQUM7UUFDaEMsQ0FBQyxDQUFDLE1BQU0sQ0FBQyxJQUFJLENBQUMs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