import { useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import "../styles/layout.css";

const EASE = [0.22, 1, 0.36, 1];

export default function Layout({ children }) {
  const { pathname } = useLocation();
  return (
    <>
      <Navbar />
      <div className="layout-body">
        <Sidebar />
        <main className="layout-main">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: EASE }}
          >
            {children}
          </motion.div>
        </main>
      </div>
    </>
  );
}
