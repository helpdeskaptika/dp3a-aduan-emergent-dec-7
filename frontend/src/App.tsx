import { Routes, Route } from "react-router-dom";
import LocalAuthProvider from "@/components/auth/LocalAuthProvider";
import Layout from "@/components/site/Layout";
import Home from "@/pages/Home";
import About from "@/pages/About";
import Services from "@/pages/Services";
import Complaint from "@/pages/Complaint";
import Track from "@/pages/Track";
import Stats from "@/pages/Stats";
import News from "@/pages/News";
import NewsDetail from "@/pages/NewsDetail";
import Contact from "@/pages/Contact";
import DeployGuide from "@/pages/DeployGuide";
import Admin from "@/pages/Admin";
import { SignInPage, SignUpPage } from "@/pages/AuthPages";
import NotFound from "@/pages/NotFound";

// One <Route> per page in src/pages; BrowserRouter already wraps this in main.tsx.
export default function App() {
  return (
    <LocalAuthProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/tentang" element={<About />} />
          <Route path="/layanan" element={<Services />} />
          <Route path="/pengaduan" element={<Complaint />} />
          <Route path="/lacak" element={<Track />} />
          <Route path="/statistik" element={<Stats />} />
          <Route path="/berita" element={<News />} />
          <Route path="/berita/:slug" element={<NewsDetail />} />
          <Route path="/kontak" element={<Contact />} />
          <Route path="/panduan-deploy" element={<DeployGuide />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/sign-in/*" element={<SignInPage />} />
          <Route path="/sign-up/*" element={<SignUpPage />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </LocalAuthProvider>
  );
}
