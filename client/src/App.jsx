import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useParams } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import { Missing, Loading } from './components/Shared.jsx';
import {
  Home,
  Services,
  ServiceDetail,
  Areas,
  AreaDetail,
  Blog,
  BlogPost,
  Gallery,
  Reviews,
  FaqsPage,
  Contact,
  FormPage,
  AboutPage,
  PricingPage,
  WhyChooseUsPage,
  PrivacyPolicyPage,
  TermsConditionsPage,
} from './pages/Public.jsx';

const AdminRoutes = lazy(() => import('./admin/Admin.jsx'));

function LegacyLocationRedirect() {
  const { slug } = useParams();
  return <Navigate to={`/locations/${slug}`} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route
        path="/admin/*"
        element={
          <Suspense fallback={<Loading />}>
            <AdminRoutes />
          </Suspense>
        }
      />
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/pricing" element={<PricingPage />} />
        <Route path="/why-choose-us" element={<WhyChooseUsPage />} />
        <Route path="/services" element={<Services />} />
        <Route path="/services/:slug" element={<ServiceDetail />} />
        <Route path="/locations" element={<Areas />} />
        <Route path="/locations/:slug" element={<AreaDetail />} />
        <Route path="/service-areas" element={<Navigate to="/locations" replace />} />
        <Route path="/service-areas/:slug" element={<LegacyLocationRedirect />} />
        <Route path="/blog" element={<Blog />} />
        <Route path="/blog/:slug" element={<BlogPost />} />
        <Route path="/gallery" element={<Gallery />} />
        <Route path="/reviews" element={<Reviews />} />
        <Route path="/faqs" element={<FaqsPage />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/book-cleaning" element={<FormPage type="booking" />} />
        <Route path="/get-a-quote" element={<FormPage type="quote" />} />
        <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
        <Route path="/terms-and-conditions" element={<TermsConditionsPage />} />
        <Route path="*" element={<Missing />} />
      </Route>
    </Routes>
  );
}
