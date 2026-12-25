import { Route, Routes } from "react-router-dom";
import Home from "../pages/Home";
import NotFound from "../pages/NotFound";
import ProjectPage from "../pages/ProjectPage";

export const AppRoutes = () => (
  <Routes>
    <Route path="/" element={<Home />} />
    <Route path="/project/:slug" element={<ProjectPage />} />
    <Route path="*" element={<NotFound />} />
  </Routes>
);
