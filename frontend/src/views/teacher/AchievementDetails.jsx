import "./AchievementDetails.css";
import { useParams, Link } from "react-router-dom";
import { toast } from "react-toastify";


const mockAchievements = [
  {
    id: 1,
    title: "National Webinar on Literacy",
    category: "Training",
    ppst: "Domain 1",
    date: "Jan 22, 2025",
    notes: "Attended the national webinar focusing on literacy strategies.",
    fileUrl: "#"
  },
  {
    id: 2,
    title: "Completed LAC Session 3",
    category: "LAC",
    ppst: "Domain 2",
    date: "Jan 15, 2025",
    notes: "Completed LAC session for ICT integration.",
    fileUrl: "#"
  },
  {
    id: 3,
    title: "Advanced PPST Understanding",
    category: "Training",
    ppst: "Domain 3",
    date: "Jan 09, 2025",
    notes: "Training focused on deepening knowledge about PPST domains.",
    fileUrl: "#"
  }
];

export default function AchievementDetails() {
  const { id } = useParams();
  const achievement = mockAchievements.find((a) => a.id === Number(id));

  if (!achievement) {
    return (
      <MainLayout>
        <div className="details-container">
          <p className="empty-state">Achievement not found.</p>
          <Link to="/achievements">Back to Achievements</Link>
        </div>
      </MainLayout>
    );
  }



  return (
    <div className="details-container">

      <Link to="/achievements" className="back-btn">← Back</Link>

      <h1 className="details-title">{achievement.title}</h1>

      <div className="details-card">

        <p><strong>Category:</strong> {achievement.category}</p>
        <p><strong>PPST Domain:</strong> {achievement.ppst}</p>
        <p><strong>Date:</strong> {achievement.date}</p>

        <p className="details-notes-title"><strong>Notes:</strong></p>
        <p className="details-notes">{achievement.notes}</p>

        <a 
          href={achievement.fileUrl} 
          target="_blank" 
          rel="noopener noreferrer"
          className="download-btn"
        >
          View/Download Certificate
        </a>

      </div>
    </div>
  );
}
