import { StrictMode } from "react";
import { BrowserRouter, Routes, Route } from "react-router";
import { Toaster } from "react-hot-toast";

import Global from "../../../context/GlobalContext";
import GuidanceManagement from "./components/GuidanceManagement";
import GuidanceGroupForm from "./components/GuidanceGroupForm";
import GuidanceForm from "./components/GuidanceForm";

const toastOptions = {
  duration: 5000,
};

function GuidanceManagementLayout({
  locale = "en_GB",
  isUserSuperAdmin = false,
}) {
  return (
    <StrictMode>
      <Global initialLocale={locale} isUserSuperAdmin={isUserSuperAdmin}>
        <BrowserRouter>
          <Routes>
            <Route path="administration/guidances_management">
              <Route index element={<GuidanceManagement />} />
              <Route
                path="guidance_groups/new"
                element={<GuidanceGroupForm />}
              />
              <Route
                path="guidance_groups/:id/edit"
                element={<GuidanceGroupForm />}
              />
              <Route path="guidances/new" element={<GuidanceForm />} />
              <Route path="guidances/:id/edit" element={<GuidanceForm />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </Global>
      <Toaster
        position="bottom-right"
        toastOptions={toastOptions}
        reverseOrder={false}
      />
    </StrictMode>
  );
}

export default GuidanceManagementLayout;
