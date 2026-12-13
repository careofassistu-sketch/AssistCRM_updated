import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CrmProvider, useCrm } from './context/CrmContext';
import { WebsiteCmsProvider } from './context/WebsiteCmsContext';
import { PermissionKey } from './types/crm';
import { Layout } from './components/Layout';
import { SuperAdminLayout } from './components/SuperAdminLayout';
import { WebsiteLayout } from './components/website/WebsiteLayout';
import { AgencyLoginPage } from './pages/auth/AgencyLoginPage';
import { SuperAdminLoginPage } from './pages/auth/SuperAdminLoginPage';
import { LeadsPage } from './pages/crm/LeadsPage';
import { BookingRequestsPage } from './pages/crm/BookingRequestsPage';
import { CustomersPage } from './pages/crm/CustomersPage';
import { BookingsPage } from './pages/crm/BookingsPage';
import { BillingPage } from './pages/crm/BillingPage';
import { VendorPaymentsPage } from './pages/crm/VendorPaymentsPage';
import { PackagesPage } from './pages/crm/PackagesPage';
import { HotelsPage } from './pages/crm/HotelsPage';
import { TransportPage } from './pages/crm/TransportPage';
import { ReportsPage } from './pages/crm/ReportsPage';
import { TeamRolesPage } from './pages/crm/TeamRolesPage';
import { SettingsPage } from './pages/crm/SettingsPage';
import { SuperAdminPage } from './pages/crm/SuperAdminPage';
import { WebsiteCmsPage } from './pages/crm/WebsiteCmsPage';
import { MarketplaceApp } from './pages/marketplace/MarketplaceApp';
import { EnquiryFormPage } from './pages/enquiry/EnquiryFormPage';
import { HomePage } from './pages/website/HomePage';
import { FeaturesPage } from './pages/website/FeaturesPage';
import { PricingPage } from './pages/website/PricingPage';
import { BlogListPage } from './pages/website/BlogListPage';
import { BlogDetailPage } from './pages/website/BlogDetailPage';
import { ContactPage } from './pages/website/ContactPage';

const RequireAgencyAuth: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { agencyUser } = useAuth();
  if (!agencyUser) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
};

const RequireSuperAdminAuth: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { superAdminUser } = useAuth();
  const location = useLocation();
  if (!superAdminUser) {
    return <Navigate to="/super-admin/login" state={{ from: location.pathname }} replace />;
  }
  return <>{children}</>;
};

const RequirePermission: React.FC<{ permission: PermissionKey; children: React.ReactNode }> = ({
  permission,
  children,
}) => {
  const { userCan } = useCrm();
  if (!userCan(permission)) {
    return (
      <div className="bg-white border border-ink/12 rounded-xl p-8 text-center max-w-lg mx-auto mt-10 space-y-2">
        <h2 className="font-display text-lg font-semibold text-ink">Access Restricted</h2>
        <p className="text-xs text-slate-ink">
          Your assigned staff role does not include permission for this section. Contact your Agency Admin if you need access.
        </p>
      </div>
    );
  }
  return <>{children}</>;
};

const AgencyLandingRedirect: React.FC = () => {
  const { userCan } = useCrm();
  if (userCan('leads.view')) return <Navigate to="/crm/leads" replace />;
  if (userCan('billing.manage')) return <Navigate to="/crm/billing" replace />;
  if (userCan('reports.view')) return <Navigate to="/crm/reports" replace />;
  return <Navigate to="/crm/customers" replace />;
};

export default function App() {
  return (
    <AuthProvider>
      <WebsiteCmsProvider>
        <CrmProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Dynamic Product Showcase Website & Editorial Blog */}
              <Route element={<WebsiteLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/features" element={<FeaturesPage />} />
                <Route path="/pricing" element={<PricingPage />} />
                <Route path="/blog" element={<BlogListPage />} />
                <Route path="/blog/:slug" element={<BlogDetailPage />} />
                <Route path="/contact" element={<ContactPage />} />
              </Route>

              {/* Agency Staff Login (masked /portal/:portalCode/login + legacy redirects) */}
              <Route path="/login" element={<AgencyLoginPage />} />
              <Route path="/portal/:portalCode/login" element={<AgencyLoginPage />} />
              <Route path="/company/:companyId/login" element={<AgencyLoginPage />} />

              {/* Isolated Agency CRM Portal (/crm/*) — Role & Company Scoped, NO Super Admin */}
              <Route
                path="/crm"
                element={
                  <RequireAgencyAuth>
                    <Layout />
                  </RequireAgencyAuth>
                }
              >
                <Route index element={<AgencyLandingRedirect />} />
                <Route
                  path="leads"
                  element={
                    <RequirePermission permission="leads.view">
                      <LeadsPage />
                    </RequirePermission>
                  }
                />
                <Route
                  path="booking-requests"
                  element={
                    <RequirePermission permission="leads.view">
                      <BookingRequestsPage />
                    </RequirePermission>
                  }
                />
                <Route
                  path="customers"
                  element={
                    <RequirePermission permission="customers.manage">
                      <CustomersPage />
                    </RequirePermission>
                  }
                />
                <Route
                  path="bookings"
                  element={
                    <RequirePermission permission="bookings.manage">
                      <BookingsPage />
                    </RequirePermission>
                  }
                />
                <Route
                  path="billing"
                  element={
                    <RequirePermission permission="billing.manage">
                      <BillingPage />
                    </RequirePermission>
                  }
                />
                <Route
                  path="vendor-payments"
                  element={
                    <RequirePermission permission="vendors.manage">
                      <VendorPaymentsPage />
                    </RequirePermission>
                  }
                />
                <Route
                  path="packages"
                  element={
                    <RequirePermission permission="packages.manage">
                      <PackagesPage />
                    </RequirePermission>
                  }
                />
                <Route
                  path="hotels"
                  element={
                    <RequirePermission permission="hotels.manage">
                      <HotelsPage />
                    </RequirePermission>
                  }
                />
                <Route
                  path="transport"
                  element={
                    <RequirePermission permission="transport.manage">
                      <TransportPage />
                    </RequirePermission>
                  }
                />
                <Route
                  path="reports"
                  element={
                    <RequirePermission permission="reports.view">
                      <ReportsPage />
                    </RequirePermission>
                  }
                />
                <Route
                  path="team"
                  element={
                    <RequirePermission permission="employees.manage">
                      <TeamRolesPage />
                    </RequirePermission>
                  }
                />
                <Route
                  path="settings"
                  element={
                    <RequirePermission permission="settings.manage">
                      <SettingsPage />
                    </RequirePermission>
                  }
                />
              </Route>

              {/* Completely Separate Super Admin Portal (/super-admin/login, /super-admin, /super-admin/website) */}
              <Route path="/super-admin/login" element={<SuperAdminLoginPage />} />
              <Route
                path="/super-admin"
                element={
                  <RequireSuperAdminAuth>
                    <SuperAdminLayout />
                  </RequireSuperAdminAuth>
                }
              >
                <Route index element={<SuperAdminPage />} />
                <Route path="website" element={<WebsiteCmsPage />} />
              </Route>

              {/* Standalone Public Tour Marketplace PWA (/marketplace/*) */}
              <Route path="/marketplace/*" element={<MarketplaceApp />} />

              {/* Standalone Public Website Enquiry Form (masked /portal/:portalCode/enquiry + legacy redirects) */}
              <Route path="/portal/:portalCode/enquiry" element={<EnquiryFormPage />} />
              <Route path="/enquiry" element={<EnquiryFormPage />} />
              <Route path="/enquiry/:companyId" element={<EnquiryFormPage />} />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </CrmProvider>
      </WebsiteCmsProvider>
    </AuthProvider>
  );
}
