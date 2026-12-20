export const ITEM_CATEGORIES = [
  "Books",
  "Electronics",
  "Clothing",
  "Accessories",
  "Documents",
  "Other"
];

export const ITEM_TYPES = [
  { value: "lost", label: "Lost" },
  { value: "found", label: "Found" }
];

export const ITEM_STATUSES = [
  { value: "open", label: "Open" },
  { value: "resolved", label: "Resolved" }
];

export const CLAIM_STATUSES = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" }
];

export const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, { dateStyle: "medium" });
};

// Prefer the user's name when available, falling back to the email prefix.
export const getDisplayName = (user) => {
  if (!user) return "Guest";
  if (user.name && user.name.trim()) return user.name.trim();
  if (user.email) return user.email.split("@")[0];
  return "Account";
};

export const getUserInitials = (user) => {
  const label = getDisplayName(user);
  const parts = label.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return label.slice(0, 2).toUpperCase();
};

// Formats ApiError including Mongoose field-level validation details.
export const getApiErrorMessage = (error, fallback = "Something went wrong. Please try again.") => {
  if (!error) return fallback;
  if (Array.isArray(error.details) && error.details.length > 0) {
    const fieldMessages = error.details
      .map((detail) => detail?.message)
      .filter(Boolean);
    if (fieldMessages.length > 0) {
      return `${error.message}: ${fieldMessages.join(" • ")}`;
    }
  }
  return error.message || fallback;
};
