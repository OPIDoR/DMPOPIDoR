import { StrictMode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import Global from "../../context/GlobalContext.jsx";
import PlanCreation from "./components/PlanCreation.jsx";
import "../../i18n.js";

const queryClient = new QueryClient();

function PlanCreationLayout({ locale }) {
  /**
   * RENDERING
   */

  return (
    <StrictMode>
      <Global initialLocale={locale}>
        <QueryClientProvider client={queryClient}>
          <PlanCreation />
        </QueryClientProvider>
      </Global>
    </StrictMode>
  );
}

export default PlanCreationLayout;
