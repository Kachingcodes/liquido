// Client-safe RBAC module & permission definitions strictly mapped to real Liquido admin modules.

export const SUPER_ADMIN_ROLE_ID = "role-super-admin";
export const SUPER_ADMIN_ROLE_SLUG = "super-admin";

export const ACTION_LABELS = {
  view: "View / Access",
  create: "Create",
  edit: "Edit",
  delete: "Delete",
  approve: "Approve / Verify",
  export: "Export",
  manage: "Manage Settings",
};

export const ADMIN_MODULES = [
  {
    key: "dashboard",
    label: "Dashboard",
    description: "Sales metrics, recent orders, activity notifications, and summaries",
    href: "/admin/dashboard",
    actions: ["view", "export"],
    actionLabels: {
      view: "Access Dashboard & Notifications",
      export: "Export Dashboard Summary",
    },
  },
  {
    key: "products",
    label: "Products",
    description: "Product catalog, variants, stock levels, visibility, and minimum purchase rules",
    href: "/admin/products",
    actions: ["view", "create", "edit", "delete", "manage"],
    actionLabels: {
      view: "View Products & Stock Alerts",
      create: "Create Products",
      edit: "Edit Product Details & Rules",
      delete: "Delete Products",
      manage: "Toggle Product Visibility",
    },
  },
  {
    key: "orders",
    label: "Regular Orders",
    description: "Storefront customer orders, payment status verification, and customer details",
    href: "/admin/orders",
    actions: ["view", "edit", "approve", "delete"],
    actionLabels: {
      view: "View Regular Orders",
      edit: "Edit Customer Order Details",
      approve: "Verify / Toggle Payment Status",
      delete: "Delete Orders",
    },
  },
  {
    key: "bulk_orders",
    label: "Bulk Orders",
    description: "Bulk supply requests, quote pricing, booking status, and payment approval",
    href: "/admin/bulkorders",
    actions: ["view", "edit", "approve", "delete"],
    actionLabels: {
      view: "View Bulk Orders",
      edit: "Edit Quote Price",
      approve: "Update Payment / Booking Status",
      delete: "Delete Bulk Orders",
    },
  },
  {
    key: "inquiries",
    label: "Inquiries",
    description: "Customer contact messages, read tracking, and inquiry exports",
    href: "/admin/messages",
    actions: ["view", "edit", "export", "delete"],
    actionLabels: {
      view: "View Customer Inquiries",
      edit: "Mark Inquiries as Read",
      export: "Export Inquiries CSV",
      delete: "Delete Inquiries",
    },
  },
  {
    key: "testimonials",
    label: "Testimonials",
    description: "Customer reviews, approval moderation, and storefront visibility control",
    href: "/admin/testimonials",
    actions: ["view", "approve", "manage", "delete"],
    actionLabels: {
      view: "View Testimonials",
      approve: "Approve / Reject Reviews",
      manage: "Show / Hide Approved Reviews",
      delete: "Delete Testimonials",
    },
  },
  {
    key: "configuration",
    label: "Configuration",
    description: "Delivery fees, FAQs, categories, hero & home content, and adverts",
    href: "/admin/configuration",
    actions: ["view", "create", "edit", "delete", "manage"],
    actionLabels: {
      view: "View Configuration Settings",
      create: "Create Delivery Fees, FAQs, Categories & Adverts",
      edit: "Edit Configuration & Store Content",
      delete: "Delete Configuration Items",
      manage: "Toggle / Manage Category Options",
    },
  },
  {
    key: "trusted_adverts",
    label: "Trusted Adverts",
    description: "Manage partner logos displayed in the storefront Trusted By carousel",
    href: "/admin/configuration",
    actions: ["view", "create", "delete"],
    actionLabels: {
      view: "View Trusted Advert Images",
      create: "Upload Trusted Advert Images",
      delete: "Delete Trusted Advert Images",
    },
  },
  {
    key: "roles_permissions",
    label: "Roles & Permissions",
    description: "Custom admin roles, permission matrix, and admin user role assignments",
    href: "/admin/roles",
    actions: ["view", "create", "edit", "delete", "manage"],
    actionLabels: {
      view: "View Roles & Admin Users",
      create: "Create Roles & Admin Users",
      edit: "Edit Roles & Permission Matrix",
      delete: "Delete Inactive Custom Roles",
      manage: "Activate / Deactivate Roles & Assign User Roles",
    },
  },
  {
    key: "audit_logs",
    label: "Audit Trail",
    description: "Security and operational change history across roles, users, and admin actions",
    href: "/admin/roles?tab=audit",
    actions: ["view", "export"],
    actionLabels: {
      view: "View Admin Audit Trail",
      export: "Export Audit Logs",
    },
  },
];

export const ADMIN_MODULE_MAP = Object.fromEntries(
  ADMIN_MODULES.map((mod) => [mod.key, mod])
);

export const ALL_ACTION_KEYS = ["view", "create", "edit", "delete", "approve", "export", "manage"];

/**
 * Returns every `{ moduleKey, actionKey }` entry valid across the application.
 */
export function getAllModuleActionEntries() {
  const entries = [];
  for (const mod of ADMIN_MODULES) {
    for (const actionKey of mod.actions) {
      entries.push({ moduleKey: mod.key, actionKey });
    }
  }
  return entries;
}

/**
 * Converts a `{ moduleKey: actionKey[] }` object or array of `{ moduleKey, actionKey }`
 * into a deduplicated, sorted permission map limited to valid modules/actions.
 */
export function normalizePermissionsMap(input) {
  const map = {};
  for (const mod of ADMIN_MODULES) {
    map[mod.key] = [];
  }

  if (Array.isArray(input)) {
    for (const item of input) {
      const moduleKey = item?.moduleKey ?? item?.module_key;
      const actionKey = item?.actionKey ?? item?.action_key;
      const mod = ADMIN_MODULE_MAP[moduleKey];
      if (mod && mod.actions.includes(actionKey) && !map[moduleKey].includes(actionKey)) {
        map[moduleKey].push(actionKey);
      }
    }
  } else if (input && typeof input === "object") {
    for (const [moduleKey, actions] of Object.entries(input)) {
      const mod = ADMIN_MODULE_MAP[moduleKey];
      if (!mod || !Array.isArray(actions)) continue;
      for (const actionKey of actions) {
        if (mod.actions.includes(actionKey) && !map[moduleKey].includes(actionKey)) {
          map[moduleKey].push(actionKey);
        }
      }
    }
  }

  // Enforce action ordering consistent with module definition
  for (const mod of ADMIN_MODULES) {
    map[mod.key] = mod.actions.filter((action) => map[mod.key].includes(action));
  }

  return map;
}

/**
 * Checks whether an admin access context has a specific module action permission.
 * Super Admin always has unrestricted access.
 */
export function hasPermission(accessContext, moduleKey, actionKey = "view") {
  if (!accessContext || accessContext.isActive === false) {
    return false;
  }
  if (accessContext.isSuperAdmin === true || accessContext.role?.isSuperAdmin === true) {
    return true;
  }
  if (!accessContext.role || accessContext.role.isActive === false) {
    return false;
  }
  const allowedActions = accessContext.permissions?.[moduleKey];
  if (!Array.isArray(allowedActions)) {
    return false;
  }
  return allowedActions.includes(actionKey);
}

/**
 * Checks whether an admin access context holds ANY of the provided permissions.
 */
export function hasAnyPermission(accessContext, checks = []) {
  return checks.some(([moduleKey, actionKey]) =>
    hasPermission(accessContext, moduleKey, actionKey)
  );
}

/**
 * Counts how many total individual permissions are active in a permission map.
 */
export function countEnabledPermissions(permissionsMap) {
  if (!permissionsMap || typeof permissionsMap !== "object") return 0;
  let count = 0;
  for (const mod of ADMIN_MODULES) {
    const actions = permissionsMap[mod.key];
    if (Array.isArray(actions)) {
      count += actions.filter((a) => mod.actions.includes(a)).length;
    }
  }
  return count;
}

/**
 * Builds a permission map with every valid module/action enabled (used for Super Admin & Select All).
 */
export function buildFullPermissionsMap() {
  const map = {};
  for (const mod of ADMIN_MODULES) {
    map[mod.key] = [...mod.actions];
  }
  return map;
}

/**
 * Builds an empty permission map (Clear All).
 */
export function buildEmptyPermissionsMap() {
  const map = {};
  for (const mod of ADMIN_MODULES) {
    map[mod.key] = [];
  }
  return map;
}

/**
 * URL-friendly slug generator for custom roles.
 */
export function slugifyRoleName(name) {
  const base = String(name || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || "custom-role";
}
