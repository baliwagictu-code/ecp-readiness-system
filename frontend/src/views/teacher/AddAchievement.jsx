import "./AddAchievement.css";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import AchievementForm from "../../components/achievements/AchievementForm";
import { createAchievement, uploadAchievementFiles } from "../../services/achievementsApi";

export default function AddAchievement() {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (values, files) => {
    const confirmed = window.confirm(
      "Once submitted, you cannot modify or delete this achievement unless an admin rejects it. Continue?"
    );
    if (!confirmed) {
      return;
    }

    setIsSubmitting(true);
    try {
      const { data } = await createAchievement(values);
      if (files && files.length) {
        await uploadAchievementFiles(data.id, files);
      }
      toast.success("Achievement saved");
      navigate("/achievements");
    } catch (error) {
      const message = error?.response?.data?.message || "Failed to save achievement";
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="add-ach-container">
      <div className="add-ach-header">
        <h1>Add Achievement</h1>
        <p className="add-ach-subtitle">
          Log trainings, recognitions, and other accomplishments to support your professional portfolio.
        </p>
      </div>

      <div className="add-ach-form-wrapper">
        <AchievementForm submitting={isSubmitting} onSubmit={handleSubmit} submitLabel="Create Achievement" />
      </div>
    </div>
  );
}
