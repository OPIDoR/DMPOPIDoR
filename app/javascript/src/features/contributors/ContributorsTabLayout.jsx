import { StrictMode } from "react";

import ContributorsTab from "./components/ContributorsTab.jsx";
import "../../i18n.js";
import { Toaster } from "react-hot-toast";
import PlanTabLayout from "../../components/layouts/PlanTabLayout.jsx";
import Global from "../../context/GlobalContext.jsx";

const toastOptions = {
  duration: 5000,
};

function ContributorsTabLayout({
  planId,
  planTitle,
  dmpId,
  locale,
  readonly = false,
  isClassic = false,
  clientsName = [],
}) {
  return (
    <StrictMode>
      <Global
        initialLocale={locale}
        initialDmpId={dmpId}
        initialPlanTitle={planTitle}
        initialPlanId={planId}
        initialClients={clientsName}
      >
        <PlanTabLayout>
          <ContributorsTab readonly={readonly} isClassic={isClassic} />
          <Toaster
            position="bottom-right"
            toastOptions={toastOptions}
            reverseOrder={false}
          />
        </PlanTabLayout>
      </Global>
    </StrictMode>
  );
}

export default ContributorsTabLayout;
