import { Controller } from "@hotwired/stimulus";
import React from "react";
import ReactDOM from "react-dom/client";

import NewsPageLayout from "../src/features/news/NewsPageLayout.jsx";
import GlossaryLayout from "../src/features/glossary/GlossaryLayout.jsx";
import StaticPagesLayout from "../src/features/staticPages/StaticPagesLayout.jsx";
import HelpLayout from "../src/features/help/HelpLayout.jsx";
import CookieConsent from "../src/features/cookieConsent/index.jsx";
import GeneralInfoLayout from "../src/features/generalInfo/GeneralInfoLayout.jsx";
import PlanCreationLayout from "../src/features/planCreation/PlanCreationLayout.jsx";
import ContributorsTabLayout from "../src/features/contributors/ContributorsTabLayout.jsx";
import GuidanceManagementLayout from "../src/features/administration/guidancesManagement/GuidanceManagementLayout.jsx";
import SharedLabelLayout from "../src/components/layouts/SharedLabelLayout.jsx";
import CommentsLayout from "../src/features/comments/CommentsLayout.jsx";
import WritePlanLayout from "../src/features/writePlan/WritePlanLayout.jsx";
import BackToTop from "../src/components/ui/backToTop/index.jsx";

const modules = {
  NewsPageLayout,
  GeneralInfoLayout,
  PlanCreationLayout,
  WritePlanLayout,
  CommentsLayout,
  ContributorsTabLayout,
  HelpLayout,
  StaticPagesLayout,
  GlossaryLayout,
  CookieConsent,
  BackToTop,
  SharedLabelLayout,
  GuidanceManagementLayout,
};

export default class extends Controller {
  static values = {
    component: String,
    props: Object,
  };

  connect() {
    const module = modules[this.componentValue];
    if (module) {
      this.root = ReactDOM.createRoot(this.element);
      this.root.render(React.createElement(module, this.propsValue));
    } else {
      console.error(`Could not find module ${this.componentValue}`);
    }
  }

  disconnect() {
    this.root.unmount();
  }
}
