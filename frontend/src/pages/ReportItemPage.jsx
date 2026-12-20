import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { api } from "../lib/api.js";
import { ITEM_CATEGORIES, getApiErrorMessage } from "../lib/constants.js";
import { ArrowLeftIcon } from "../components/Icons.jsx";
import { Alert, ItemFormFields } from "../components/UI.jsx";

const ReportItemPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialType = searchParams.get("type") === "found" ? "found" : "lost";
  const prefilledTitle = (searchParams.get("title") || "").slice(0, 120);
  const rawCategory = searchParams.get("category") || "";
  const prefilledCategory = ITEM_CATEGORIES.includes(rawCategory) ? rawCategory : "";
  const isPrefilledFromLost = initialType === "found" && Boolean(prefilledTitle || prefilledCategory);

  const [form, setForm] = useState({
    type: initialType,
    title: prefilledTitle,
    category: prefilledCategory,
    location: "",
    description: ""
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const validate = () => {
    const nextErrors = {};
    if (!form.title.trim()) nextErrors.title = "Item title is required.";
    if (!form.category) nextErrors.category = "Please choose a category.";
    if (!form.location.trim()) nextErrors.location = "Location is required.";
    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const payload = {
        type: form.type,
        title: form.title.trim(),
        category: form.category,
        location: form.location.trim(),
        description: form.description.trim()
      };
      await api.post("/items", payload);
      navigate("/my-items", {
        state: { notice: `Your ${form.type} item report “${payload.title}” has been posted.` }
      });
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="narrow-container page-section">
      <Link className="back-link" to="/items">
        <ArrowLeftIcon size={16} />
        Back to campus board
      </Link>

      <section className="panel panel-lg">
        <p className="eyebrow">New Report</p>
        <h1 style={{ fontSize: "1.75rem", marginBottom: "8px" }}>Report a lost or found item</h1>
        <p className="muted-copy" style={{ marginBottom: "24px" }}>
          Provide clear details so the campus community can recognize it quickly. For found items,
          keep sensitive identifying proof private for claim verification.
        </p>

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          {isPrefilledFromLost && (
            <Alert variant="info">
              Pre-filled from a lost item report. Enter where you found it and keep private
              identifying details out of the public description.
            </Alert>
          )}
          {error && <Alert variant="error" onDismiss={() => setError("")}>{error}</Alert>}

          <ItemFormFields form={form} onChange={handleChange} errors={fieldErrors} />

          <div className="form-footer-actions">
            <Link className="btn btn-secondary" to="/items">Cancel</Link>
            <button className="btn btn-primary" disabled={isSubmitting} type="submit">
              {isSubmitting ? "Posting report…" : "Post item report"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};

export default ReportItemPage;
