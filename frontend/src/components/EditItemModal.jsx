import { useEffect, useState } from "react";
import { api } from "../lib/api.js";
import { getApiErrorMessage } from "../lib/constants.js";
import { Alert, ItemFormFields, Modal } from "./UI.jsx";

const EditItemModal = ({ item, onClose, onSaved }) => {
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!item) {
      setDraft(null);
      return;
    }
    setDraft({
      type: item.type,
      title: item.title,
      category: item.category,
      location: item.location,
      description: item.description || ""
    });
    setError("");
    setFieldErrors({});
  }, [item]);

  const handleClose = () => {
    if (isSaving) return;
    onClose();
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setDraft((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleSave = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!draft.title.trim()) nextErrors.title = "Item title is required.";
    if (!draft.category) nextErrors.category = "Please select a category.";
    if (!draft.location.trim()) nextErrors.location = "Location is required.";
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSaving(true);
    setError("");
    try {
      const body = await api.patch(`/items/${item._id}`, {
        type: draft.type,
        title: draft.title.trim(),
        category: draft.category,
        location: draft.location.trim(),
        description: draft.description.trim()
      });
      onSaved(body.item);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      description={item?.status === "resolved" ? "Note: This item is currently marked as resolved." : undefined}
      isOpen={Boolean(item && draft)}
      onClose={handleClose}
      title="Edit item report"
    >
      {draft && (
        <form className="form-stack" noValidate onSubmit={handleSave}>
          {error && (
            <Alert onDismiss={() => setError("")} variant="error">
              {error}
            </Alert>
          )}
          <ItemFormFields errors={fieldErrors} form={draft} onChange={handleChange} />
          <div className="modal-footer">
            <button className="btn btn-secondary" disabled={isSaving} onClick={handleClose} type="button">
              Cancel
            </button>
            <button className="btn btn-primary" disabled={isSaving} type="submit">
              {isSaving ? "Saving…" : "Save changes"}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
};

export default EditItemModal;
