import Sidebar from "../components/Sidebar";
import Header from "../components/Header";
import Footer from "../components/Footer";
import "./MainLayout.css";

export default function MainLayout({ children }) {
  return (
    <div className="layout-container">
      
      <Sidebar />

      <Header />

      <div className="content-area" id="content-area">
        {children}
      </div>

      <Footer />

    </div>
  );
}
